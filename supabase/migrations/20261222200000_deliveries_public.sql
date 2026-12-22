-- Store delivery, wallet, and courier jobs are open to signed-in players.
-- Post-office pickup stays beta until those offices exist.
create or replace function public.can_use_deliveries()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null;
$$;
