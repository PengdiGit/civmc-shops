-- Free diamonds through 15 January 2027 (Asia/Dubai) for completing CivShops tasks.
-- Each task pays once, into the player's wallet, as soon as the task is done.

create table if not exists public.promo_awards (
  user_id uuid not null references public.profiles(id) on delete cascade,
  task text not null check (task in ('verify', 'shop', 'scans', 'deposit', 'order')),
  amount numeric(14, 4) not null check (amount > 0),
  tx_id uuid references public.monument_transactions(id) on delete set null,
  awarded_at timestamptz not null default now(),
  primary key (user_id, task)
);

alter table public.promo_awards enable row level security;

drop policy if exists "promo_awards_own" on public.promo_awards;
create policy "promo_awards_own" on public.promo_awards
  for select to authenticated
  using (user_id = (select auth.uid()) or (select is_head()));

revoke all on table public.promo_awards from anon, authenticated;
grant select on table public.promo_awards to authenticated;

create or replace function public.promo_open()
returns boolean
language sql
stable
as $$
  select now() <= timestamptz '2027-01-15 23:59:59+04';
$$;

-- Only accounts created on or after 23 December 2026, Asia/Dubai.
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

create or replace function public.promo_wallet_id(p_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_label text;
begin
  select monument_account_id into v_id from profiles where id = p_user;
  if v_id is not null then
    return v_id;
  end if;
  select id into v_id from monument_accounts where external_ref = 'user:' || p_user::text;
  if v_id is null then
    select coalesce(nullif(username, ''), p_user::text) into v_label from profiles where id = p_user;
    insert into monument_accounts (external_ref, label, balance_diamonds, owner_profile_id)
    values ('user:' || p_user::text, v_label, 0, p_user)
    returning id into v_id;
  end if;
  update profiles set monument_account_id = v_id where id = p_user and monument_account_id is null;
  return v_id;
end;
$$;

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
begin
  if v_user is null then
    raise exception 'Not logged in.';
  end if;
  perform public.award_promo_rewards(v_user);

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
    'open', public.promo_eligible(v_user),
    'eligible', public.promo_eligible(v_user),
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

create or replace function public.promo_award_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.award_promo_rewards(new.id);
  return new;
end;
$$;

create or replace function public.promo_award_shop()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.award_promo_rewards(new.owner_id);
  return new;
end;
$$;

create or replace function public.promo_award_scan()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  select id into v_user
  from profiles
  where verified_at is not null
    and mc_username is not null
    and lower(mc_username) = lower(new.player)
  limit 1;
  if v_user is not null then
    perform public.award_promo_rewards(v_user);
  end if;
  return new;
end;
$$;

create or replace function public.promo_award_deposit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kind = 'deposit' and new.status = 'credited' then
    perform public.award_promo_rewards(new.user_id);
  end if;
  return new;
end;
$$;

create or replace function public.promo_award_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sender_id is not null and new.escrow_tx_id is not null then
    perform public.award_promo_rewards(new.sender_id);
  end if;
  return new;
end;
$$;

drop trigger if exists promo_award_profile on public.profiles;
create trigger promo_award_profile
  after insert or update of verified_at, mc_username on public.profiles
  for each row execute function public.promo_award_profile();

drop trigger if exists promo_award_shop on public.shops;
create trigger promo_award_shop
  after insert on public.shops
  for each row execute function public.promo_award_shop();

drop trigger if exists promo_award_scan on public.scan_players;
create trigger promo_award_scan
  after insert or update of scan_count on public.scan_players
  for each row execute function public.promo_award_scan();

drop trigger if exists promo_award_deposit on public.wallet_requests;
create trigger promo_award_deposit
  after update of status on public.wallet_requests
  for each row execute function public.promo_award_deposit();

drop trigger if exists promo_award_order on public.deliveries;
create trigger promo_award_order
  after insert or update of escrow_tx_id on public.deliveries
  for each row execute function public.promo_award_order();

revoke all on function public.promo_open() from public;
revoke all on function public.promo_wallet_id(uuid) from public, anon, authenticated;
revoke all on function public.award_promo_task(uuid, text, numeric, text) from public, anon, authenticated;
revoke all on function public.award_promo_rewards(uuid) from public, anon, authenticated;
revoke all on function public.promo_status() from public, anon;
grant execute on function public.promo_status() to authenticated;
grant execute on function public.award_promo_rewards(uuid) to service_role;

-- Pay anyone who has already finished a task.
do $$
declare
  r record;
begin
  for r in select id from profiles loop
    perform public.award_promo_rewards(r.id);
  end loop;
end $$;
