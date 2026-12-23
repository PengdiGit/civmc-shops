-- One locked transfer so two checkouts cannot spend the same diamonds.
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
  v_id uuid;
  v_first uuid;
  v_second uuid;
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
  select balance_diamonds into v_from from monument_accounts where id = p_from;
  select balance_diamonds into v_to from monument_accounts where id = p_to;
  if v_from is null or v_to is null then
    raise exception 'Wallet account not found.';
  end if;
  if v_from < p_amount then
    raise exception 'Not enough in your CivShops wallet (have %, need %). Deposit diamonds from the Wallet page.', v_from, p_amount;
  end if;
  update monument_accounts set balance_diamonds = round(v_from - p_amount, 4) where id = p_from;
  update monument_accounts set balance_diamonds = round(v_to + p_amount, 4) where id = p_to;
  insert into monument_transactions (from_account_id, to_account_id, amount, memo, delivery_id, kind)
  values (p_from, p_to, p_amount, p_memo, p_delivery_id, p_kind)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.wallet_credit_external(
  p_from_ref text,
  p_to uuid,
  p_amount numeric,
  p_memo text,
  p_kind text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from uuid;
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
  return public.wallet_transfer(v_from, p_to, p_amount, p_memo, null, p_kind);
end;
$$;

revoke all on function public.wallet_transfer(uuid, uuid, numeric, text, uuid, text) from public, anon, authenticated;
revoke all on function public.wallet_credit_external(text, uuid, numeric, text, text) from public, anon, authenticated;
grant execute on function public.wallet_transfer(uuid, uuid, numeric, text, uuid, text) to service_role;
grant execute on function public.wallet_credit_external(text, uuid, numeric, text, text) to service_role;
