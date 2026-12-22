-- CivShops wallet: players deposit diamonds by Monument Bank transfer to the CivShops sort code,
-- the head admin verifies each payment, and withdrawals are paid out by hand the same way.
-- The existing ledger (monument_accounts / monument_transactions) is the wallet balance.

alter table monument_transactions add column if not exists kind text;

create table if not exists wallet_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('deposit', 'withdraw')),
  amount integer not null check (amount >= 1),
  credited_amount numeric(14, 4),
  reference text not null unique,
  payout_sort_code text,
  status text not null default 'pending' check (status in ('pending', 'credited', 'paid', 'rejected', 'cancelled')),
  staff_note text,
  hold_tx_id uuid references monument_transactions(id) on delete set null,
  resolved_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (kind <> 'withdraw' or payout_sort_code is not null)
);

create index if not exists wallet_requests_user_idx on wallet_requests (user_id, created_at desc);
create index if not exists wallet_requests_pending_idx on wallet_requests (status, created_at);

alter table wallet_requests enable row level security;

-- Reads only. Every write goes through the deliveries edge function (service role).
drop policy if exists "wallet_requests_read" on wallet_requests;
create policy "wallet_requests_read" on wallet_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or (select is_head()));

revoke insert, update, delete on wallet_requests from anon, authenticated;

-- System accounts: diamonds received from Monument Bank, and diamonds paid back out.
insert into monument_accounts (external_ref, label, balance_diamonds, is_system)
values
  ('WALLET_DEPOSITS', 'CivShops wallet deposits', 0, true),
  ('WALLET_PAYOUTS', 'CivShops wallet payouts', 0, true)
on conflict (external_ref) do nothing;
