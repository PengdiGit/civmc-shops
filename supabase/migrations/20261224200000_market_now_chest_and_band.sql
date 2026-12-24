-- One unknown chest counts once, and prices far from the median leave the usual range.
create or replace function public.market_now(include_unknown boolean default false)
 returns table(item text, side text, median numeric, low numeric, high numeric, n integer, outliers integer)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with live as (
    select l.*, s.id as sid from listings l
    join shops s on s.id = l.shop_id
    join profiles p on p.id = s.owner_id
    where l.in_stock and not l.timed_out and not s.timed_out and not s.archived and s.is_open and not p.timed_out
      and l.sell_item !~* '\ybundle\y'
      and l.want_item !~* '\ybundle\y'
      and (l.enchants is null or btrim(l.enchants) = '')
      and l.sell_amount > 0 and l.want_amount > 0
      and unit_mult(l.sell_unit) > 0 and unit_mult(l.want_unit) > 0
  ),
  unk_live as (
    select u.* from unknown_listings u
    where include_unknown
      and coalesce(u.in_stock, true)
      and u.sell_item !~* '\ybundle\y'
      and u.want_item !~* '\ybundle\y'
      and (u.enchants is null or btrim(u.enchants) = '')
      and u.sell_amount > 0 and u.want_amount > 0
      and unit_mult(u.sell_unit) > 0 and unit_mult(u.want_unit) > 0
  ),
  unk_sell as (
    select distinct on (u.x, u.y, u.z, u.sell_item)
      u.sell_item as item, 'sell'::text as side,
      ('chest:' || u.x::text || ':' || u.y::text || ':' || u.z::text) as sid,
      (u.want_amount * unit_mult(u.want_unit) * c.diamonds) / (u.sell_amount * unit_mult(u.sell_unit)) as rate
    from unk_live u
    join market_currency c on c.item = u.want_item
    where u.sell_item not in (select mc.item from market_currency mc)
    order by u.x, u.y, u.z, u.sell_item, u.updated_at desc nulls last, u.id desc
  ),
  unk_buy as (
    select distinct on (u.x, u.y, u.z, u.want_item)
      u.want_item as item, 'buy'::text as side,
      ('chest:' || u.x::text || ':' || u.y::text || ':' || u.z::text) as sid,
      (u.sell_amount * unit_mult(u.sell_unit) * c.diamonds) / (u.want_amount * unit_mult(u.want_unit)) as rate
    from unk_live u
    join market_currency c on c.item = u.sell_item
    where u.want_item not in (select mc.item from market_currency mc)
    order by u.x, u.y, u.z, u.want_item, u.updated_at desc nulls last, u.id desc
  ),
  raw as (
    select l.sell_item as item, 'sell'::text as side, l.sid::text as sid,
           (l.want_amount * unit_mult(l.want_unit) * c.diamonds) / (l.sell_amount * unit_mult(l.sell_unit)) as rate
    from live l join market_currency c on c.item = l.want_item
    where l.sell_item not in (select mc.item from market_currency mc)
    union all
    select l.want_item, 'buy', l.sid::text,
           (l.sell_amount * unit_mult(l.sell_unit) * c.diamonds) / (l.want_amount * unit_mult(l.want_unit))
    from live l join market_currency c on c.item = l.sell_item
    where l.want_item not in (select mc.item from market_currency mc)
    union all
    select item, side, sid, rate from unk_sell
    union all
    select item, side, sid, rate from unk_buy
  ),
  priced as (
    select item, side, sid, rate from raw
    where rate is not null and rate > 0 and rate < 'Infinity'::numeric
  ),
  per_shop as (
    select item, side, sid, percentile_cont(0.5) within group (order by rate) as rate
    from priced group by item, side, sid
  ),
  q as (
    select item, side,
           percentile_cont(0.25) within group (order by rate) as q1,
           percentile_cont(0.5)  within group (order by rate) as med,
           percentile_cont(0.75) within group (order by rate) as q3,
           count(*) as total
    from per_shop group by item, side
  ),
  iqr_kept as (
    select p.item, p.side, p.rate, q.total from per_shop p join q using (item, side)
    where p.rate between q.q1 - greatest(1.5 * (q.q3 - q.q1), 0.3 * q.med)
                     and q.q3 + greatest(1.5 * (q.q3 - q.q1), 0.3 * q.med)
  ),
  band_stats as (
    select item, side,
           percentile_cont(0.5) within group (order by rate) as med,
           count(*) as n
    from iqr_kept group by item, side
  ),
  banded as (
    select k.item, k.side, k.rate, k.total
    from iqr_kept k
    join band_stats s using (item, side)
    where s.n < 3
       or (s.med > 0 and k.rate <= 4 * s.med and k.rate >= s.med / 4)
  ),
  band_n as (
    select item, side, count(*) as n from banded group by item, side
  ),
  kept as (
    select b.item, b.side, b.rate, b.total from banded b
    union all
    select k.item, k.side, k.rate, k.total
    from iqr_kept k
    where not exists (
      select 1 from band_n b where b.item = k.item and b.side = k.side and b.n > 0
    )
  )
  select item, side,
         (percentile_cont(0.5) within group (order by rate))::numeric,
         min(rate)::numeric, max(rate)::numeric,
         count(*)::int, (max(total) - count(*))::int
  from kept group by item, side;
$function$;

revoke all on function public.market_now(boolean) from public;
grant execute on function public.market_now(boolean) to anon, authenticated, service_role;

-- Today's saved point should match the new live rate. Earlier days stay as recorded.
insert into market_history (day, item, side, median, low, high, n)
select current_date, m.item, m.side, m.median, m.low, m.high, m.n
from market_now(true) m
on conflict (day, item, side) do update
  set median = excluded.median, low = excluded.low, high = excluded.high, n = excluded.n, updated_at = now();
