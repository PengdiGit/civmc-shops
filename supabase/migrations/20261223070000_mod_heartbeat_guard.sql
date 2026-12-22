-- Only the deliveries function (service role) may stamp mod presence.
-- Players must not be able to mark themselves as running the mod.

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
  RETURN NEW;
END;
$$;

revoke update (last_mod_heartbeat_at) on public.profiles from anon, authenticated;
