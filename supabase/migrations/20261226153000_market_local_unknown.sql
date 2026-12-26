insert into public.feature_releases(feature, released, tester_ids)
select 'market_local_unknown', false, coalesce(array_agg(id), '{}')
from public.profiles
where id in ('c1b50103-210b-4ddf-88ad-51c1f0ba2377','0356cb03-b7c0-4b8d-8a55-ae415124c0f2')
on conflict (feature) do nothing;
