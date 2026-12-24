-- Site visit and presence tracking, readable only by the head admin.

create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  visited_at timestamptz not null default now(),
  visitor_id text not null,
  user_id uuid references public.profiles (id) on delete set null,
  path text not null
);

create table if not exists public.site_presence (
  visitor_id text primary key,
  user_id uuid references public.profiles (id) on delete set null,
  path text not null,
  last_seen_at timestamptz not null default now()
);

create index if not exists site_visits_visited_at_idx on public.site_visits (visited_at desc);
create index if not exists site_visits_visitor_visited_idx on public.site_visits (visitor_id, visited_at desc);
create index if not exists site_visits_path_visited_idx on public.site_visits (path, visited_at desc);
create index if not exists site_presence_last_seen_idx on public.site_presence (last_seen_at desc);

alter table public.site_visits enable row level security;
alter table public.site_presence enable row level security;

revoke all on table public.site_visits from public, anon, authenticated;
revoke all on table public.site_presence from public, anon, authenticated;
grant select, insert, update, delete on table public.site_visits to service_role;
grant select, insert, update, delete on table public.site_presence to service_role;

create or replace function public.record_site_visit(p_visitor_id text, p_path text, p_visit boolean default true)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  vid text := lower(trim(coalesce(p_visitor_id, '')));
  page_path text := left(trim(coalesce(p_path, '')), 180);
  uid uuid := auth.uid();
  recent integer;
begin
  if vid !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return;
  end if;
  if page_path = '' or page_path !~ '^/[A-Za-z0-9._~/-]*$' then
    page_path := '/';
  end if;

  insert into site_presence (visitor_id, user_id, path, last_seen_at)
  values (vid, uid, page_path, now())
  on conflict (visitor_id) do update
    set user_id = excluded.user_id,
        path = excluded.path,
        last_seen_at = now();

  if coalesce(p_visit, false) then
    if exists (
      select 1
      from site_visits v
      where v.visitor_id = vid
        and v.path = page_path
        and v.visited_at > now() - interval '3 seconds'
    ) then
      return;
    end if;
    select count(*) into recent
    from site_visits v
    where v.visitor_id = vid
      and v.visited_at > now() - interval '1 hour';
    if recent >= 180 then
      return;
    end if;
    insert into site_visits (visitor_id, user_id, path)
    values (vid, uid, page_path);
  end if;

  if random() < 0.02 then
    delete from site_presence where last_seen_at < now() - interval '1 day';
    delete from site_visits where visited_at < now() - interval '90 days';
  end if;
end;
$$;

create or replace function public.admin_analytics()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  result jsonb;
begin
  if not is_head() then
    raise exception 'Only the head admin can view analytics.';
  end if;

  select jsonb_build_object(
    'generated_at', now(),
    'accounts', jsonb_build_object(
      'total', (select count(*) from profiles),
      'verified', (select count(*) from profiles where verified_at is not null),
      'linked', (select count(*) from profiles where discord_id is not null and mc_uuid is not null),
      'timed_out', (select count(*) from profiles where still_timed_out(timed_out, timed_out_until)),
      'new_today', (select count(*) from profiles where created_at >= date_trunc('day', now())),
      'new_7d', (select count(*) from profiles where created_at >= now() - interval '7 days'),
      'seen_1d', (select count(*) from profiles where last_seen_at >= now() - interval '1 day')
    ),
    'visits', jsonb_build_object(
      'today', (select count(*) from site_visits where visited_at >= date_trunc('day', now())),
      'today_unique', (select count(distinct visitor_id) from site_visits where visited_at >= date_trunc('day', now())),
      'today_signed_in', (select count(*) from site_visits where visited_at >= date_trunc('day', now()) and user_id is not null),
      'today_guest', (select count(*) from site_visits where visited_at >= date_trunc('day', now()) and user_id is null),
      'd7', (select count(*) from site_visits where visited_at >= now() - interval '7 days'),
      'd7_unique', (select count(distinct visitor_id) from site_visits where visited_at >= now() - interval '7 days'),
      'd30', (select count(*) from site_visits where visited_at >= now() - interval '30 days'),
      'd30_unique', (select count(distinct visitor_id) from site_visits where visited_at >= now() - interval '30 days'),
      'first_at', (select min(visited_at) from site_visits)
    ),
    'active', jsonb_build_object(
      'people', (select count(*) from site_presence where last_seen_at >= now() - interval '5 minutes'),
      'signed_in', (select count(*) from site_presence where last_seen_at >= now() - interval '5 minutes' and user_id is not null),
      'guests', (select count(*) from site_presence where last_seen_at >= now() - interval '5 minutes' and user_id is null),
      'mod_online', (select count(*) from mod_clients where last_seen_at >= now() - interval '10 minutes')
    ),
    'site', jsonb_build_object(
      'shops', (select count(*) from shops where not archived),
      'listings', (select count(*) from listings where not timed_out)
    ),
    'here', coalesce((
      select jsonb_agg(row_to_json(x)::jsonb order by x.last_seen_at desc)
      from (
        select
          coalesce(p.username, 'Guest') as name,
          (sp.user_id is not null) as signed_in,
          sp.path,
          sp.last_seen_at
        from site_presence sp
        left join profiles p on p.id = sp.user_id
        where sp.last_seen_at >= now() - interval '5 minutes'
        order by sp.last_seen_at desc
        limit 50
      ) x
    ), '[]'::jsonb),
    'days', coalesce((
      select jsonb_agg(row_to_json(x)::jsonb order by x.day)
      from (
        select
          (visited_at at time zone 'utc')::date as day,
          count(*) as visits,
          count(distinct visitor_id) as visitors
        from site_visits
        where visited_at >= (date_trunc('day', now() at time zone 'utc') - interval '13 days')
        group by 1
      ) x
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(row_to_json(x)::jsonb order by x.visits desc)
      from (
        select path, count(*) as visits, count(distinct visitor_id) as visitors
        from site_visits
        where visited_at >= now() - interval '7 days'
        group by path
        order by count(*) desc
        limit 15
      ) x
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.record_site_visit(text, text, boolean) from public;
grant execute on function public.record_site_visit(text, text, boolean) to anon, authenticated, service_role;

revoke all on function public.admin_analytics() from public, anon;
grant execute on function public.admin_analytics() to authenticated, service_role;
