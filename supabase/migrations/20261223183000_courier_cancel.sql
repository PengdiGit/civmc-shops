-- Couriers can drop a claimed job. A late "other" cancel asks the head admin
-- whether to lower that courier's rating.

alter table public.profiles
  add column if not exists courier_rating numeric(4, 2) not null default 5;

alter table public.profiles
  drop constraint if exists profiles_courier_rating_check;
alter table public.profiles
  add constraint profiles_courier_rating_check
  check (courier_rating >= 0 and courier_rating <= 5);

create table if not exists public.courier_job_cancels (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries(id) on delete cascade,
  courier_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('no_items', 'other')),
  note text,
  claimed_at timestamptz,
  late boolean not null default false,
  rating_applied boolean not null default false,
  rating_before numeric(4, 2),
  rating_after numeric(4, 2),
  reviewed_by_discord text,
  reviewed_at timestamptz,
  dm_messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists courier_job_cancels_delivery_idx
  on public.courier_job_cancels (delivery_id, created_at desc);

alter table public.courier_job_cancels enable row level security;
revoke all on table public.courier_job_cancels from anon, authenticated;

create or replace function public.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF OLD.id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Cannot edit another profile';
  END IF;
  NEW.is_admin := OLD.is_admin;
  NEW.is_head := OLD.is_head;
  NEW.is_mod := OLD.is_mod;
  NEW.is_business := OLD.is_business;
  NEW.is_nation := OLD.is_nation;
  NEW.place_city := OLD.place_city;
  NEW.place_nation := OLD.place_nation;
  NEW.timed_out := OLD.timed_out;
  NEW.timed_out_until := OLD.timed_out_until;
  NEW.verified_at := OLD.verified_at;
  NEW.username := OLD.username;
  NEW.mc_username := OLD.mc_username;
  NEW.discord_username := OLD.discord_username;
  NEW.discord_id := OLD.discord_id;
  NEW.discord_linked_at := OLD.discord_linked_at;
  NEW.microsoft_id := OLD.microsoft_id;
  NEW.mc_uuid := OLD.mc_uuid;
  NEW.mc_linked_at := OLD.mc_linked_at;
  NEW.civinfo_known := OLD.civinfo_known;
  NEW.mc_link_method := OLD.mc_link_method;
  NEW.created_at := OLD.created_at;
  NEW.last_mod_heartbeat_at := OLD.last_mod_heartbeat_at;
  NEW.courier_rating := OLD.courier_rating;
  NEW.courier_strikes := OLD.courier_strikes;
  NEW.is_courier := OLD.is_courier;
  RETURN NEW;
END;
$$;

revoke update (courier_rating, courier_strikes, is_courier) on public.profiles from anon, authenticated;
