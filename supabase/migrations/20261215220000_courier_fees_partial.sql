-- Tiered courier fees + partial fulfillment fields.

alter table public.delivery_settings
  add column if not exists max_courier_pay numeric(14, 4) not null default 25;

comment on column public.delivery_settings.base_courier_pay is
  'Flat diamonds added to every courier job before distance.';
comment on column public.delivery_settings.max_courier_pay is
  'Cap on courier delivery fee (base + distance). Item cost is separate.';

update public.delivery_settings
set
  base_courier_pay = 3,
  max_courier_pay = 25,
  -- Legacy per-block knobs unused by the tiered formula; keep non-null.
  distance_per_block = 0,
  distance_per_1000_bonus = 0
where id = 1;

alter table public.deliveries
  add column if not exists order_quantity integer,
  add column if not exists fulfilled_item_cost numeric(14, 4);

comment on column public.deliveries.order_quantity is
  'Listing packs ordered (single-listing jobs). Null for multi-line basket jobs.';
comment on column public.deliveries.fulfilled_item_cost is
  'Diamonds of goods actually bought/delivered when short on stock. Null = full item_cost.';
