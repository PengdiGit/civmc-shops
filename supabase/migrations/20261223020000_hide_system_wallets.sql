-- Signed-out visitors cannot read wallet accounts or transfers.
-- Signed-in players still see their own balance. Shared system accounts stay
-- readable to signed-in players, matching the current delivery policy.
revoke all on table public.monument_accounts from anon;
revoke all on table public.monument_transactions from anon;
revoke all on table public.wallet_requests from anon;
