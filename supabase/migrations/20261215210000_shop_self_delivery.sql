-- Shop-owner self-delivery prefs (global for all their shops) + per-job SLA hours.

alter table public.profiles
  add column if not exists self_delivery_enabled boolean not null default false,
  add column if not exists self_delivery_pricing_mode text not null default 'formula'
    check (self_delivery_pricing_mode in ('free', 'flat', 'formula')),
  add column if not exists self_delivery_flat_fee numeric(12,4) not null default 0,
  add column if not exists self_delivery_formula_pct numeric(8,2) not null default 100,
  add column if not exists auto_stock_all_shops boolean not null default true;

comment on column public.profiles.self_delivery_enabled is
  'When true, store orders are fulfilled by the shop owner (Discord ping + board) with owner pricing.';
comment on column public.profiles.self_delivery_pricing_mode is
  'free = 0 delivery fee; flat = self_delivery_flat_fee; formula = usual quote × formula_pct/100.';
comment on column public.profiles.auto_stock_all_shops is
  'Dashboard master toggle: when changed, syncs shops.auto_stock_enabled for all owned shops.';

alter table public.deliveries
  add column if not exists self_delivery boolean not null default false,
  add column if not exists sla_hours numeric(8,2);

comment on column public.deliveries.self_delivery is
  'Shop-owner fulfilled store order (seller is the courier).';
comment on column public.deliveries.sla_hours is
  'Finish window hours from claim/open (e.g. 48). Null = use global courier settings.';

-- Default shop-owner finish window (hours) for self-delivery jobs.
alter table public.delivery_settings
  add column if not exists self_delivery_hours numeric(8,2) not null default 48;

update public.profiles p
set auto_stock_all_shops = coalesce((
  select bool_and(coalesce(s.auto_stock_enabled, true))
  from public.shops s
  where s.owner_id = p.id and coalesce(s.archived, false) = false
), true)
where exists (select 1 from public.shops s where s.owner_id = p.id);
