-- A typed Minecraft name is not reserved until a head admin verifies the account.
drop index if exists public.profiles_mc_uuid_uidx;

create unique index if not exists profiles_mc_uuid_verified_uidx
  on public.profiles (mc_uuid)
  where mc_uuid is not null and verified_at is not null;

create unique index if not exists profiles_mc_username_verified_uidx
  on public.profiles (lower(mc_username))
  where verified_at is not null
    and mc_username is not null
    and btrim(mc_username) <> '';
