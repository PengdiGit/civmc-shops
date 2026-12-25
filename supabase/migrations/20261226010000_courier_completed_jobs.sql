-- Public courier job count for profile pages. Returns only a number, not job rows.
create or replace function public.courier_completed_jobs(p_id uuid)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::integer
  from public.deliveries d
  where p_id is not null
    and d.courier_id = p_id
    and d.status = 'DELIVERED'
    and coalesce(d.self_delivery, false) = false
$$;

comment on function public.courier_completed_jobs(uuid) is
  'Count of delivered courier jobs for a profile. Excludes shop self-delivery.';

revoke all on function public.courier_completed_jobs(uuid) from public;
grant execute on function public.courier_completed_jobs(uuid) to anon, authenticated;
