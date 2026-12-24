-- Record the same default market the site shows, including unknown listings,
-- so daily history can keep both the selling price and the buying price.
create or replace function public.take_market_snapshot()
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if exists (select 1 from market_history where day = current_date and updated_at > now() - interval '30 minutes') then
    return;
  end if;
  insert into market_history (day, item, side, median, low, high, n)
  select current_date, m.item, m.side, m.median, m.low, m.high, m.n from market_now(true) m
  on conflict (day, item, side) do update
    set median = excluded.median, low = excluded.low, high = excluded.high, n = excluded.n, updated_at = now();

  insert into shop_honesty_history (day, shop_id, score)
  select current_date, s.id,
    least(100, greatest(0,
      70
      + coalesce(round(20.0 * counted_n / nullif(in_stock_n, 0)), 0)
      - coalesce(round(35.0 * quiet_n / nullif(in_stock_n, 0)), 0)
      + coalesce(round(15.0 * fresh_n / nullif(in_stock_n, 0)), 0)
    ))::int
  from shops s
  join lateral (
    select
      count(*) filter (where not l.timed_out and l.in_stock and (l.stock is distinct from 0)) as in_stock_n,
      count(*) filter (where not l.timed_out and l.in_stock and (l.stock is distinct from 0) and l.stock is not null and l.stock > 0) as counted_n,
      count(*) filter (where not l.timed_out and l.in_stock and (l.stock is distinct from 0) and l.updated_at <= now() - interval '14 days') as quiet_n,
      count(*) filter (where not l.timed_out and l.in_stock and (l.stock is distinct from 0) and l.updated_at >= now() - interval '3 days') as fresh_n
    from listings l where l.shop_id = s.id
  ) stats on true
  where stats.in_stock_n > 0
  on conflict (day, shop_id) do update
    set score = excluded.score, updated_at = now();
end $function$;
