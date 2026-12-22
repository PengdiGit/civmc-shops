-- Player Monument Bank sort codes are private. Profiles are publicly readable.
create table if not exists public.wallet_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  mb_sort_code text,
  updated_at timestamptz not null default now(),
  constraint wallet_settings_sort_chk check (
    mb_sort_code is null
    or mb_sort_code ~ '^[A-Z0-9][A-Z0-9-]{1,15}$'
  )
);

alter table public.wallet_settings enable row level security;

revoke all on table public.wallet_settings from public, anon, authenticated;
grant select, insert, update on table public.wallet_settings to authenticated;

drop policy if exists "wallet_settings_own" on public.wallet_settings;
create policy "wallet_settings_own" on public.wallet_settings
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "wallet_settings_insert" on public.wallet_settings;
create policy "wallet_settings_insert" on public.wallet_settings
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "wallet_settings_update" on public.wallet_settings;
create policy "wallet_settings_update" on public.wallet_settings
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
