-- Aggregates so the site does not download whole tables on every page load.
create or replace function public.tip_vote_counts_by_shop()
returns table (shop_id bigint, votes bigint)
language sql stable security invoker set search_path = public, pg_temp
as $$
  select l.shop_id, count(*)::bigint
  from public.tip_votes v
  join public.listings l on l.id = v.listing_id
  group by l.shop_id
$$;

create or replace function public.distinct_listing_enchants()
returns setof text
language sql stable security invoker set search_path = public, pg_temp
as $$
  select distinct l.enchants from public.listings l where l.enchants is not null and l.enchants <> ''
$$;

grant execute on function public.tip_vote_counts_by_shop() to anon, authenticated;
grant execute on function public.distinct_listing_enchants() to anon, authenticated;
