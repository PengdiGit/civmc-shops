-- Players may read and save only their own sort code. Drop the default extra grants.
revoke all on table public.wallet_settings from public, anon, authenticated;
grant select, insert, update on table public.wallet_settings to authenticated;
