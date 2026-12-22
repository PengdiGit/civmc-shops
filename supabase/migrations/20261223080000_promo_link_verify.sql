-- "Verify your account" for the promo means linking Discord and Minecraft.
-- Head-admin approval (verified_at) is not required.

create or replace function public.award_promo_rewards(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_linked boolean;
  v_mc text;
  v_scans integer := 0;
  v_deposited numeric := 0;
begin
  if p_user is null or not public.promo_eligible(p_user) then
    return;
  end if;

  select (discord_id is not null and mc_uuid is not null), mc_username
    into v_linked, v_mc
  from profiles
  where id = p_user;
  if not found then
    return;
  end if;

  if v_linked then
    perform public.award_promo_task(p_user, 'verify', 3, 'Link Discord and Minecraft');
  end if;

  if exists (select 1 from shops where owner_id = p_user) then
    perform public.award_promo_task(p_user, 'shop', 2, 'Set up a shop');
  end if;

  if v_mc is not null and btrim(v_mc) <> '' then
    select coalesce(scan_count, 0) into v_scans
    from scan_players
    where lower(player) = lower(v_mc);
    if coalesce(v_scans, 0) >= 10 then
      perform public.award_promo_task(p_user, 'scans', 3, 'Scan 10 shops with the mod');
    end if;
  end if;

  select coalesce(sum(coalesce(credited_amount, amount)), 0) into v_deposited
  from wallet_requests
  where user_id = p_user and kind = 'deposit' and status = 'credited';
  if v_deposited >= 10 then
    perform public.award_promo_task(p_user, 'deposit', 2, 'Deposit 10 diamonds');
  end if;

  if exists (
    select 1 from deliveries
    where sender_id = p_user and escrow_tx_id is not null
  ) then
    perform public.award_promo_task(p_user, 'order', 2, 'Order something on CivShops');
  end if;
end;
$$;

create or replace function public.promo_status()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_linked boolean := false;
  v_mc text;
  v_scans integer := 0;
  v_deposited numeric := 0;
  v_shop boolean := false;
  v_order boolean := false;
  v_eligible boolean := false;
begin
  if v_user is null then
    raise exception 'Not logged in.';
  end if;
  v_eligible := public.promo_eligible(v_user);
  if v_eligible then
    perform public.award_promo_rewards(v_user);
  end if;

  select (discord_id is not null and mc_uuid is not null), mc_username
    into v_linked, v_mc
  from profiles where id = v_user;
  if v_mc is not null then
    select coalesce(scan_count, 0) into v_scans
    from scan_players where lower(player) = lower(v_mc);
  end if;
  select coalesce(sum(coalesce(credited_amount, amount)), 0) into v_deposited
  from wallet_requests
  where user_id = v_user and kind = 'deposit' and status = 'credited';
  v_shop := exists (select 1 from shops where owner_id = v_user);
  v_order := exists (select 1 from deliveries where sender_id = v_user and escrow_tx_id is not null);

  return jsonb_build_object(
    'open', v_eligible,
    'eligible', v_eligible,
    'ends_at', '2027-01-15T23:59:59+04:00',
    'tasks', jsonb_build_array(
      jsonb_build_object('id', 'verify', 'label', 'Link Discord and Minecraft', 'reward', 3, 'done', coalesce(v_linked, false), 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'verify')),
      jsonb_build_object('id', 'shop', 'label', 'Set up a shop', 'reward', 2, 'done', v_shop, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'shop')),
      jsonb_build_object('id', 'scans', 'label', 'Download the mod and scan 10 shops', 'reward', 3, 'done', coalesce(v_scans, 0) >= 10, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'scans'), 'progress', coalesce(v_scans, 0), 'goal', 10),
      jsonb_build_object('id', 'deposit', 'label', 'Deposit 10 diamonds into your wallet', 'reward', 2, 'done', v_deposited >= 10, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'deposit'), 'progress', v_deposited, 'goal', 10),
      jsonb_build_object('id', 'order', 'label', 'Order something on CivShops', 'reward', 2, 'done', v_order, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'order'))
    )
  );
end;
$$;

revoke all on function public.award_promo_rewards(uuid) from public, anon, authenticated;
grant execute on function public.award_promo_rewards(uuid) to service_role;
revoke all on function public.promo_status() from public, anon;
grant execute on function public.promo_status() to authenticated;

drop trigger if exists promo_award_profile on public.profiles;
create trigger promo_award_profile
  after insert or update of discord_id, mc_uuid, mc_username on public.profiles
  for each row execute function public.promo_award_profile();

-- Pay accounts that already linked both, including ones an admin has not approved.
do $$
declare
  r record;
begin
  for r in
    select id from profiles
    where discord_id is not null and mc_uuid is not null
  loop
    perform public.award_promo_rewards(r.id);
  end loop;
end $$;
