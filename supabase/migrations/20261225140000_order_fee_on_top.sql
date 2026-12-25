-- New shop orders charge the buyer 5% of the goods on top of the item cost.
-- Existing orders keep the old rule, where that cut came out of the goods payment.

alter table public.deliveries
  add column if not exists order_fee_on_top boolean not null default false;
