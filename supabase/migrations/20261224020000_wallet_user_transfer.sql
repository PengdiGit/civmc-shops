-- Player-to-player wallet transfers can spend diamonds only. Promo credit stays put.
create or replace function public.wallet_user_transfer(
  p_from uuid,
  p_to uuid,
  p_amount numeric,
  p_memo text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance numeric;
  v_promo numeric;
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
  select balance_diamonds, promo_diamonds into v_balance, v_promo
  from monument_accounts where id = p_from;
  if v_balance is null then
    raise exception 'Wallet account not found.';
  end if;
  if round(v_balance - coalesce(v_promo, 0), 4) < p_amount then
    raise exception 'You can transfer up to % diamonds. Credit cannot be transferred.',
      round(greatest(v_balance - coalesce(v_promo, 0), 0), 2);
  end if;
  return public.wallet_transfer(p_from, p_to, p_amount, p_memo, null, 'transfer');
end;
$$;

revoke all on function public.wallet_user_transfer(uuid, uuid, numeric, text) from public, anon, authenticated;
grant execute on function public.wallet_user_transfer(uuid, uuid, numeric, text) to service_role;
