-- Head-admin logs page: per-courier telemetry summary (service role only, called from the deliveries edge function).

create or replace function public.courier_log_summary()
returns table (
  courier_id uuid,
  pings bigint,
  inventory bigint,
  drops bigint,
  first_at timestamptz,
  last_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    t.courier_id,
    count(*) filter (where t.event_type = 'PING'),
    count(*) filter (where t.event_type = 'INVENTORY_DIFF'),
    count(*) filter (where t.event_type = 'ITEM_DROP'),
    min(t.created_at),
    max(t.created_at)
  from public.telemetry_logs t
  group by t.courier_id
$$;

revoke all on function public.courier_log_summary() from public, anon, authenticated;
grant execute on function public.courier_log_summary() to service_role;

create index if not exists telemetry_logs_created_idx on public.telemetry_logs (created_at desc);
