begin;

create or replace function private.economy_norm(v text)
returns text
language sql immutable
set search_path = ''
as $$
  select case n
    when 'mt augusta' then 'mount augusta'
    when 'ma' then 'mount augusta'
    when 'nj' then 'new jersey'
    when 'icenia city' then 'icenia'
    when 'the commonwealth' then 'commonwealth'
    when 'cw' then 'commonwealth'
    when 'lex' then 'lexington'
    when 'spawn' then 'spawn'
    when 'if' then 'imperial federation'
    else n
  end
  from (select lower(regexp_replace(btrim(coalesce(v, '')), '\s+', ' ', 'g')) as n) q;
$$;

create or replace function private.economy_pick(data jsonb, fields text[])
returns jsonb
language sql immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
  from jsonb_each(data) e
  where e.key = any(fields)
    and e.value <> 'null'::jsonb
    and e.value <> '""'::jsonb;
$$;

create or replace function private.economy_city_in(cities jsonb, city text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select private.economy_norm(city) <> '' and exists (
    select 1 from jsonb_array_elements_text(coalesce(cities, '[]'::jsonb)) c
    where private.economy_norm(c) = private.economy_norm(city)
  );
$$;

create or replace function private.economy_match(sel jsonb, city text, nation text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select coalesce(case sel->>'type'
    when 'city' then private.economy_norm(city) <> ''
      and private.economy_norm(city) = private.economy_norm(sel->>'name')
    when 'nation' then case
      when private.economy_norm(nation) <> '' then
        private.economy_norm(nation) = private.economy_norm(sel->>'name')
      else private.economy_city_in(sel->'cities', city)
    end
    else false
  end, false);
$$;

create or replace function public.admin_economy_places()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not coalesce(public.is_head(), false) then
    raise exception 'Only the head admin can export economy comparisons.' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('city', q.city, 'nation', q.nation, 'shops', q.shops)), '[]'::jsonb)
    from (
      select s.city, s.nation, count(*) as shops
      from public.shops s
      group by s.city, s.nation
      union all
      select p.place_city, p.place_nation, 0
      from public.profiles p
      where nullif(btrim(p.place_city), '') is not null or nullif(btrim(p.place_nation), '') is not null
      group by p.place_city, p.place_nation
      union all
      select b.city, null, 0
      from public.po_boxes b
      where b.kind = 'PICKUP' and nullif(btrim(b.city), '') is not null
      group by b.city
    ) q
  );
end;
$$;

create or replace function public.admin_economy_export(p_first jsonb, p_second jsonb, p_options jsonb default '{}'::jsonb)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  sel jsonb;
  side_index integer := 0;
  sides jsonb := '[]'::jsonb;
  one_side jsonb;
  scanned jsonb := '[]'::jsonb;
  unassigned integer := 0;
  include_scanned boolean;
  include_feedback boolean;
  include_deliveries boolean;
  radius integer;
  days integer;
  since_at timestamptz;
  shop_ids bigint[];
  city_names jsonb;
  result jsonb;
  global_market jsonb;
  currencies jsonb;
begin
  if auth.uid() is null or not coalesce(public.is_head(), false) then
    raise exception 'Only the head admin can export economy comparisons.' using errcode = '42501';
  end if;

  foreach sel in array array[p_first, p_second] loop
    if sel is null or jsonb_typeof(sel) <> 'object'
       or coalesce(sel->>'type', '') not in ('city', 'nation')
       or private.economy_norm(sel->>'name') = ''
       or length(sel->>'name') > 100 then
      raise exception 'Choose a city or nation for both sides.';
    end if;
    if sel ? 'cities' and jsonb_typeof(sel->'cities') <> 'array' then
      raise exception 'Invalid city list.';
    end if;
    if sel ? 'center' then
      if jsonb_typeof(sel->'center') <> 'object'
         or jsonb_typeof(sel->'center'->'x') is distinct from 'number'
         or jsonb_typeof(sel->'center'->'z') is distinct from 'number' then
        raise exception 'Enter both X and Z coordinates.';
      end if;
    end if;
  end loop;

  if p_first->>'type' = p_second->>'type'
     and private.economy_norm(p_first->>'name') = private.economy_norm(p_second->>'name') then
    raise exception 'Choose two different places.';
  end if;

  p_options := coalesce(p_options, '{}'::jsonb);
  include_scanned := coalesce((p_options->>'include_scanned')::boolean, true);
  include_feedback := coalesce((p_options->>'include_feedback')::boolean, true);
  include_deliveries := coalesce((p_options->>'include_deliveries')::boolean, true);
  radius := coalesce((p_options->>'radius')::integer, 250);
  days := coalesce((p_options->>'days')::integer, 30);
  if radius < 1 or radius > 5000 then
    raise exception 'Scanned listing radius must be between 1 and 5000 blocks.';
  end if;
  if days not in (0, 7, 30, 90) then
    raise exception 'Invalid history period.';
  end if;
  since_at := case when days = 0 then '-infinity'::timestamptz else now() - make_interval(days => days) end;
  if p_options ? 'anchors' and (
    jsonb_typeof(p_options->'anchors') <> 'array'
    or jsonb_array_length(case when jsonb_typeof(p_options->'anchors') = 'array' then p_options->'anchors' else '[]'::jsonb end) > 1000
  ) then
    raise exception 'Invalid location anchors.';
  end if;

  if include_scanned then
    with known as materialized (
      select s.city, s.nation, s.x::double precision as x, s.z::double precision as z, 1 as priority
      from public.shops s
      where s.x is not null and s.z is not null
      union
      select s.city, s.nation, l.x::double precision, l.z::double precision, 1
      from public.listings l join public.shops s on s.id = l.shop_id
      where l.x is not null and l.z is not null
      union
      select b.city,
        coalesce((
          select min(s.nation) from public.shops s
          where private.economy_norm(s.city) = private.economy_norm(b.city)
          having count(distinct private.economy_norm(s.nation)) = 1
        ), (
          select min(a->>'nation')
          from jsonb_array_elements(coalesce(p_options->'anchors', '[]'::jsonb)) a
          where private.economy_norm(a->>'city') = private.economy_norm(b.city)
          having count(distinct private.economy_norm(a->>'nation')) = 1
        )),
        b.x::double precision, b.z::double precision, 2
      from public.po_boxes b
      where b.kind = 'PICKUP' and b.is_active and b.x is not null and b.z is not null
    ),
    wiki as (
      select a->>'city' as city, a->>'nation' as nation,
             (a->>'x')::double precision as x, (a->>'z')::double precision as z, 3 as priority
      from jsonb_array_elements(coalesce(p_options->'anchors', '[]'::jsonb)) a
      where a->>'x' is not null and a->>'z' is not null
    ),
    anchors as materialized (
      select * from known
      union
      select w.* from wiki w
      where not exists (
        select 1 from known k
        where (private.economy_norm(w.city) <> '' and private.economy_norm(k.city) = private.economy_norm(w.city))
           or (private.economy_norm(w.city) = '' and private.economy_norm(k.nation) = private.economy_norm(w.nation))
      )
      union
      select case when q.s->>'type' = 'city' then q.s->>'name' end,
             case when q.s->>'type' = 'nation' then q.s->>'name' else q.s->>'nation' end,
             (q.s->'center'->>'x')::double precision,
             (q.s->'center'->>'z')::double precision, 0
      from (values (p_first), (p_second)) q(s)
      where q.s ? 'center'
    ),
    assigned as materialized (
      select u.id, a.city, a.nation, a.distance
      from public.unknown_listings u
      left join lateral (
        select an.city, an.nation,
               sqrt(power(u.x::double precision - an.x, 2) + power(u.z::double precision - an.z, 2)) as distance
        from anchors an
        where an.x between u.x::double precision - radius and u.x::double precision + radius
          and an.z between u.z::double precision - radius and u.z::double precision + radius
          and power(u.x::double precision - an.x, 2) + power(u.z::double precision - an.z, 2) <= power(radius::double precision, 2)
        order by power(u.x::double precision - an.x, 2) + power(u.z::double precision - an.z, 2),
                 an.priority, an.city, an.nation
        limit 1
      ) a on true
      where u.x is not null and u.z is not null
    )
    select
      coalesce(jsonb_agg(
        private.economy_pick(to_jsonb(u), array[
          'id','sell_item','sell_amount','sell_unit','want_item','want_amount','want_unit',
          'stock','in_stock','enchants','notes','x','y','z','created_at','updated_at'
        ]) || jsonb_build_object(
          'city', a.city, 'nation', a.nation, 'distance', round(a.distance::numeric),
          'first', private.economy_match(p_first, a.city, a.nation),
          'second', private.economy_match(p_second, a.city, a.nation)
        ) order by u.id
      ) filter (where private.economy_match(p_first, a.city, a.nation)
                    or private.economy_match(p_second, a.city, a.nation)), '[]'::jsonb),
      count(*) filter (where a.distance is null)
    into scanned, unassigned
    from assigned a join public.unknown_listings u on u.id = a.id;
  end if;

  foreach sel in array array[p_first, p_second] loop
    side_index := side_index + 1;
    select coalesce(array_agg(s.id order by s.id), array[]::bigint[]) into shop_ids
    from public.shops s
    where private.economy_match(sel, s.city, s.nation);

    if sel->>'type' = 'city' then
      city_names := jsonb_build_array(sel->>'name');
    else
      select coalesce(jsonb_agg(distinct c), '[]'::jsonb) into city_names
      from (
        select value as c from jsonb_array_elements_text(coalesce(sel->'cities', '[]'::jsonb))
        union
        select s.city from public.shops s where s.id = any(shop_ids) and s.city is not null
      ) q;
    end if;

    with local_shops as materialized (
      select s.* from public.shops s where s.id = any(shop_ids)
    ),
    local_listings as materialized (
      select l.* from public.listings l where l.shop_id = any(shop_ids)
    ),
    owners as (
      select o.owner_id, 'Owner ' || row_number() over (order by o.owner_id) as label
      from (
        select distinct s.owner_id from public.shops s
        where s.owner_id is not null
          and (private.economy_match(p_first, s.city, s.nation) or private.economy_match(p_second, s.city, s.nation))
      ) o
    ),
    local_deliveries as materialized (
      select d.*,
        case when ds.id is not null then private.economy_match(sel, ds.city, ds.nation)
             else private.economy_city_in(city_names, d.pickup_city) end as outgoing,
        private.economy_city_in(city_names, d.dropoff_city) as incoming
      from public.deliveries d
      left join public.shops ds on ds.id = d.shop_id
      where include_deliveries and d.created_at >= since_at
    )
    select jsonb_build_object(
      'type', sel->>'type',
      'name', sel->>'name',
      'shops', coalesce((
        select jsonb_agg(
          private.economy_pick(to_jsonb(s), array[
            'id','name','city','nation','x','z','description','hours','find_note','transit_note',
            'sale_name','sale_percent','sale_label','sale_starts_at','sale_ends_at','sale_active',
            'created_at','delivery_opt_in','auto_stock_enabled'
          ]) || jsonb_build_object(
            'owner', o.label,
            'owner_type', case when p.is_nation then 'nation' when p.is_business then 'business' else 'player' end,
            'owner_verified', p.verified_at is not null,
            'archived', coalesce(s.archived, false),
            'is_open', coalesce(s.is_open, true),
            'timed_out', public.still_timed_out(s.timed_out, s.timed_out_until) or public.still_timed_out(p.timed_out, p.timed_out_until),
            'self_delivery', coalesce(p.self_delivery_enabled, false),
            'favorites', (select count(*) from public.favorites f where f.shop_id = s.id),
            'members', (select count(*) from public.shop_members m where m.shop_id = s.id)
          ) order by s.id)
        from local_shops s
        left join public.profiles p on p.id = s.owner_id
        left join owners o on o.owner_id = s.owner_id
      ), '[]'::jsonb),
      'listings', coalesce((
        select jsonb_agg(
          private.economy_pick(to_jsonb(l), array[
            'id','shop_id','sell_item','sell_amount','sell_unit','want_item','want_amount','want_unit',
            'stock','in_stock','group_name','sale_orig_want_amount','updated_at','notes','enchants',
            'bundle_contents','alt_wants','x','z'
          ]) || jsonb_build_object(
            'timed_out', public.still_timed_out(l.timed_out, l.timed_out_until),
            'price_votes', coalesce((
              select jsonb_object_agg(v.vote, v.n)
              from (select t.vote, count(*) n from public.tip_votes t where t.listing_id = l.id group by t.vote) v
            ), '{}'::jsonb)
          ) order by l.shop_id, l.id)
        from local_listings l
      ), '[]'::jsonb),
      'scanned', coalesce((
        select jsonb_agg(u - 'first' - 'second' order by (u->>'id')::bigint)
        from jsonb_array_elements(scanned) u
        where (u->>(case when side_index = 1 then 'first' else 'second' end))::boolean
      ), '[]'::jsonb),
      'accounts', (
        select jsonb_build_object(
          'total', count(*),
          'active_in_period', count(*) filter (where p.last_seen_at >= since_at),
          'new_in_period', count(*) filter (where p.created_at >= since_at),
          'couriers', count(*) filter (where p.is_courier)
        )
        from public.profiles p
        where private.economy_match(sel, p.place_city, p.place_nation)
      ),
      'organizations', coalesce((
        select jsonb_agg(private.economy_pick(jsonb_build_object(
          'name', coalesce(nullif(p.mc_username, ''), p.username),
          'type', case when p.is_nation then 'nation' else 'business' end,
          'city', p.place_city, 'nation', p.place_nation, 'description', p.bio
        ), array['name','type','city','nation','description']) order by p.username)
        from public.profiles p
        where (p.is_nation or p.is_business)
          and private.economy_match(sel, p.place_city, p.place_nation)
      ), '[]'::jsonb),
      'followers', (
        select count(*) from public.place_follows f
        where (f.kind = sel->>'type' and private.economy_norm(f.name) = private.economy_norm(sel->>'name'))
      ),
      'reviews', case when include_feedback then coalesce((
        select jsonb_agg(private.economy_pick(to_jsonb(r), array[
          'shop_id','rating','body','traded','owner_reply','owner_reply_at','created_at'
        ]) order by r.created_at desc, r.id desc)
        from public.reviews r
        where r.shop_id = any(shop_ids) and not public.still_timed_out(r.timed_out, r.timed_out_until)
      ), '[]'::jsonb) else '[]'::jsonb end,
      'comments', case when include_feedback then coalesce((
        select jsonb_agg(private.economy_pick(to_jsonb(c), array[
          'id','shop_id','parent_id','body','created_at'
        ]) order by c.created_at desc, c.id desc)
        from public.comments c
        where c.shop_id = any(shop_ids) and not public.still_timed_out(c.timed_out, c.timed_out_until)
      ), '[]'::jsonb) else '[]'::jsonb end,
      'reports', case when include_feedback then coalesce((
        select jsonb_agg(to_jsonb(q) order by q.target_type, q.reason_category, q.status)
        from (
          select r.target_type, r.reason_category, r.status, count(*) as count
          from public.reports r
          where (r.target_type = 'shop' and r.target_id in (select s.id::text from local_shops s))
             or (r.target_type = 'listing' and r.target_id in (select l.id::text from local_listings l))
          group by r.target_type, r.reason_category, r.status
        ) q
      ), '[]'::jsonb) else '[]'::jsonb end,
      'deliveries', coalesce((
        select jsonb_agg(
          private.economy_pick(to_jsonb(d), array[
            'type','shop_id','status','pickup_city','dropoff_city','blocks_distance','item_cost',
            'courier_payout','pfa_fee','total_charged','items_summary','created_at','delivered_at',
            'self_delivery','order_quantity','fulfilled_item_cost','pfa_order_cut'
          ]) || jsonb_build_object(
            'direction', case when d.outgoing and d.incoming then 'internal'
                              when d.outgoing then 'outgoing' else 'incoming' end,
            'items', coalesce((
              select jsonb_agg(jsonb_build_object('item', coalesce(di.item_name, di.item_id), 'quantity', di.quantity) order by di.sort_order, di.id)
              from public.delivery_items di where di.delivery_id = d.id
            ), '[]'::jsonb)
          ) order by d.created_at desc, d.id)
        from local_deliveries d
        where d.outgoing or d.incoming
      ), '[]'::jsonb),
      'pickup_points', case when include_deliveries then coalesce((
        select jsonb_agg(jsonb_build_object('name', b.name, 'city', b.city, 'x', b.x, 'z', b.z, 'active', b.is_active) order by b.city, b.name)
        from public.po_boxes b
        where b.kind = 'PICKUP' and private.economy_city_in(city_names, b.city)
      ), '[]'::jsonb) else '[]'::jsonb end,
      'sales', coalesce((
        select jsonb_agg(private.economy_pick(to_jsonb(a), array[
          'name','scope','nation','percent_off','label','active','starts_at','ends_at'
        ]) order by a.created_at desc)
        from public.admin_sales a
        where a.scope = 'server'
           or (sel->>'type' = 'nation' and private.economy_norm(a.nation) = private.economy_norm(sel->>'name'))
           or (sel->>'type' = 'city' and exists (
             select 1 from local_shops s where private.economy_norm(s.nation) = private.economy_norm(a.nation)
             union all
             select 1 from jsonb_array_elements_text(coalesce(sel->'nations', '[]'::jsonb)) n
             where private.economy_norm(n) = private.economy_norm(a.nation)
           ))
      ), '[]'::jsonb),
      'shop_history', coalesce((
        select jsonb_agg(jsonb_build_object('day', h.day, 'shop_id', h.shop_id, 'score', h.score) order by h.day, h.shop_id)
        from public.shop_honesty_history h
        where h.shop_id = any(shop_ids) and (days = 0 or h.day >= (since_at at time zone 'utc')::date)
      ), '[]'::jsonb)
    ) into one_side;
    sides := sides || jsonb_build_array(one_side);
  end loop;

  select coalesce(jsonb_agg(to_jsonb(m) order by m.item, m.side), '[]'::jsonb)
    into global_market from public.market_now(true) m;
  select coalesce(jsonb_object_agg(c.item, c.diamonds), '{}'::jsonb)
    into currencies from public.market_currency c;

  with items as materialized (
    select l->>'sell_item' as item from jsonb_array_elements(sides) s, jsonb_array_elements(s->'listings') l
    union
    select l->>'want_item' from jsonb_array_elements(sides) s, jsonb_array_elements(s->'listings') l
    union
    select l->>'sell_item' from jsonb_array_elements(sides) s, jsonb_array_elements(s->'scanned') l
    union
    select l->>'want_item' from jsonb_array_elements(sides) s, jsonb_array_elements(s->'scanned') l
  )
  select jsonb_build_object(
    'generated_at', now(),
    'days', days,
    'radius', radius,
    'include_scanned', include_scanned,
    'include_feedback', include_feedback,
    'include_deliveries', include_deliveries,
    'unassigned_scanned', case when include_scanned then unassigned else null end,
    'currencies', currencies,
    'sides', sides,
    'server_market', coalesce((
      select jsonb_agg(m order by m->>'item', m->>'side')
      from jsonb_array_elements(global_market) m
      where m->>'item' in (select item from items)
    ), '[]'::jsonb),
    'market_history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', h.day, 'item', h.item, 'side', h.side, 'median', h.median,
        'low', h.low, 'high', h.high, 'n', h.n
      ) order by h.item, h.side, h.day)
      from public.market_history h
      where h.item in (select item from items)
        and (days = 0 or h.day >= (since_at at time zone 'utc')::date)
    ), '[]'::jsonb),
    'server_watches', coalesce((
      select jsonb_agg(to_jsonb(w) order by w.item, w.mode)
      from (
        select wt.item, wt.mode, count(*) as count, round(avg(wt.max_diamonds), 4) as average_max_diamonds
        from public.watches wt
        where wt.item in (select lower(item) from items)
        group by wt.item, wt.mode
      ) w
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function private.economy_norm(text) from public, anon, authenticated;
revoke all on function private.economy_pick(jsonb, text[]) from public, anon, authenticated;
revoke all on function private.economy_city_in(jsonb, text) from public, anon, authenticated;
revoke all on function private.economy_match(jsonb, text, text) from public, anon, authenticated;

revoke all on function public.admin_economy_places() from public, anon, authenticated;
revoke all on function public.admin_economy_export(jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.admin_economy_places() to authenticated;
grant execute on function public.admin_economy_export(jsonb, jsonb, jsonb) to authenticated;

commit;
