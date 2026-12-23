-- Wallet deposits and withdrawals can use diamond amounts with up to 2 decimal places.
alter table public.wallet_requests
  alter column amount type numeric(14, 4) using amount::numeric(14, 4);

alter table public.wallet_requests
  drop constraint if exists wallet_requests_amount_check;

alter table public.wallet_requests
  add constraint wallet_requests_amount_check
  check (amount >= 1 and amount = round(amount, 2));
