begin;
-- Advisor hardening: wrap auth.* in policies (initplan), merge overlapping tip_votes DELETE policies,
-- pin search_path on helper functions, and stop anonymous RPC calls to trigger functions.

alter policy "delete comment" on public.comments
  using ((is_admin() OR ((author_id = (select auth.uid())) AND (NOT is_timed_out()))));

alter policy "insert comment" on public.comments
  with check (((author_id = (select auth.uid())) AND (NOT is_timed_out()) AND is_verified() AND (NOT is_shared_account())));

alter policy "update comment" on public.comments
  using ((is_admin() OR is_mod() OR ((author_id = (select auth.uid())) AND (NOT is_timed_out()) AND (NOT is_shared_account()))));

alter policy "courier_apps_own" on public.courier_applications
  using (((applicant_id = (select auth.uid())) OR ( SELECT is_head() AS is_head)));

alter policy "own read deletion requests" on public.deletion_requests
  using (((user_id = (select auth.uid())) OR ( SELECT is_head() AS is_head)));

alter policy "deliveries_read" on public.deliveries
  using ((( SELECT is_head() AS is_head) OR (sender_id = (select auth.uid())) OR (receiver_id = (select auth.uid())) OR (seller_id = (select auth.uid())) OR (courier_id = (select auth.uid())) OR ((status = 'OPEN_FOR_CLAIM'::text) AND ( SELECT is_courier() AS is_courier))));

alter policy "delivery_items_read" on public.delivery_items
  using ((EXISTS ( SELECT 1
   FROM deliveries d
  WHERE ((d.id = delivery_items.delivery_id) AND (( SELECT is_head() AS is_head) OR (d.sender_id = (select auth.uid())) OR (d.receiver_id = (select auth.uid())) OR (d.seller_id = (select auth.uid())) OR (d.courier_id = (select auth.uid())) OR ((d.status = 'OPEN_FOR_CLAIM'::text) AND ( SELECT is_courier() AS is_courier)))))));

alter policy "add favorite" on public.favorites
  with check (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "read own favorites" on public.favorites
  using ((user_id = (select auth.uid())));

alter policy "remove favorite" on public.favorites
  using ((user_id = (select auth.uid())));

alter policy "add follow" on public.follows
  with check (((follower_id = (select auth.uid())) AND (follower_id <> following_id) AND (NOT is_timed_out())));

alter policy "remove follow" on public.follows
  using ((follower_id = (select auth.uid())));

alter policy "monument_accounts_own" on public.monument_accounts
  using (((owner_profile_id = (select auth.uid())) OR ( SELECT is_head() AS is_head) OR (is_system AND ( SELECT can_use_deliveries() AS can_use_deliveries))));

alter policy "monument_tx_related" on public.monument_transactions
  using ((( SELECT is_head() AS is_head) OR (EXISTS ( SELECT 1
   FROM monument_accounts a
  WHERE ((a.id = ANY (ARRAY[monument_transactions.from_account_id, monument_transactions.to_account_id])) AND (a.owner_profile_id = (select auth.uid())))))));

alter policy "delete own notifications" on public.notifications
  using ((user_id = (select auth.uid())));

alter policy "read own notifications" on public.notifications
  using ((user_id = (select auth.uid())));

alter policy "update own notifications" on public.notifications
  using (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "add place follow" on public.place_follows
  with check (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "read own place follows" on public.place_follows
  using ((user_id = (select auth.uid())));

alter policy "remove place follow" on public.place_follows
  using ((user_id = (select auth.uid())));

alter policy "update own profile" on public.profiles
  using (((id = (select auth.uid())) AND (NOT is_timed_out())))
  with check ((id = (select auth.uid())));

alter policy "insert report" on public.reports
  with check (((reporter_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "delete review" on public.reviews
  using ((is_admin() OR ((author_id = (select auth.uid())) AND (NOT is_timed_out()))));

alter policy "insert review" on public.reviews
  with check (((author_id = (select auth.uid())) AND (NOT is_timed_out()) AND is_verified() AND (NOT owns_shop(shop_id)) AND (NOT is_shared_account())));

alter policy "update review" on public.reviews
  using ((is_admin() OR is_mod() OR ((author_id = (select auth.uid())) AND (NOT is_timed_out()) AND (NOT is_shared_account())) OR (owns_shop(shop_id) AND (NOT is_timed_out()))));

alter policy "read shop members" on public.shop_members
  using (((user_id = (select auth.uid())) OR is_staff() OR owns_shop(shop_id) OR (EXISTS ( SELECT 1
   FROM shops s
  WHERE ((s.id = shop_members.shop_id) AND (NOT still_timed_out(s.timed_out, s.timed_out_until)) AND (NOT s.archived) AND s.is_open AND account_ok(s.owner_id))))));

alter policy "delete shop" on public.shops
  using ((((owner_id = (select auth.uid())) AND (NOT is_timed_out())) OR is_admin()));

alter policy "insert own shop" on public.shops
  with check (((owner_id = (select auth.uid())) AND (NOT is_timed_out()) AND is_verified()));

alter policy "telemetry_staff_or_self" on public.telemetry_logs
  using (((courier_id = (select auth.uid())) OR ( SELECT is_head() AS is_head) OR ( SELECT is_admin() AS is_admin) OR (EXISTS ( SELECT 1
   FROM deliveries d
  WHERE ((d.id = telemetry_logs.delivery_id) AND ((d.sender_id = (select auth.uid())) OR (d.receiver_id = (select auth.uid())) OR (d.seller_id = (select auth.uid()))) AND (telemetry_logs.event_type = 'PING'::text))))));

alter policy "add tip vote" on public.tip_votes
  with check (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "update tip vote" on public.tip_votes
  using (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "add watch" on public.watches
  with check (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

alter policy "read own watches" on public.watches
  using ((user_id = (select auth.uid())));

alter policy "remove watch" on public.watches
  using ((user_id = (select auth.uid())));

alter policy "update watch" on public.watches
  using (((user_id = (select auth.uid())) AND (NOT is_timed_out())));

drop policy if exists "staff clear tip votes" on public.tip_votes;
alter policy "remove tip vote" on public.tip_votes
  using (user_id = (select auth.uid()) or is_admin() or is_mod());

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'assert_civmc_scan_server','unit_mult','still_timed_out',
      'scan_ingest_log_require_civmc_server','normalize_scan_server_host','is_allowed_civmc_scan_server')
  loop
    execute format('alter function %s set search_path = public, pg_temp', r.sig);
  end loop;

  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'guard_profile','guard_review_reply','guard_shop_owner_transfer','guard_timeout')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;
end $$;
commit;
