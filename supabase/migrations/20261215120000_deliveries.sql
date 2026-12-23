-- CivShops Deliveries / Logistics (beta)
-- Mock Monument Bank ledger + PO boxes + delivery jobs + courier apps + telemetry.

-- ---------------------------------------------------------------------------
-- Profile / shop extensions
-- ---------------------------------------------------------------------------
alter table profiles
  add column if not exists monument_account_id uuid,
  add column if not exists is_courier boolean not null default false,
  add column if not exists deliveries_beta boolean not null default false,
  add column if not exists default_dropoff_city text,
  add column if not exists default_dropoff_po_box_id uuid,
  add column if not exists default_dropoff_label text,
  add column if not exists default_dropoff_x integer,
  add column if not exists default_dropoff_y integer,
  add column if not exists default_dropoff_z integer,
  add column if not exists courier_strikes integer not null default 0,
  add column if not exists last_mod_heartbeat_at timestamptz;

alter table shops
  add column if not exists delivery_opt_in boolean not null default false;

create or replace function public.is_courier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_courier or is_head from profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.can_use_deliveries()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select is_head or deliveries_beta from profiles where id = auth.uid()),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Mock Monument Bank
-- ---------------------------------------------------------------------------
create table if not exists monument_accounts (
  id uuid primary key default gen_random_uuid(),
  external_ref text unique,
  label text not null,
  balance_diamonds numeric(14, 4) not null default 0 check (balance_diamonds >= 0),
  owner_profile_id uuid references profiles(id) on delete set null,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists monument_transactions (
  id uuid primary key default gen_random_uuid(),
  from_account_id uuid not null references monument_accounts(id),
  to_account_id uuid not null references monument_accounts(id),
  amount numeric(14, 4) not null check (amount > 0),
  memo text,
  delivery_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists monument_transactions_delivery_idx on monument_transactions (delivery_id);
create index if not exists monument_transactions_created_idx on monument_transactions (created_at desc);

-- PFA escrow middleman (idempotent seed)
insert into monument_accounts (external_ref, label, balance_diamonds, is_system)
values ('PFA_ESCROW', 'PFA Escrow Middleman', 0, true)
on conflict (external_ref) do nothing;

-- ---------------------------------------------------------------------------
-- PO boxes (head-admin registered)
-- PICKUP: shared courier NameLayer. DROPOFF: receiver personal NameLayer.
-- ---------------------------------------------------------------------------
create table if not exists po_boxes (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('PICKUP', 'DROPOFF')),
  code text not null unique,
  name text not null,
  city text not null,
  x integer not null,
  y integer not null,
  z integer not null,
  namelayer_group text not null,
  owner_profile_id uuid references profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists po_boxes_city_kind_idx on po_boxes (city, kind) where is_active;
create index if not exists po_boxes_owner_idx on po_boxes (owner_profile_id) where kind = 'DROPOFF';

-- profiles.default_dropoff_po_box_id FK (added after po_boxes exists)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_default_dropoff_po_box_id_fkey'
  ) then
    alter table profiles
      add constraint profiles_default_dropoff_po_box_id_fkey
      foreign key (default_dropoff_po_box_id) references po_boxes(id) on delete set null;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_monument_account_id_fkey'
  ) then
    alter table profiles
      add constraint profiles_monument_account_id_fkey
      foreign key (monument_account_id) references monument_accounts(id) on delete set null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Deliveries
-- ---------------------------------------------------------------------------
create table if not exists deliveries (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('P2P', 'STORE_DROP', 'STORE_BUY')),
  listing_id bigint references listings(id) on delete set null,
  shop_id bigint references shops(id) on delete set null,
  sender_id uuid references profiles(id) on delete set null,
  receiver_id uuid references profiles(id) on delete set null,
  seller_id uuid references profiles(id) on delete set null,
  courier_id uuid references profiles(id) on delete set null,
  status text not null default 'PENDING_DROP'
    check (status in (
      'PENDING_DROP', 'OPEN_FOR_CLAIM', 'CLAIMED', 'IN_TRANSIT',
      'DELIVERED', 'EXPIRED', 'REFUNDED', 'CANCELLED'
    )),
  pickup_po_box_id uuid references po_boxes(id) on delete set null,
  pickup_x integer,
  pickup_y integer,
  pickup_z integer,
  dropoff_po_box_id uuid references po_boxes(id) on delete set null,
  dropoff_city text,
  dropoff_label text,
  dropoff_x integer not null,
  dropoff_y integer not null,
  dropoff_z integer not null,
  blocks_distance integer not null default 0,
  item_cost numeric(14, 4) not null default 0,
  courier_payout numeric(14, 4) not null default 0,
  pfa_fee numeric(14, 4) not null default 0,
  total_charged numeric(14, 4) not null default 0,
  escrow_tx_id uuid references monument_transactions(id) on delete set null,
  items_summary text,
  claimed_at timestamptz,
  started_at timestamptz,
  delivered_at timestamptz,
  expires_at timestamptz not null,
  sla_start_deadline timestamptz,
  sla_finish_deadline timestamptz,
  discord_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists deliveries_status_idx on deliveries (status);
create index if not exists deliveries_courier_idx on deliveries (courier_id);
create index if not exists deliveries_sender_idx on deliveries (sender_id);
create index if not exists deliveries_receiver_idx on deliveries (receiver_id);
create index if not exists deliveries_open_idx on deliveries (created_at desc) where status = 'OPEN_FOR_CLAIM';

alter table monument_transactions
  drop constraint if exists monument_transactions_delivery_id_fkey;
alter table monument_transactions
  add constraint monument_transactions_delivery_id_fkey
  foreign key (delivery_id) references deliveries(id) on delete set null;

create table if not exists delivery_items (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references deliveries(id) on delete cascade,
  item_id text,
  item_name text not null,
  quantity integer not null default 1 check (quantity > 0),
  notes text,
  sort_order integer not null default 0
);

create index if not exists delivery_items_delivery_idx on delivery_items (delivery_id);

-- ---------------------------------------------------------------------------
-- Courier applications
-- ---------------------------------------------------------------------------
create table if not exists courier_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references profiles(id) on delete cascade,
  statement text not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'denied')),
  reviewed_by uuid references profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists courier_applications_one_pending_idx
  on courier_applications (applicant_id)
  where status = 'pending';

-- ---------------------------------------------------------------------------
-- Telemetry + admin warnings
-- ---------------------------------------------------------------------------
create table if not exists telemetry_logs (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid references deliveries(id) on delete cascade,
  courier_id uuid not null references profiles(id) on delete cascade,
  event_type text not null check (event_type in ('PING', 'INVENTORY_DIFF', 'ITEM_DROP')),
  x integer,
  y integer,
  z integer,
  dimension text,
  payload_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists telemetry_logs_delivery_idx on telemetry_logs (delivery_id, created_at);
create index if not exists telemetry_logs_courier_idx on telemetry_logs (courier_id, created_at desc);

create table if not exists admin_warnings (
  id uuid primary key default gen_random_uuid(),
  severity text not null default 'warn' check (severity in ('info', 'warn', 'critical')),
  type text not null check (type in (
    'SLA_MISSED', 'UNMODDED_ONLINE', 'INVENTORY_MISMATCH', 'REFUND_SOON'
  )),
  courier_id uuid references profiles(id) on delete set null,
  delivery_id uuid references deliveries(id) on delete set null,
  details text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists admin_warnings_open_idx on admin_warnings (created_at desc) where not resolved;

create table if not exists courier_unmodded_sessions (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references profiles(id) on delete cascade,
  delivery_id uuid references deliveries(id) on delete set null,
  start_time timestamptz not null default now(),
  end_time timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Delivery config (pricing)
-- ---------------------------------------------------------------------------
create table if not exists delivery_settings (
  id int primary key default 1 check (id = 1),
  base_courier_pay numeric(14, 4) not null default 5,
  distance_per_block numeric(14, 6) not null default 0.01,
  distance_per_1000_bonus numeric(14, 4) not null default 1,
  pfa_fee_rate numeric(8, 4) not null default 0.15,
  sla_start_minutes int not null default 30,
  sla_finish_hours int not null default 3,
  refund_days int not null default 7,
  shared_pickup_namelayer text not null default 'PFA-Couriers',
  updated_at timestamptz not null default now()
);

insert into delivery_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table monument_accounts enable row level security;
alter table monument_transactions enable row level security;
alter table po_boxes enable row level security;
alter table deliveries enable row level security;
alter table delivery_items enable row level security;
alter table courier_applications enable row level security;
alter table telemetry_logs enable row level security;
alter table admin_warnings enable row level security;
alter table courier_unmodded_sessions enable row level security;
alter table delivery_settings enable row level security;

-- PO boxes: beta users can read active; head manages via edge fn (service role)
drop policy if exists "po_boxes_read_active" on po_boxes;
create policy "po_boxes_read_active" on po_boxes
  for select to authenticated
  using (is_active and (select can_use_deliveries()) or (select is_head()));

-- Deliveries: participants + open board for couriers
drop policy if exists "deliveries_read" on deliveries;
create policy "deliveries_read" on deliveries
  for select to authenticated
  using (
    (select is_head())
    or sender_id = auth.uid()
    or receiver_id = auth.uid()
    or seller_id = auth.uid()
    or courier_id = auth.uid()
    or (status = 'OPEN_FOR_CLAIM' and (select is_courier()))
  );

drop policy if exists "delivery_items_read" on delivery_items;
create policy "delivery_items_read" on delivery_items
  for select to authenticated
  using (
    exists (
      select 1 from deliveries d
      where d.id = delivery_id
        and (
          (select is_head())
          or d.sender_id = auth.uid()
          or d.receiver_id = auth.uid()
          or d.seller_id = auth.uid()
          or d.courier_id = auth.uid()
          or (d.status = 'OPEN_FOR_CLAIM' and (select is_courier()))
        )
    )
  );

drop policy if exists "courier_apps_own" on courier_applications;
create policy "courier_apps_own" on courier_applications
  for select to authenticated
  using (applicant_id = auth.uid() or (select is_head()));

drop policy if exists "telemetry_staff_or_self" on telemetry_logs;
create policy "telemetry_staff_or_self" on telemetry_logs
  for select to authenticated
  using (
    courier_id = auth.uid()
    or (select is_head())
    or (select is_admin())
    or exists (
      select 1 from deliveries d
      where d.id = delivery_id
        and (d.sender_id = auth.uid() or d.receiver_id = auth.uid() or d.seller_id = auth.uid())
        and event_type = 'PING'
    )
  );

drop policy if exists "admin_warnings_head" on admin_warnings;
create policy "admin_warnings_head" on admin_warnings
  for select to authenticated
  using ((select is_head()) or (select is_admin()));

drop policy if exists "unmodded_head" on courier_unmodded_sessions;
create policy "unmodded_head" on courier_unmodded_sessions
  for select to authenticated
  using ((select is_head()) or (select is_admin()));

drop policy if exists "delivery_settings_read" on delivery_settings;
create policy "delivery_settings_read" on delivery_settings
  for select to authenticated
  using ((select can_use_deliveries()) or (select is_head()));

-- Own monument account balance readable for beta
drop policy if exists "monument_accounts_own" on monument_accounts;
create policy "monument_accounts_own" on monument_accounts
  for select to authenticated
  using (
    owner_profile_id = auth.uid()
    or (select is_head())
    or (is_system and (select can_use_deliveries()))
  );

drop policy if exists "monument_tx_related" on monument_transactions;
create policy "monument_tx_related" on monument_transactions
  for select to authenticated
  using (
    (select is_head())
    or exists (
      select 1 from monument_accounts a
      where a.id in (from_account_id, to_account_id)
        and a.owner_profile_id = auth.uid()
    )
  );
