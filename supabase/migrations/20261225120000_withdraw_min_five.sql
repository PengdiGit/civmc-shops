-- New wallet withdrawals must be at least 5 diamonds. Deposits stay at 1 or more.
-- Older withdrawals below 5 stay as they are, so the check is not validated against existing rows.
alter table public.wallet_requests
  drop constraint if exists wallet_requests_amount_check;

alter table public.wallet_requests
  add constraint wallet_requests_amount_check
  check (
    amount = round(amount, 2)
    and (
      (kind = 'deposit' and amount >= 1)
      or (kind = 'withdraw' and amount >= 5)
    )
  ) not valid;
