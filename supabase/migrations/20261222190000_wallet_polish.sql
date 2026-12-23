-- Faster wallet history, and a minimum order for shops whose owner delivers themselves.
create index if not exists monument_transactions_from_idx
  on monument_transactions (from_account_id, created_at desc);
create index if not exists monument_transactions_to_idx
  on monument_transactions (to_account_id, created_at desc);

alter table profiles
  add column if not exists self_delivery_min_cost numeric(14, 4) not null default 0;
