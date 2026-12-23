-- Promo rewards are wallet credit: spent first on orders, and not withdrawable.
-- Ordinary diamonds stay on balance_diamonds. promo_diamonds is the credit portion of that balance.

alter table public.monument_accounts
  add column if not exists promo_diamonds numeric(14, 4) not null default 0;

alter table public.monument_transactions
  add column if not exists promo_amount numeric(14, 4) not null default 0;

create or replace function public.wallet_transfer(
  p_from uuid,
  p_to uuid,
  p_amount numeric,
  p_memo text,
  p_delivery_id uuid,
  p_kind text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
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
  select balance_diamonds, promo_diamonds, owner_profile_id
    into v_from, v_from_promo, v_from_owner
    from monument_accounts where id = p_from;
  select balance_diamonds, promo_diamonds, owner_profile_id
    into v_to, v_to_promo, v_to_owner
    from monument_accounts where id = p_to;
  if v_from is null or v_to is null then
    raise exception 'Wallet account not found.';
  end if;
  if v_from < p_amount then
    raise exception 'Not enough in your CivShops wallet (have %, need %). Deposit diamonds from the Wallet page.', v_from, p_amount;
  end if;

  if v_from_owner is not null then
    if v_kind = 'withdraw' then
      if p_amount > round(v_from - v_from_promo, 4) then
        raise exception 'You can withdraw up to % diamonds. Credit cannot be withdrawn.', round(v_from - v_from_promo, 4);
      end if;
    elsif v_kind = 'escrow' or v_kind = 'promo' then
      -- Orders spend credit first. A promo reversal also removes credit.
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
      v_credit_promo := least(p_amount, greatest(v_charged - v_restored, 0));
    end if;
  end if;

  update monument_accounts
    set balance_diamonds = round(v_from - p_amount, 4),
        promo_diamonds = round(v_from_promo - v_debit_promo, 4)
    where id = p_from;
  update monument_accounts
    set balance_diamonds = round(v_to + p_amount, 4),
        promo_diamonds = round(v_to_promo + v_credit_promo, 4)
    where id = p_to;
  insert into monument_transactions (from_account_id, to_account_id, amount, memo, delivery_id, kind, promo_amount)
  values (p_from, p_to, p_amount, p_memo, p_delivery_id, p_kind, round(v_debit_promo + v_credit_promo, 4))
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.wallet_transfer(uuid, uuid, numeric, text, uuid, text) from public, anon, authenticated;
grant execute on function public.wallet_transfer(uuid, uuid, numeric, text, uuid, text) to service_role;

-- Rebuild credit for wallets that already received promo rewards.
do $$
declare
  v_acc uuid;
  v_tx record;
  v_promo numeric;
  v_move numeric;
  v_charged numeric;
  v_restored numeric;
  v_kind text;
begin
  for v_acc in
    select distinct a.id
    from monument_accounts a
    where a.owner_profile_id is not null
      and (
        exists (
          select 1 from monument_transactions t
          where t.to_account_id = a.id and t.kind = 'promo'
        )
        or exists (
          select 1 from profiles p
          join promo_awards w on w.user_id = p.id
          where p.monument_account_id = a.id
        )
      )
  loop
    v_promo := 0;
    for v_tx in
      select id, from_account_id, to_account_id, amount, kind, memo, delivery_id
      from monument_transactions
      where from_account_id = v_acc or to_account_id = v_acc
      order by created_at, id
    loop
      v_kind := coalesce(v_tx.kind, '');
      if v_kind = '' and v_tx.memo like 'Escrow%' then
        v_kind := 'escrow';
      elsif v_kind = '' and (v_tx.memo like 'Refund%' or v_tx.memo like 'Short-stock refund%') then
        v_kind := 'refund';
      end if;
      v_move := 0;
      if v_tx.to_account_id = v_acc then
        if v_kind = 'promo' then
          v_move := v_tx.amount;
          v_promo := v_promo + v_move;
        elsif v_kind = 'refund' and v_tx.delivery_id is not null then
          select coalesce(sum(promo_amount), 0) into v_charged
            from monument_transactions
            where delivery_id = v_tx.delivery_id
              and from_account_id = v_acc
              and kind = 'escrow';
          select coalesce(sum(promo_amount), 0) into v_restored
            from monument_transactions
            where delivery_id = v_tx.delivery_id
              and to_account_id = v_acc
              and kind = 'refund'
              and id <> v_tx.id;
          v_move := least(v_tx.amount, greatest(v_charged - v_restored, 0));
          v_promo := v_promo + v_move;
        end if;
      elsif v_tx.from_account_id = v_acc and (v_kind = 'escrow' or v_kind = 'promo') then
        v_move := least(v_tx.amount, v_promo);
        v_promo := v_promo - v_move;
      end if;
      update monument_transactions
        set promo_amount = round(v_move, 4)
        where id = v_tx.id;
    end loop;
    update monument_accounts
      set promo_diamonds = round(v_promo, 4)
      where id = v_acc;
  end loop;
end $$;

alter table public.monument_accounts
  drop constraint if exists monument_accounts_promo_diamonds_check;
alter table public.monument_accounts
  add constraint monument_accounts_promo_diamonds_check
  check (promo_diamonds >= 0 and promo_diamonds <= balance_diamonds);

alter table public.monument_transactions
  drop constraint if exists monument_transactions_promo_amount_check;
alter table public.monument_transactions
  add constraint monument_transactions_promo_amount_check
  check (promo_amount >= 0 and promo_amount <= amount);
