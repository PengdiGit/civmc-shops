-- Staged courier SLA: pickup arrival, dropoff arrival, reclaim bans, last known coords.

alter table deliveries
  add column if not exists pickup_arrived_at timestamptz,
  add column if not exists dropoff_arrived_at timestamptz,
  add column if not exists last_courier_x integer,
  add column if not exists last_courier_y integer,
  add column if not exists last_courier_z integer,
  add column if not exists last_courier_at timestamptz;

alter table delivery_settings
  add column if not exists pickup_radius_blocks integer not null default 150,
  add column if not exists dropoff_radius_blocks integer not null default 150,
  add column if not exists sla_after_pickup_minutes integer not null default 150;

-- Keep defaults aligned with: 30m to pickup, then 2.5h (150m) → 3h total from claim.
update delivery_settings
set
  sla_start_minutes = coalesce(sla_start_minutes, 30),
  sla_finish_hours = coalesce(sla_finish_hours, 3),
  pickup_radius_blocks = coalesce(pickup_radius_blocks, 150),
  dropoff_radius_blocks = coalesce(dropoff_radius_blocks, 150),
  sla_after_pickup_minutes = coalesce(sla_after_pickup_minutes, 150)
where id = 1;

create table if not exists delivery_reclaim_bans (
  delivery_id uuid not null references deliveries(id) on delete cascade,
  courier_id uuid not null references profiles(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  primary key (delivery_id, courier_id)
);

create index if not exists delivery_reclaim_bans_courier_idx
  on delivery_reclaim_bans (courier_id);

alter table delivery_reclaim_bans enable row level security;
