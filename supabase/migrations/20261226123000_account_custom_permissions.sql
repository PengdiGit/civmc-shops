begin;

create table if not exists public.account_permissions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  permissions text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  constraint account_permissions_known check (
    permissions <@ array[
    'mod_reports',
    'mod_users',
    'mod_shops',
    'mod_listings',
    'mod_comments',
    'mod_tips',
    'mod_delete_comments',
    'admin_accounts',
    'admin_edit_accounts',
    'admin_delete_accounts',
    'admin_delete_shops',
    'admin_transfer_shops',
    'admin_create',
    'admin_create_shared',
    'admin_alias',
    'admin_review',
    'admin_deletions',
    'admin_deliveries',
    'admin_sales',
    'admin_analytics',
    'admin_compare',
    'admin_money',
    'admin_api',
    'admin_unknowns',
    'ads',
    'logs',
    'wallet',
    'delivery_override',
    'delivery_seed',
    'mod_downloads',
    'impersonate'
    ]::text[]
  )
);

create index if not exists account_permissions_updated_by_idx on public.account_permissions(updated_by);

alter table public.account_permissions enable row level security;
revoke all on public.account_permissions from public, anon, authenticated;
grant select on public.account_permissions to authenticated;
grant all on public.account_permissions to service_role;

create policy account_permissions_read on public.account_permissions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_head()));

create or replace function public.has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select exists (
      select 1 from public.account_permissions ap
      where ap.user_id = p.id and p_permission = any(ap.permissions)
    )
    from public.profiles p
    where p.id = auth.uid()
      and not public.still_timed_out(p.timed_out, p.timed_out_until)
  ), false);
$$;

create or replace function public.set_account_permissions(p_user uuid, p_permissions text[])
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.profiles%rowtype;
  clean text[];
begin
  if auth.uid() is null or not coalesce(public.is_head(), false) then
    raise exception 'Only the head admin can set permissions.' using errcode = '42501';
  end if;
  if p_permissions is null or array_position(p_permissions, null) is not null then
    raise exception 'Invalid permissions.' using errcode = '22023';
  end if;
  select * into target from public.profiles where id = p_user for update;
  if not found then
    raise exception 'No such account.' using errcode = '22023';
  end if;
  if target.is_head then
    raise exception 'The head admin already has every permission.' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct x order by x), '{}'::text[]) into clean
  from unnest(p_permissions) x;

  if cardinality(clean) = 0 then
    delete from public.account_permissions where user_id = p_user;
  else
    insert into public.account_permissions(user_id, permissions, updated_at, updated_by)
    values (p_user, clean, now(), auth.uid())
    on conflict (user_id) do update
      set permissions = excluded.permissions, updated_at = excluded.updated_at, updated_by = excluded.updated_by;
  end if;

  if not ('admin_api' = any(clean)) then
    update public.api_keys set revoked_at = now()
    where created_by = p_user and revoked_at is null;
  end if;
  return clean;
end;
$$;

revoke all on function public.has_permission(text) from public, anon, authenticated;
grant execute on function public.has_permission(text) to anon, authenticated, service_role;
revoke all on function public.set_account_permissions(uuid, text[]) from public, anon, authenticated;
grant execute on function public.set_account_permissions(uuid, text[]) to authenticated;

create policy "custom read reports" on public.reports for SELECT to authenticated using (((select public.has_permission('mod_reports'))));
create policy "custom update reports" on public.reports for UPDATE to authenticated using (((select public.has_permission('mod_reports')))) with check (((select public.has_permission('mod_reports'))));
create policy "custom read shops" on public.shops for SELECT to authenticated using (((select public.has_permission('mod_reports')) or (select public.has_permission('mod_shops')) or (select public.has_permission('mod_listings')) or (select public.has_permission('mod_comments')) or (select public.has_permission('mod_tips')) or (select public.has_permission('mod_delete_comments')) or (select public.has_permission('admin_accounts')) or (select public.has_permission('admin_delete_shops')) or (select public.has_permission('admin_transfer_shops')) or (select public.has_permission('admin_alias')) or (select public.has_permission('admin_sales'))));
create policy "custom read listings" on public.listings for SELECT to authenticated using (((select public.has_permission('mod_reports')) or (select public.has_permission('mod_shops')) or (select public.has_permission('mod_listings')) or (select public.has_permission('mod_tips')) or (select public.has_permission('admin_accounts')) or (select public.has_permission('admin_delete_shops')) or (select public.has_permission('admin_transfer_shops'))));
create policy "custom read comments" on public.comments for SELECT to authenticated using (((select public.has_permission('mod_reports')) or (select public.has_permission('mod_comments')) or (select public.has_permission('mod_delete_comments'))));
create policy "custom read reviews" on public.reviews for SELECT to authenticated using (((select public.has_permission('mod_reports')) or (select public.has_permission('mod_comments')) or (select public.has_permission('mod_delete_comments'))));
create policy "custom update shops" on public.shops for UPDATE to authenticated using (((select public.has_permission('mod_shops')) or (select public.has_permission('admin_transfer_shops')) or (select public.has_permission('admin_alias')))) with check (((select public.has_permission('mod_shops')) or (select public.has_permission('admin_transfer_shops')) or (select public.has_permission('admin_alias'))));
create policy "custom update listings" on public.listings for UPDATE to authenticated using (((select public.has_permission('mod_listings')))) with check (((select public.has_permission('mod_listings'))));
create policy "custom update comments" on public.comments for UPDATE to authenticated using (((select public.has_permission('mod_comments')))) with check (((select public.has_permission('mod_comments'))));
create policy "custom update reviews" on public.reviews for UPDATE to authenticated using (((select public.has_permission('mod_comments')))) with check (((select public.has_permission('mod_comments'))));
create policy "custom delete shops" on public.shops for DELETE to authenticated using (((select public.has_permission('admin_delete_shops'))));
create policy "custom delete listings" on public.listings for DELETE to authenticated using (((select public.has_permission('admin_delete_shops'))));
create policy "custom delete comments" on public.comments for DELETE to authenticated using (((select public.has_permission('mod_delete_comments'))));
create policy "custom delete reviews" on public.reviews for DELETE to authenticated using (((select public.has_permission('mod_delete_comments'))));
create policy "custom delete tip votes" on public.tip_votes for DELETE to authenticated using (((select public.has_permission('mod_tips'))));
create policy "custom insert admin sales" on public.admin_sales for INSERT to authenticated with check (((select public.has_permission('admin_sales'))));
create policy "custom insert directory ads" on public.directory_ads for INSERT to authenticated with check (((select public.has_permission('ads'))));
create policy "custom update admin sales" on public.admin_sales for UPDATE to authenticated using (((select public.has_permission('admin_sales')))) with check (((select public.has_permission('admin_sales'))));
create policy "custom update directory ads" on public.directory_ads for UPDATE to authenticated using (((select public.has_permission('ads')))) with check (((select public.has_permission('ads'))));
create policy "custom delete admin sales" on public.admin_sales for DELETE to authenticated using (((select public.has_permission('admin_sales'))));
create policy "custom delete directory ads" on public.directory_ads for DELETE to authenticated using (((select public.has_permission('ads'))));
create policy "custom read directory ads" on public.directory_ads for SELECT to authenticated using (((select public.has_permission('ads'))));
create policy "custom directory ad upload" on storage.objects for INSERT to authenticated with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = 'directory-ads' and (storage.foldername(name))[2] = (select auth.uid())::text and ((select public.has_permission('ads'))));
create policy "custom sale notifications" on public.notifications for INSERT to authenticated with check (type = 'sale_invite' and ((select public.has_permission('admin_sales'))));
create policy "custom read scan players" on public.scan_players for SELECT to authenticated using (((select public.has_permission('admin_analytics'))));

create or replace function public.guard_timeout()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  owner uuid;
  allowed text[] := array[]::text[];
begin
  if auth.uid() is null or is_admin() then return new; end if;

  if tg_table_name = 'shops' then
    owner := old.owner_id;
  elsif tg_table_name = 'listings' then
    select owner_id into owner from shops where id = old.shop_id;
  elsif tg_table_name in ('comments', 'reviews') then
    select owner_id into owner from shops where id = old.shop_id;
  else
    return new;
  end if;

  if tg_table_name = 'shops' then
    if is_mod() and owner is distinct from auth.uid() and not owns_shop(old.id) then
      if (to_jsonb(new) - 'timed_out' - 'timed_out_until') is distinct from (to_jsonb(old) - 'timed_out' - 'timed_out_until') then
        raise exception 'Mods can only change timeout';
      end if;
      return new;
    end if;
  elsif is_mod() and owner is distinct from auth.uid() and not owns_shop(old.shop_id) then
    if (to_jsonb(new) - 'timed_out' - 'timed_out_until') is distinct from (to_jsonb(old) - 'timed_out' - 'timed_out_until') then
      raise exception 'Mods can only change timeout';
    end if;
    return new;
  end if;

  if tg_table_name = 'shops' then
    if public.has_permission('mod_shops') and owner is distinct from auth.uid() and not owns_shop(old.id) then
      allowed := allowed || array['timed_out','timed_out_until'];
    end if;
    if public.has_permission('admin_transfer_shops') then
      allowed := allowed || array['owner_id'];
    end if;
    if public.has_permission('admin_alias') then
      allowed := allowed || array['city','nation'];
    end if;
  elsif tg_table_name = 'listings' then
    if public.has_permission('mod_listings') and owner is distinct from auth.uid() and not owns_shop(old.shop_id) then
      allowed := allowed || array['timed_out','timed_out_until'];
    end if;
  elsif tg_table_name in ('comments','reviews') then
    if public.has_permission('mod_comments') and owner is distinct from auth.uid() and not owns_shop(old.shop_id) then
      allowed := allowed || array['timed_out','timed_out_until'];
    end if;
  end if;

  if tg_table_name in ('comments', 'reviews') and cardinality(allowed) > 0 then
    if old.author_id = auth.uid()
       and (to_jsonb(new) - 'timed_out' - 'timed_out_until') is distinct from (to_jsonb(old) - 'timed_out' - 'timed_out_until') then
      allowed := array[]::text[];
    end if;
  end if;

  if cardinality(allowed) > 0 then
    declare
      own boolean;
    begin
      if tg_table_name = 'shops' then own := owns_shop(old.id);
      else own := owns_shop(old.shop_id);
      end if;
      if not coalesce(own, false) then
        if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
          raise exception 'You do not have permission to change these fields.' using errcode = '42501';
        end if;
        return new;
      end if;
      if tg_table_name = 'shops' and 'timed_out' <> all(allowed) then
        new.timed_out := old.timed_out;
        new.timed_out_until := old.timed_out_until;
      end if;
    end;
  end if;

  new.timed_out := old.timed_out;
  new.timed_out_until := old.timed_out_until;
  return new;
end $function$;

create or replace function public.guard_shop_owner_transfer()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if new.owner_id is not distinct from old.owner_id then return new; end if;
  if not is_head() and not public.has_permission('admin_transfer_shops') then
    raise exception 'Only the head admin can transfer shops';
  end if;
  return new;
end $function$;

do $$
declare
  r record;
  def text;
  changed text;
begin
  for r in
    select p.oid, p.proname
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('admin_analytics','admin_economy_export','admin_economy_places')
  loop
    def := pg_get_functiondef(r.oid);
    if r.proname = 'admin_analytics' then
      changed := replace(def, 'if not is_head() then', 'if not is_head() and not public.has_permission(''admin_analytics'') then');
    else
      changed := replace(def, 'if auth.uid() is null or not coalesce(public.is_head(), false) then',
        'if auth.uid() is null or not (coalesce(public.is_head(), false) or public.has_permission(''admin_compare'')) then');
    end if;
    if changed = def then
      raise exception 'Could not update authorization in %', r.proname;
    end if;
    execute changed;
  end loop;
end $$;

commit;
