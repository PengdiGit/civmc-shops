-- Promo diamonds are only for accounts created on or after 23 December 2026, Asia/Dubai.
-- Reverse awards that were paid to earlier accounts.

create or replace function public.promo_eligible(p_user uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select public.promo_open()
    and exists (
      select 1 from profiles
      where id = p_user
        and created_at >= timestamptz '2026-12-23 00:00:00+04'
    );
$$;

revoke all on function public.promo_eligible(uuid) from public, anon, authenticated;

create or replace function public.award_promo_task(p_user uuid, p_task text, p_amount numeric, p_label text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_acc uuid;
  v_tx uuid;
  v_inserted text;
begin
  if p_user is null or not public.promo_eligible(p_user) then
    return false;
  end if;
  insert into promo_awards (user_id, task, amount)
  values (p_user, p_task, p_amount)
  on conflict (user_id, task) do nothing
  returning task into v_inserted;
  if v_inserted is null then
    return false;
  end if;
  v_acc := public.promo_wallet_id(p_user);
  v_tx := public.wallet_credit_external('WALLET_DEPOSITS', v_acc, p_amount, 'Promo: ' || p_label, 'promo');
  update promo_awards set tx_id = v_tx where user_id = p_user and task = p_task;
  insert into notifications (user_id, type, payload)
  values (
    p_user,
    'wallet',
    jsonb_build_object(
      'title', 'Promo diamonds added',
      'body', p_amount::text || ' diamonds were added to your wallet for: ' || p_label || '.'
    )
  );
  return true;
end;
$$;

create or replace function public.award_promo_rewards(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_verified boolean;
  v_mc text;
  v_scans integer := 0;
  v_deposited numeric := 0;
begin
  if p_user is null or not public.promo_eligible(p_user) then
    return;
  end if;

  select verified_at is not null, mc_username
    into v_verified, v_mc
  from profiles
  where id = p_user;
  if not found then
    return;
  end if;

  if v_verified then
    perform public.award_promo_task(p_user, 'verify', 3, 'Sign up and verify your account');
  end if;

  if exists (select 1 from shops where owner_id = p_user) then
    perform public.award_promo_task(p_user, 'shop', 2, 'Set up a shop');
  end if;

  if v_verified and v_mc is not null and btrim(v_mc) <> '' then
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
  v_verified boolean := false;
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

  select verified_at is not null, mc_username into v_verified, v_mc
  from profiles where id = v_user;
  if v_verified and v_mc is not null then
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
      jsonb_build_object('id', 'verify', 'label', 'Sign up and verify your account', 'reward', 3, 'done', v_verified, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'verify')),
      jsonb_build_object('id', 'shop', 'label', 'Set up a shop', 'reward', 2, 'done', v_shop, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'shop')),
      jsonb_build_object('id', 'scans', 'label', 'Download the mod and scan 10 shops', 'reward', 3, 'done', coalesce(v_scans, 0) >= 10, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'scans'), 'progress', coalesce(v_scans, 0), 'goal', 10),
      jsonb_build_object('id', 'deposit', 'label', 'Deposit 10 diamonds into your wallet', 'reward', 2, 'done', v_deposited >= 10, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'deposit'), 'progress', v_deposited, 'goal', 10),
      jsonb_build_object('id', 'order', 'label', 'Order something on CivShops', 'reward', 2, 'done', v_order, 'paid', exists (select 1 from promo_awards where user_id = v_user and task = 'order'))
    )
  );
end;
$$;

do $$
declare
  r record;
  v_acc uuid;
  v_deposits uuid;
  v_total numeric;
begin
  select id into v_deposits from monument_accounts where external_ref = 'WALLET_DEPOSITS' for update;
  if v_deposits is null then
    raise exception 'WALLET_DEPOSITS account missing.';
  end if;

  for r in
    select a.user_id, sum(a.amount) as amount
    from promo_awards a
    join profiles p on p.id = a.user_id
    where p.created_at < timestamptz '2026-12-23 00:00:00+04'
    group by a.user_id
  loop
    v_acc := public.promo_wallet_id(r.user_id);
    v_total := r.amount;
    perform public.wallet_transfer(
      v_acc,
      v_deposits,
      v_total,
      'Promo reversed: account was created before 23 December',
      null,
      'promo'
    );
    update monument_accounts
      set balance_diamonds = round(balance_diamonds - v_total, 4)
      where id = v_deposits;
    delete from promo_awards where user_id = r.user_id;
    delete from notifications
      where user_id = r.user_id
        and type = 'wallet'
        and payload->>'title' = 'Promo diamonds added';
    insert into notifications (user_id, type, payload)
    values (
      r.user_id,
      'wallet',
      jsonb_build_object(
        'title', 'Promo diamonds reversed',
        'body', v_total::text || ' promo diamonds were removed. The free diamonds are only for accounts created from 23 December.'
      )
    );
  end loop;
end $$;
