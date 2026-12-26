-- Test money is a third wallet balance. It is spent first and remains test money
-- wherever it moves, including through escrow.
begin;

alter table public.monument_accounts
  add column test_diamonds numeric not null default 0,
  add constraint monument_accounts_test_diamonds_check
    check (test_diamonds >= 0 and test_diamonds + promo_diamonds <= balance_diamonds);

alter table public.monument_transactions
  add column test_amount numeric not null default 0,
  add column escrow_key text,
  add constraint monument_transactions_test_amount_check
    check (test_amount >= 0 and test_amount <= amount);

create index monument_transactions_escrow_key
  on public.monument_transactions(escrow_key) where escrow_key is not null;

insert into public.monument_accounts(external_ref, label, is_system)
values ('WALLET_TEST', 'CivShops test money', true);

CREATE OR REPLACE FUNCTION public.wallet_transfer(p_from uuid, p_to uuid, p_amount numeric, p_memo text, p_delivery_id uuid, p_kind text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_from numeric;
  v_to numeric;
  v_from_promo numeric;
  v_to_promo numeric;
  v_from_owner uuid;
  v_to_owner uuid;
  v_id uuid;
  v_first uuid;
  v_second uuid;
  v_kind text := coalesce(p_kind, '');
  v_debit_promo numeric := 0;
  v_credit_promo numeric := 0;
  v_charged numeric := 0;
  v_restored numeric := 0;
  v_from_test numeric;
  v_to_test numeric;
  v_from_system boolean;
  v_from_ref text;
  v_to_ref text;
  v_test numeric := 0;
  v_key text;
  v_held_test numeric;
  v_external boolean := coalesce(current_setting('pfa.wallet_external', true), '') = 'on';
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Transfer amount must be positive.';
  end if;
  if p_from = p_to then
    raise exception 'Cannot transfer to the same account.';
  end if;
  if p_from::text < p_to::text then
    v_first := p_from; v_second := p_to;
  else
    v_first := p_to; v_second := p_from;
  end if;
  perform 1 from monument_accounts where id = v_first for update;
  perform 1 from monument_accounts where id = v_second for update;
  select balance_diamonds, promo_diamonds, owner_profile_id, test_diamonds, coalesce(is_system,false), external_ref
    into v_from, v_from_promo, v_from_owner, v_from_test, v_from_system, v_from_ref
    from monument_accounts where id = p_from;
  select balance_diamonds, promo_diamonds, owner_profile_id, test_diamonds, external_ref
    into v_to, v_to_promo, v_to_owner, v_to_test, v_to_ref
    from monument_accounts where id = p_to;
  if v_from is null or v_to is null then
    raise exception 'Wallet account not found.';
  end if;
  if v_from < p_amount then
    raise exception 'Not enough in your CivShops wallet (have %, need %). Deposit diamonds from the Wallet page.', v_from, p_amount;
  end if;

  if v_from_ref = 'PFA_ESCROW' or v_to_ref = 'PFA_ESCROW' then
    v_key := nullif(current_setting('pfa.wallet_escrow_key', true), '');
    if v_key is null and p_delivery_id is not null then
      v_key := 'delivery:' || p_delivery_id::text;
    end if;
  end if;

  if v_external then
    v_test := 0;
  elsif v_from_ref = 'WALLET_TEST' and v_kind = 'test_money' then
    v_test := p_amount;
  elsif v_from_ref = 'PFA_ESCROW' then
    if v_key is not null then
      select
        coalesce(sum(case when to_account_id = p_from then test_amount else -test_amount end), 0)
      into v_held_test
      from monument_transactions
      where escrow_key = v_key and (from_account_id = p_from or to_account_id = p_from);
      v_test := least(p_amount, greatest(v_held_test, 0));
    elsif v_from_test > 0
      and v_kind <> 'withdraw'
      and coalesce(p_memo, '') !~ '^Withdrawal (cancelled|rejected|hold released) ' then
      raise exception 'Could not identify the escrow payment for this transfer.';
    end if;
  elsif not v_from_system then
    if v_kind = 'withdraw' or v_to_ref = 'WALLET_PAYOUTS' then
      v_test := 0;
    elsif v_kind = 'promo' then
      -- A promo reversal removes credit.
      v_test := 0;
    else
      v_test := least(p_amount, v_from_test);
    end if;
  end if;
  v_test := round(v_test, 4);

  if v_test > 0 and (v_kind = 'withdraw' or v_to_ref = 'WALLET_PAYOUTS') then
    raise exception 'Test money cannot be withdrawn.';
  end if;

  if not v_from_system and (v_kind = 'withdraw' or v_to_ref = 'WALLET_PAYOUTS')
     and v_from_test > 0 then
    if p_amount > round(v_from - v_from_promo - v_from_test, 4) then
      raise exception 'You can withdraw up to % diamonds. Test money and credit cannot be withdrawn.',
        round(greatest(v_from - v_from_promo - v_from_test, 0), 4);
    end if;
  end if;

  if v_from_owner is not null then
    if v_kind = 'withdraw' then
      if p_amount > round(v_from - v_from_promo - v_from_test, 4) then
        raise exception 'You can withdraw up to % diamonds. Credit cannot be withdrawn.', round(v_from - v_from_promo - v_from_test, 4);
      end if;
    elsif v_kind = 'escrow' then
      -- Orders spend test money first, then credit.
      v_debit_promo := least(greatest(p_amount - v_test, 0), v_from_promo);
    elsif v_kind = 'promo' then
      -- A promo reversal removes credit.
      v_debit_promo := least(p_amount, v_from_promo);
    end if;
  end if;

  if v_to_owner is not null then
    if v_kind = 'promo' then
      v_credit_promo := p_amount;
    elsif v_kind = 'refund' and p_delivery_id is not null then
      select coalesce(sum(promo_amount), 0) into v_charged
        from monument_transactions
        where delivery_id = p_delivery_id
          and from_account_id = p_to
          and kind = 'escrow';
      select coalesce(sum(promo_amount), 0) into v_restored
        from monument_transactions
        where delivery_id = p_delivery_id
          and to_account_id = p_to
          and kind = 'refund';
      v_credit_promo := least(greatest(p_amount - v_test, 0), greatest(v_charged - v_restored, 0));
    end if;
  end if;

  update monument_accounts
    set balance_diamonds = round(v_from - p_amount, 4),
        promo_diamonds = round(v_from_promo - v_debit_promo, 4),
        test_diamonds = round(v_from_test - v_test, 4)
    where id = p_from;
  update monument_accounts
    set balance_diamonds = round(v_to + p_amount, 4),
        promo_diamonds = round(v_to_promo + v_credit_promo, 4),
        test_diamonds = round(v_to_test + v_test, 4)
    where id = p_to;
  insert into monument_transactions (from_account_id, to_account_id, amount, memo, delivery_id, kind, promo_amount, test_amount, escrow_key)
  values (p_from, p_to, p_amount, p_memo, p_delivery_id, p_kind, round(v_debit_promo + v_credit_promo, 4), v_test, v_key)
  returning id into v_id;
  return v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.wallet_credit_external(p_from_ref text, p_to uuid, p_amount numeric, p_memo text, p_kind text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_from uuid;
  v_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Transfer amount must be positive.';
  end if;
  select id into v_from from monument_accounts where external_ref = p_from_ref for update;
  if v_from is null then
    raise exception 'Wallet account % missing.', p_from_ref;
  end if;
  update monument_accounts
    set balance_diamonds = round(balance_diamonds + p_amount, 4)
    where id = v_from;
  perform set_config('pfa.wallet_external', 'on', true);
  v_id := public.wallet_transfer(v_from, p_to, p_amount, p_memo, null, p_kind);
  perform set_config('pfa.wallet_external', '', true);
  return v_id;
end;
$function$;

-- Link buy order escrow holds to their payouts and refunds.
do $patch$
declare
  def text;
  old_text text;
  new_text text;
begin
  def := pg_get_functiondef('public.buy_order_action(text,jsonb)'::regprocedure);
  foreach old_text in array array[
    $a$v_tx := public.wallet_transfer(v_buyer_wallet,v_escrow,o.price,left('Buy order: '||b.title,180),null,'transfer');$a$,
    $a$v_tx := public.wallet_transfer(v_escrow,o.seller_wallet,o.price,left('Buy order payment: '||b.title,180),null,'payout');$a$,
    $a$v_tx := public.wallet_transfer(v_escrow,o.buyer_wallet,o.price,left('Buy order refund: '||b.title,180),null,'refund');$a$
  ] loop
    if position(old_text in def) = 0 then
      raise exception 'Buy order wallet transfer not found: %', old_text;
    end if;
    new_text := $a$perform set_config('pfa.wallet_escrow_key', 'buy_order:' || o.id::text, true); $a$
      || old_text
      || $a$ perform set_config('pfa.wallet_escrow_key', '', true);$a$;
    def := replace(def, old_text, new_text);
  end loop;
  execute def;
end;
$patch$;

create function public.wallet_test_summary()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((
    select jsonb_build_object(
      'balance', a.balance_diamonds,
      'promo_diamonds', a.promo_diamonds,
      'test_diamonds', a.test_diamonds,
      'transactions', coalesce((
        select jsonb_object_agg(t.id::text, t.test_amount)
        from (
          select id, test_amount
          from public.monument_transactions
          where (from_account_id = a.id or to_account_id = a.id)
          order by created_at desc
          limit 40
        ) t
        where t.test_amount > 0
      ), '{}'::jsonb)
    )
    from public.profiles p
    join public.monument_accounts a on a.id = p.monument_account_id
    where p.id = auth.uid()
  ), '{}'::jsonb);
$$;
revoke all on function public.wallet_test_summary() from public, anon, authenticated;
grant execute on function public.wallet_test_summary() to authenticated, service_role;

do $grant$
declare
  u uuid;
  acc uuid;
  source uuid;
begin
  select id into source from public.monument_accounts where external_ref = 'WALLET_TEST' for update;
  foreach u in array array[
    'c1b50103-210b-4ddf-88ad-51c1f0ba2377'::uuid,
    '0356cb03-b7c0-4b8d-8a55-ae415124c0f2'::uuid
  ] loop
    if not exists (select 1 from public.profiles where id = u) then
      raise exception 'Test account % not found.', u;
    end if;
    acc := public.promo_wallet_id(u);
    update public.monument_accounts
      set balance_diamonds = balance_diamonds + 1000,
          test_diamonds = test_diamonds + 1000
      where id = source;
    perform public.wallet_transfer(source, acc, 1000, 'Test money added', null, 'test_money');
  end loop;
end;
$grant$;

commit;
