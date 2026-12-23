-- Trigger helpers stay off the public API. promo_status remains callable when signed in.
alter function public.promo_open() set search_path = public;

revoke all on function public.promo_award_profile() from public, anon, authenticated;
revoke all on function public.promo_award_shop() from public, anon, authenticated;
revoke all on function public.promo_award_scan() from public, anon, authenticated;
revoke all on function public.promo_award_deposit() from public, anon, authenticated;
revoke all on function public.promo_award_order() from public, anon, authenticated;
revoke all on function public.promo_open() from public, anon, authenticated;
revoke all on function public.promo_eligible(uuid) from public, anon, authenticated;
