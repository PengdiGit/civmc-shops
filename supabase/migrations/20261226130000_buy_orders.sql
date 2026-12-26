-- Buy orders on CivShops. New features start as a private preview.
begin;

create table public.feature_releases (
  feature text primary key,
  released boolean not null default false,
  tester_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.feature_releases enable row level security;
revoke all on public.feature_releases from public, anon, authenticated;
grant all on public.feature_releases to service_role;

insert into public.feature_releases(feature, released, tester_ids)
select 'buy_orders', false, coalesce(array_agg(id), '{}')
from public.profiles
where id in ('c1b50103-210b-4ddf-88ad-51c1f0ba2377','0356cb03-b7c0-4b8d-8a55-ae415124c0f2');

create function public.feature_user_access(p_feature text, p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select f.released or coalesce((
      select p.is_head or p.id = any(f.tester_ids)
      from public.profiles p where p.id = p_user
    ), false)
    from public.feature_releases f where f.feature = p_feature
  ), false);
$$;

create function public.feature_access(p_feature text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'allowed', public.feature_user_access(p_feature, auth.uid()),
    'released', coalesce((select released from public.feature_releases where feature = p_feature), false)
  );
$$;

create table public.buy_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  price numeric(14,2) check (price is null or (price >= 0.01 and price <= 1000000)),
  city text not null default '' check (char_length(city) <= 80),
  handover text not null default '' check (char_length(handover) <= 300),
  description text not null default '' check (char_length(description) <= 1500),
  payment_method text not null check (payment_method in ('wallet','physical')),
  allow_partial boolean not null default true,
  status text not null default 'open' check (status in ('open','filled','closed','removed')),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.buy_order_offers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.buy_orders(id) on delete cascade,
  seller_id uuid references public.profiles(id) on delete set null,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  price numeric(14,2) not null check (price >= 0.01 and price <= 1000000),
  message text not null default '' check (char_length(message) <= 500),
  payment_method text not null check (payment_method in ('wallet','physical')),
  proposed_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn','completed','cancelled')),
  revision integer not null default 1,
  order_revision integer not null default 1,
  delivered_at timestamptz,
  cancel_requested_by uuid references public.profiles(id) on delete set null,
  buyer_wallet uuid references public.monument_accounts(id),
  seller_wallet uuid references public.monument_accounts(id),
  escrow_tx_id uuid references public.monument_transactions(id),
  settlement_tx_id uuid references public.monument_transactions(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.buy_order_comments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.buy_orders(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  parent_id uuid references public.buy_order_comments(id) on delete set null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index buy_orders_status_created on public.buy_orders(status, created_at desc);
create index buy_orders_buyer on public.buy_orders(buyer_id);
create index buy_order_offers_order on public.buy_order_offers(order_id);
create index buy_order_offers_seller on public.buy_order_offers(seller_id);
create unique index buy_order_one_pending_offer on public.buy_order_offers(order_id, seller_id) where status = 'pending';
create index buy_order_comments_order on public.buy_order_comments(order_id, created_at);

create function public.buy_order_is_head()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_head from public.profiles where id = auth.uid()), false);
$$;

create function public.buy_order_can_read(p_order uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.feature_user_access('buy_orders', auth.uid()) and exists (
    select 1 from public.buy_orders b
    where b.id = p_order and (
      b.status <> 'removed'
      or b.buyer_id = auth.uid()
      or public.buy_order_is_head()
      or exists (select 1 from public.buy_order_offers o where o.order_id = b.id and o.seller_id = auth.uid())
    )
  );
$$;

alter table public.buy_orders enable row level security;
alter table public.buy_order_offers enable row level security;
alter table public.buy_order_comments enable row level security;
revoke all on public.buy_orders, public.buy_order_offers, public.buy_order_comments from public, anon, authenticated;
grant select on public.buy_orders, public.buy_order_offers, public.buy_order_comments to anon, authenticated;
grant all on public.buy_orders, public.buy_order_offers, public.buy_order_comments to service_role;

create policy buy_orders_read on public.buy_orders for select to anon, authenticated
  using (public.buy_order_can_read(id));
create policy buy_order_offers_read on public.buy_order_offers for select to anon, authenticated
  using (
    public.feature_user_access('buy_orders', auth.uid()) and (
      seller_id = auth.uid()
      or public.buy_order_is_head()
      or exists (select 1 from public.buy_orders b where b.id = order_id and b.buyer_id = auth.uid())
    )
  );
create policy buy_order_comments_read on public.buy_order_comments for select to anon, authenticated
  using (public.buy_order_can_read(order_id));

-- Public progress without exposing private offers.
create function public.buy_order_progress(p_orders uuid[])
returns table(order_id uuid, item_index integer, quantity bigint, comment_count bigint)
language sql stable security definer set search_path = public as $$
  select b.id, (i.ord - 1)::integer,
    coalesce((
      select sum((x->>'quantity')::bigint)
      from public.buy_order_offers o, jsonb_array_elements(o.items) x
      where o.order_id = b.id and o.status in ('accepted','completed')
        and (x->>'index')::integer = (i.ord - 1)::integer
    ), 0)::bigint,
    (select count(*) from public.buy_order_comments c where c.order_id = b.id)
  from public.buy_orders b, jsonb_array_elements(b.items) with ordinality i(value, ord)
  where b.id = any(p_orders) and public.buy_order_can_read(b.id);
$$;

create function public.buy_order_notify(p_user uuid, p_order uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_user is null or p_user = auth.uid() then return; end if;
  if not public.feature_user_access('buy_orders', p_user) then return; end if;
  insert into public.notifications(user_id, type, payload)
  values (p_user, 'buy_order', jsonb_build_object('title', p_title, 'body', p_body, 'buy_order_id', p_order));
end;
$$;

create function public.buy_order_price(p_value text)
returns numeric language plpgsql immutable set search_path = public as $$
declare v numeric;
begin
  if p_value is null or p_value !~ '^[0-9]{1,7}(\.[0-9]{1,2})?$' then
    raise exception 'Enter a price in diamonds, with up to 2 decimal places.';
  end if;
  v := p_value::numeric;
  if v < 0.01 or v > 1000000 then
    raise exception 'Enter a price from 0.01 to 1000000 diamonds.';
  end if;
  return v;
end;
$$;

create function public.buy_order_remaining(p_order uuid, p_index integer)
returns bigint language sql stable security definer set search_path = public as $$
  select (b.items->p_index->>'quantity')::bigint - coalesce((
    select sum((x->>'quantity')::bigint)
    from public.buy_order_offers o, jsonb_array_elements(o.items) x
    where o.order_id = b.id and o.status in ('accepted','completed')
      and (x->>'index')::integer = p_index
  ), 0)
  from public.buy_orders b where b.id = p_order;
$$;

create function public.buy_order_check_offer(p_order uuid, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b public.buy_orders%rowtype;
  x jsonb;
  idx integer;
  qty bigint;
  clean jsonb := '[]'::jsonb;
  seen integer[] := '{}';
  remaining bigint;
begin
  select * into b from public.buy_orders where id = p_order;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Choose the items you can supply.';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20 then
    raise exception 'Choose the items you can supply.';
  end if;
  for x in select value from jsonb_array_elements(p_items) loop
    if coalesce(x->>'index','') !~ '^[0-9]{1,2}$' or coalesce(x->>'quantity','') !~ '^[0-9]{1,8}$' then
      raise exception 'Enter a whole quantity for each item.';
    end if;
    idx := (x->>'index')::integer;
    qty := (x->>'quantity')::bigint;
    if idx >= jsonb_array_length(b.items) or idx = any(seen) or qty < 1 then
      raise exception 'Choose valid items and quantities.';
    end if;
    seen := array_append(seen, idx);
    remaining := public.buy_order_remaining(b.id, idx);
    if qty > remaining then
      raise exception 'Only % of % remaining.', remaining, b.items->idx->>'item';
    end if;
    clean := clean || jsonb_build_array(jsonb_build_object(
      'index', idx, 'item', b.items->idx->>'item',
      'notes', coalesce(b.items->idx->>'notes',''), 'quantity', qty
    ));
  end loop;
  if not b.allow_partial then
    for idx in 0..jsonb_array_length(b.items)-1 loop
      remaining := public.buy_order_remaining(b.id, idx);
      if remaining > 0 and not exists (
        select 1 from jsonb_array_elements(clean) c
        where (c->>'index')::integer = idx and (c->>'quantity')::bigint = remaining
      ) then
        raise exception 'This buyer needs all remaining items in one offer.';
      end if;
    end loop;
  end if;
  return clean;
end;
$$;

create function public.buy_order_action(p_action text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  me_profile public.profiles%rowtype;
  b public.buy_orders%rowtype;
  o public.buy_order_offers%rowtype;
  c public.buy_order_comments%rowtype;
  v_order uuid;
  v_items jsonb;
  x jsonb;
  v_price numeric;
  v_title text;
  v_body text;
  v_payment text;
  v_parent uuid;
  v_escrow uuid;
  v_buyer_wallet uuid;
  v_seller_wallet uuid;
  v_tx uuid;
  v_balance numeric;
  v_promo numeric;
  v_full boolean;
  v_i integer;
  v_name text;
  v_head boolean;
begin
  if uid is null or not public.feature_user_access('buy_orders', uid) then
    raise exception 'Buy orders are not available for this account.' using errcode = '42501';
  end if;
  select * into me_profile from public.profiles where id = uid;
  if not found then raise exception 'Account not found.'; end if;
  v_head := me_profile.is_head;
  v_name := me_profile.username;

  -- Timed-out users may still finish or cancel existing deals.
  if p_action not in ('delivered','complete','request_cancel','reject_cancel','cancel_deal','withdraw','resolve_refund','resolve_pay') then
    if public.still_timed_out(me_profile.timed_out, me_profile.timed_out_until) then
      raise exception 'Your account is timed out.';
    end if;
    if not public.is_verified() then
      raise exception 'Connect Discord and Minecraft before using buy orders.';
    end if;
  end if;

  if p_action in ('create','edit') then
    if p_action = 'edit' then
      select * into b from public.buy_orders where id = (p_data->>'order_id')::uuid for update;
      if not found or b.buyer_id is distinct from uid then raise exception 'Only the buyer can edit this buy order.'; end if;
      if b.status <> 'open' then raise exception 'Only open buy orders can be edited.'; end if;
      if exists (select 1 from public.buy_order_offers where order_id = b.id and status in ('accepted','completed')) then
        raise exception 'This buy order already has an accepted deal and cannot be edited.';
      end if;
    else
      perform pg_advisory_xact_lock(hashtext('buy_order_create:' || uid::text));
      if (select count(*) from public.buy_orders where buyer_id = uid and status = 'open') >= 30 then
        raise exception 'You can have up to 30 open buy orders.';
      end if;
    end if;

    if p_data->'items' is null or jsonb_typeof(p_data->'items') <> 'array' then
      raise exception 'Add at least one item.';
    end if;
    if jsonb_array_length(p_data->'items') < 1 or jsonb_array_length(p_data->'items') > 20 then
      raise exception 'Add between 1 and 20 items.';
    end if;
    v_items := '[]'::jsonb;
    for x in select value from jsonb_array_elements(p_data->'items') loop
      if char_length(btrim(coalesce(x->>'item',''))) not between 1 and 100 then
        raise exception 'Enter an item name.';
      end if;
      if coalesce(x->>'quantity','') !~ '^[0-9]{1,8}$' or (x->>'quantity')::bigint not between 1 and 10000000 then
        raise exception 'Enter a quantity from 1 to 10000000.';
      end if;
      if char_length(coalesce(x->>'notes','')) > 200 then
        raise exception 'Item details can be up to 200 characters.';
      end if;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'item', lower(btrim(x->>'item')),
        'quantity', (x->>'quantity')::integer,
        'notes', btrim(coalesce(x->>'notes',''))
      ));
    end loop;

    v_payment := p_data->>'payment_method';
    if v_payment is null or v_payment not in ('wallet','physical') then
      raise exception 'Choose wallet payment or physical payment.';
    end if;
    if nullif(btrim(coalesce(p_data->>'price','')), '') is not null then
      v_price := public.buy_order_price(btrim(p_data->>'price'));
    end if;
    v_title := btrim(coalesce(p_data->>'title',''));
    if v_title = '' then
      v_title := left('Wanted: ' || (v_items->0->>'item') ||
        case when jsonb_array_length(v_items) > 1 then ' and ' || (jsonb_array_length(v_items)-1) || ' more' else '' end, 120);
    end if;

    if p_action = 'create' then
      insert into public.buy_orders(buyer_id,title,items,price,city,handover,description,payment_method,allow_partial)
      values (uid,v_title,v_items,v_price,btrim(coalesce(p_data->>'city','')),
        btrim(coalesce(p_data->>'handover','')),btrim(coalesce(p_data->>'description','')),
        v_payment,coalesce((p_data->>'allow_partial')::boolean,true))
      returning * into b;
    else
      update public.buy_orders set
        title=v_title, items=v_items, price=v_price,
        city=btrim(coalesce(p_data->>'city','')),
        handover=btrim(coalesce(p_data->>'handover','')),
        description=btrim(coalesce(p_data->>'description','')),
        payment_method=v_payment,
        allow_partial=coalesce((p_data->>'allow_partial')::boolean,true),
        revision=revision+1, updated_at=now()
      where id=b.id returning * into b;
      for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
        update public.buy_order_offers set status='declined', updated_at=now() where id=o.id;
        perform public.buy_order_notify(o.seller_id,b.id,'Buy order changed',
          b.title || ' was edited. You can send a new offer.');
      end loop;
    end if;
    return jsonb_build_object('order_id',b.id);
  end if;

  if p_data ? 'offer_id' then
    select order_id into v_order from public.buy_order_offers where id=(p_data->>'offer_id')::uuid;
  else
    v_order := (p_data->>'order_id')::uuid;
  end if;
  select * into b from public.buy_orders where id=v_order for update;
  if not found or not public.buy_order_can_read(b.id) then raise exception 'Buy order not found.'; end if;
  if p_data ? 'offer_id' then
    select * into o from public.buy_order_offers where id=(p_data->>'offer_id')::uuid for update;
    if not found then raise exception 'Offer not found.'; end if;
  end if;

  if p_action in ('close','reopen','remove') then
    if b.buyer_id is distinct from uid and not (p_action='remove' and v_head) then
      raise exception 'Only the buyer can change this buy order.';
    end if;
    if p_action='reopen' then
      if b.status <> 'closed' then raise exception 'Only closed buy orders can be reopened.'; end if;
      v_full := true;
      for v_i in 0..jsonb_array_length(b.items)-1 loop
        if public.buy_order_remaining(b.id,v_i)>0 then v_full := false; end if;
      end loop;
      if v_full then raise exception 'All items in this buy order are already covered.'; end if;
      update public.buy_orders set status='open',updated_at=now() where id=b.id;
    else
      if b.status='removed' then raise exception 'This buy order was removed.'; end if;
      update public.buy_orders set status=case when p_action='remove' then 'removed' else 'closed' end,updated_at=now() where id=b.id;
      for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
        update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
        perform public.buy_order_notify(o.seller_id,b.id,'Buy order closed',b.title || ' is no longer accepting offers.');
      end loop;
    end if;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='comment' then
    if b.status='removed' then raise exception 'This buy order was removed.'; end if;
    v_body := btrim(coalesce(p_data->>'body',''));
    if char_length(v_body) not between 1 and 500 then raise exception 'Write a comment of up to 500 characters.'; end if;
    v_parent := nullif(p_data->>'parent_id','')::uuid;
    if v_parent is not null then
      select * into c from public.buy_order_comments where id=v_parent and order_id=b.id;
      if not found then raise exception 'The comment you replied to no longer exists.'; end if;
      if c.parent_id is not null then v_parent := c.parent_id; end if;
    end if;
    if (select count(*) from public.buy_order_comments where author_id=uid and created_at>now()-interval '1 minute') >= 10 then
      raise exception 'You are commenting too quickly. Wait a moment.';
    end if;
    insert into public.buy_order_comments(order_id,author_id,parent_id,body)
      values(b.id,uid,v_parent,v_body);
    perform public.buy_order_notify(b.buyer_id,b.id,'New comment on your buy order',v_name || ' commented on ' || b.title || ': ' || v_body);
    if c.author_id is not null and c.author_id is distinct from b.buyer_id then
      perform public.buy_order_notify(c.author_id,b.id,'New reply on a buy order',v_name || ' replied on ' || b.title || ': ' || v_body);
    end if;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='delete_comment' then
    select * into c from public.buy_order_comments where id=(p_data->>'comment_id')::uuid and order_id=b.id;
    if not found then raise exception 'Comment not found.'; end if;
    if c.author_id is distinct from uid and not v_head then raise exception 'You cannot delete this comment.'; end if;
    delete from public.buy_order_comments where id=c.id;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='offer' then
    if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
    if b.buyer_id is null then raise exception 'The buyer account no longer exists.'; end if;
    if b.buyer_id=uid then raise exception 'You cannot make an offer on your own buy order.'; end if;
    if (p_data->>'order_revision')::integer is distinct from b.revision then
      raise exception 'This buy order changed. Reload it and try again.';
    end if;
    v_items := public.buy_order_check_offer(b.id,p_data->'items');
    v_price := public.buy_order_price(btrim(p_data->>'price'));
    v_body := btrim(coalesce(p_data->>'message',''));
    if char_length(v_body)>500 then raise exception 'Offer messages can be up to 500 characters.'; end if;
    select * into o from public.buy_order_offers where order_id=b.id and seller_id=uid and status='pending' for update;
    if found then
      update public.buy_order_offers set items=v_items,price=v_price,message=v_body,proposed_by=uid,
        payment_method=b.payment_method,revision=revision+1,order_revision=b.revision,updated_at=now()
      where id=o.id returning * into o;
    else
      insert into public.buy_order_offers(order_id,seller_id,items,price,message,payment_method,proposed_by,order_revision)
      values(b.id,uid,v_items,v_price,v_body,b.payment_method,uid,b.revision) returning * into o;
    end if;
    perform public.buy_order_notify(b.buyer_id,b.id,'New offer on your buy order',
      v_name || ' offered ' || v_price::text || ' diamonds for ' || b.title || '.');
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if o.id is null then raise exception 'Offer not found.'; end if;

  if p_action in ('resolve_refund','resolve_pay') then
    if not v_head then raise exception 'Only the head admin can resolve a deal.'; end if;
    if o.status<>'accepted' then raise exception 'This deal is not active.'; end if;
  else
    if uid is distinct from b.buyer_id and uid is distinct from o.seller_id then
      raise exception 'This offer belongs to other players.' using errcode='42501';
    end if;
  end if;

  if p_action in ('counter','accept','decline','withdraw') then
    if o.status<>'pending' then raise exception 'This offer is no longer pending.'; end if;
    if p_action in ('counter','accept','decline') and (p_data->>'revision')::integer is distinct from o.revision then
      raise exception 'This offer changed. Review the latest offer and try again.';
    end if;

    if p_action='withdraw' then
      if uid is distinct from o.seller_id then raise exception 'Only the seller can withdraw this offer.'; end if;
      update public.buy_order_offers set status='withdrawn',updated_at=now() where id=o.id;
      perform public.buy_order_notify(b.buyer_id,b.id,'Offer withdrawn',v_name || ' withdrew an offer for ' || b.title || '.');
    elsif p_action='decline' then
      if uid=o.proposed_by then raise exception 'Wait for the other player to respond.'; end if;
      update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
      perform public.buy_order_notify(o.proposed_by,b.id,'Offer declined',v_name || ' declined your offer for ' || b.title || '.');
    elsif p_action='counter' then
      if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
      v_price := public.buy_order_price(btrim(p_data->>'price'));
      v_body := btrim(coalesce(p_data->>'message',''));
      if char_length(v_body)>500 then raise exception 'Offer messages can be up to 500 characters.'; end if;
      perform public.buy_order_check_offer(b.id,o.items);
      update public.buy_order_offers set price=v_price,message=v_body,proposed_by=uid,revision=revision+1,updated_at=now() where id=o.id;
      perform public.buy_order_notify(case when uid=b.buyer_id then o.seller_id else b.buyer_id end,
        b.id,'New counteroffer',v_name || ' proposed ' || v_price::text || ' diamonds for ' || b.title || '.');
    elsif p_action='accept' then
      if uid=o.proposed_by then raise exception 'Wait for the other player to accept your price.'; end if;
      if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
      if o.order_revision<>b.revision or o.payment_method<>b.payment_method then
        raise exception 'This buy order changed. Send a new offer.';
      end if;
      if b.buyer_id is null or o.seller_id is null then raise exception 'One of the accounts no longer exists.'; end if;
      if not public.feature_user_access('buy_orders',b.buyer_id) or not public.feature_user_access('buy_orders',o.seller_id) then
        raise exception 'Buy orders are not available for one of these accounts.';
      end if;
      perform public.buy_order_check_offer(b.id,o.items);
      if o.payment_method='wallet' then
        select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
        if v_escrow is null then raise exception 'Escrow wallet not found.'; end if;
        v_buyer_wallet := public.promo_wallet_id(b.buyer_id);
        v_seller_wallet := public.promo_wallet_id(o.seller_id);
        perform 1 from public.monument_accounts
          where id in (v_buyer_wallet,v_escrow) order by id::text for update;
        select balance_diamonds,promo_diamonds into v_balance,v_promo
          from public.monument_accounts where id=v_buyer_wallet;
        if v_balance is null or v_balance-coalesce(v_promo,0)<o.price then
          raise exception 'The buyer does not have enough diamonds in their wallet. Credit cannot be used for buy orders.';
        end if;
        -- Transfer kind leaves promotional credit untouched.
        v_tx := public.wallet_transfer(v_buyer_wallet,v_escrow,o.price,left('Buy order: '||b.title,180),null,'transfer');
      end if;
      update public.buy_order_offers set status='accepted',buyer_wallet=v_buyer_wallet,seller_wallet=v_seller_wallet,
        escrow_tx_id=v_tx,updated_at=now() where id=o.id;

      v_full := true;
      for v_i in 0..jsonb_array_length(b.items)-1 loop
        if public.buy_order_remaining(b.id,v_i)>0 then v_full := false; end if;
      end loop;
      if v_full then
        update public.buy_orders set status='filled',updated_at=now() where id=b.id;
        for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
          update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
          perform public.buy_order_notify(o.seller_id,b.id,'Buy order filled',b.title || ' has been filled by other offers.');
        end loop;
        select * into o from public.buy_order_offers where id=(p_data->>'offer_id')::uuid;
      end if;
      perform public.buy_order_notify(o.proposed_by,b.id,'Offer accepted',
        v_name || ' accepted your offer for ' || b.title || '. Arrange the handover in game.');
    end if;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if o.status<>'accepted' then raise exception 'This deal is not active.'; end if;

  if p_action='delivered' then
    if uid is distinct from o.seller_id then raise exception 'Only the seller can mark items as handed over.'; end if;
    update public.buy_order_offers set delivered_at=coalesce(delivered_at,now()),updated_at=now() where id=o.id;
    if o.delivered_at is null then
      perform public.buy_order_notify(b.buyer_id,b.id,'Items handed over',
        v_name || ' marked the items for ' || b.title || ' as handed over. Confirm when you receive them.');
    end if;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);

  elsif p_action='request_cancel' then
    if o.cancel_requested_by is not null and o.cancel_requested_by<>uid then
      p_action := 'cancel_deal';
    else
      update public.buy_order_offers set cancel_requested_by=uid,updated_at=now() where id=o.id;
      perform public.buy_order_notify(case when uid=b.buyer_id then o.seller_id else b.buyer_id end,
        b.id,'Cancellation requested',v_name || ' asked to cancel the deal for ' || b.title || '.');
      return jsonb_build_object('order_id',b.id,'offer_id',o.id);
    end if;
  elsif p_action='reject_cancel' then
    update public.buy_order_offers set cancel_requested_by=null,updated_at=now() where id=o.id;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if p_action in ('complete','resolve_pay') then
    if p_action='complete' and uid is distinct from b.buyer_id then
      raise exception 'Only the buyer can confirm receipt.';
    end if;
    if o.payment_method='wallet' then
      select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
      v_tx := public.wallet_transfer(v_escrow,o.seller_wallet,o.price,left('Buy order payment: '||b.title,180),null,'payout');
    end if;
    update public.buy_order_offers set status='completed',settlement_tx_id=v_tx,cancel_requested_by=null,updated_at=now() where id=o.id;
    perform public.buy_order_notify(o.seller_id,b.id,'Buy order completed',
      b.title || case when o.payment_method='wallet' then ' is complete. ' || o.price::text || ' diamonds were added to your wallet.' else ' is complete.' end);
    perform public.buy_order_notify(b.buyer_id,b.id,'Buy order completed',b.title || ' is complete.');

  elsif p_action in ('cancel_deal','resolve_refund') then
    if p_action='cancel_deal' then
      -- The seller can always refund the buyer. The buyer needs the seller's agreement.
      if uid is distinct from o.seller_id and not (
        uid is not distinct from b.buyer_id and o.cancel_requested_by is not null and o.cancel_requested_by<>uid
      ) then
        raise exception 'The other player must agree to cancel this deal.';
      end if;
    end if;
    if o.payment_method='wallet' then
      select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
      v_tx := public.wallet_transfer(v_escrow,o.buyer_wallet,o.price,left('Buy order refund: '||b.title,180),null,'refund');
    end if;
    update public.buy_order_offers set status='cancelled',settlement_tx_id=v_tx,cancel_requested_by=null,updated_at=now() where id=o.id;
    if b.status='filled' then
      update public.buy_orders set status='open',updated_at=now() where id=b.id;
    end if;
    perform public.buy_order_notify(o.seller_id,b.id,'Buy order deal cancelled',b.title || ': the deal was cancelled.');
    perform public.buy_order_notify(b.buyer_id,b.id,'Buy order deal cancelled',
      b.title || case when o.payment_method='wallet' then ': the deal was cancelled and your diamonds were refunded.' else ': the deal was cancelled.' end);
  else
    raise exception 'Unknown buy order action.';
  end if;
  return jsonb_build_object('order_id',b.id,'offer_id',o.id);
end;
$$;

-- Keep accounts until their active deals are settled.
create function public.buy_order_guard_profile_delete()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if exists (
    select 1 from public.buy_order_offers o join public.buy_orders b on b.id=o.order_id
    where o.status='accepted' and (o.seller_id=old.id or b.buyer_id=old.id)
  ) then
    raise exception 'Finish or cancel this account''s active buy order deals before deleting it.';
  end if;
  update public.buy_orders set status='closed',updated_at=now() where buyer_id=old.id and status='open';
  return old;
end;
$$;
create trigger buy_order_guard_profile_delete before delete on public.profiles
for each row execute function public.buy_order_guard_profile_delete();

revoke all on function public.feature_user_access(text,uuid) from public,anon,authenticated;
revoke all on function public.feature_access(text) from public,anon,authenticated;
revoke all on function public.buy_order_is_head() from public,anon,authenticated;
revoke all on function public.buy_order_can_read(uuid) from public,anon,authenticated;
revoke all on function public.buy_order_progress(uuid[]) from public,anon,authenticated;
revoke all on function public.buy_order_notify(uuid,uuid,text,text) from public,anon,authenticated;
revoke all on function public.buy_order_price(text) from public,anon,authenticated;
revoke all on function public.buy_order_remaining(uuid,integer) from public,anon,authenticated;
revoke all on function public.buy_order_check_offer(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.buy_order_action(text,jsonb) from public,anon,authenticated;
revoke all on function public.buy_order_guard_profile_delete() from public,anon,authenticated;

-- RLS policies call feature_user_access. Limit the public wrapper to the caller instead.
create or replace function public.buy_order_access()
returns boolean language sql stable security definer set search_path=public as $$
  select public.feature_user_access('buy_orders',auth.uid());
$$;
alter policy buy_order_offers_read on public.buy_order_offers
using (
  public.buy_order_access() and (
    seller_id=auth.uid()
    or public.buy_order_is_head()
    or exists(select 1 from public.buy_orders b where b.id=order_id and b.buyer_id=auth.uid())
  )
);
revoke all on function public.buy_order_access() from public,anon,authenticated;

grant execute on function public.feature_access(text) to anon,authenticated;
grant execute on function public.buy_order_access() to anon,authenticated;
grant execute on function public.buy_order_is_head() to anon,authenticated;
grant execute on function public.buy_order_can_read(uuid) to anon,authenticated;
grant execute on function public.buy_order_progress(uuid[]) to anon,authenticated;
grant execute on function public.buy_order_action(text,jsonb) to authenticated;
grant execute on function public.feature_user_access(text,uuid) to service_role;

commit;
