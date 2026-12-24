-- Bank withdrawals can be as small as 0.01 diamonds. Deposits stay at 1 or more.
alter table public.wallet_requests
  drop constraint if exists wallet_requests_amount_check;

alter table public.wallet_requests
  add constraint wallet_requests_amount_check
  check (
    amount = round(amount, 2)
    and (
      (kind = 'deposit' and amount >= 1)
      or (kind = 'withdraw' and amount >= 0.01)
    )
  );
