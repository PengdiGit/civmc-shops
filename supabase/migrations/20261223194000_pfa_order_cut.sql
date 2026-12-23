-- PFA takes 5% of the item cost on a shop order. The buyer still pays the same
-- total. The 15% delivery cut stays separate. Both cuts are paid to the PFA wallet.

alter table public.deliveries
  add column if not exists pfa_order_cut numeric(14, 4) not null default 0;
