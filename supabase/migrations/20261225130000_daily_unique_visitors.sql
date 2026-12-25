-- Count analytics visitors as people on each UTC day.
-- A signed-in account counts once. A guest browser counts once unless that
-- same browser also signed in during the same period.

create or replace function public.admin_analytics()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  result jsonb;
  day0 date := (now() at time zone 'utc')::date;
  day_start date;
begin
  if not is_head() then
    raise exception 'Only the head admin can view analytics.';
  end if;

  perform record_analytics_snapshot();

  day_start := least(
    day0,
    coalesce((select min((created_at at time zone 'utc')::date) from profiles), day0),
    coalesce((select min((created_at at time zone 'utc')::date) from shops), day0),
    coalesce((select min((visited_at at time zone 'utc')::date) from site_visits), day0),
    coalesce((select min((bucket at time zone 'utc')::date) from site_analytics_snapshots), day0)
  );

  select jsonb_build_object(
    'generated_at', now(),
    'accounts', jsonb_build_object(
      'total', (select count(*) from profiles),
      'verified', (select count(*) from profiles where verified_at is not null),
      'linked', (select count(*) from profiles where discord_id is not null and mc_uuid is not null),
      'timed_out', (select count(*) from profiles where still_timed_out(timed_out, timed_out_until)),
      'new_today', (select count(*) from profiles where created_at >= date_trunc('day', now())),
      'new_7d', (select count(*) from profiles where created_at >= now() - interval '7 days'),
      'seen_1d', (
        select count(distinct user_id)
        from site_visits
        where user_id is not null
          and (visited_at at time zone 'utc')::date = day0
      )
    ),
    'visits', jsonb_build_object(
      'today', (select count(*) from site_visits where visited_at >= date_trunc('day', now())),
      'today_unique', (
        select count(*) from (
          select distinct user_id::text as person
          from site_visits
          where user_id is not null
            and (visited_at at time zone 'utc')::date = day0
          union
          select distinct v.visitor_id
          from site_visits v
          where v.user_id is null
            and (v.visited_at at time zone 'utc')::date = day0
            and not exists (
              select 1
              from site_visits s
              where s.visitor_id = v.visitor_id
                and s.user_id is not null
                and (s.visited_at at time zone 'utc')::date = day0
            )
        ) people
      ),
      'today_signed_in', (select count(*) from site_visits where visited_at >= date_trunc('day', now()) and user_id is not null),
      'today_guest', (select count(*) from site_visits where visited_at >= date_trunc('day', now()) and user_id is null),
      'd7', (select count(*) from site_visits where visited_at >= now() - interval '7 days'),
      'd7_unique', (
        select count(*) from (
          select distinct user_id::text as person
          from site_visits
          where user_id is not null
            and visited_at >= now() - interval '7 days'
          union
          select distinct v.visitor_id
          from site_visits v
          where v.user_id is null
            and v.visited_at >= now() - interval '7 days'
            and not exists (
              select 1
              from site_visits s
              where s.visitor_id = v.visitor_id
                and s.user_id is not null
                and s.visited_at >= now() - interval '7 days'
            )
        ) people
      ),
      'd30', (select count(*) from site_visits where visited_at >= now() - interval '30 days'),
      'd30_unique', (
        select count(*) from (
          select distinct user_id::text as person
          from site_visits
          where user_id is not null
            and visited_at >= now() - interval '30 days'
          union
          select distinct v.visitor_id
          from site_visits v
          where v.user_id is null
            and v.visited_at >= now() - interval '30 days'
            and not exists (
              select 1
              from site_visits s
              where s.visitor_id = v.visitor_id
                and s.user_id is not null
                and s.visited_at >= now() - interval '30 days'
            )
        ) people
      ),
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
          d.day,
          d.visits,
          (
            select count(*) from (
              select distinct s.user_id::text as person
              from site_visits s
              where s.user_id is not null
                and (s.visited_at at time zone 'utc')::date = d.day
              union
              select distinct s.visitor_id
              from site_visits s
              where s.user_id is null
                and (s.visited_at at time zone 'utc')::date = d.day
                and not exists (
                  select 1
                  from site_visits a
                  where a.visitor_id = s.visitor_id
                    and a.user_id is not null
                    and (a.visited_at at time zone 'utc')::date = d.day
                )
            ) people
          ) as visitors
        from (
          select
            (visited_at at time zone 'utc')::date as day,
            count(*) as visits
          from site_visits
          where visited_at >= (date_trunc('day', now() at time zone 'utc') - interval '13 days')
          group by 1
        ) d
      ) x
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(row_to_json(x)::jsonb order by x.visits desc)
      from (
        select
          p.path,
          p.visits,
          (
            select count(*) from (
              select distinct s.user_id::text as person
              from site_visits s
              where s.path = p.path
                and s.user_id is not null
                and s.visited_at >= now() - interval '7 days'
              union
              select distinct s.visitor_id
              from site_visits s
              where s.path = p.path
                and s.user_id is null
                and s.visited_at >= now() - interval '7 days'
                and not exists (
                  select 1
                  from site_visits a
                  where a.visitor_id = s.visitor_id
                    and a.user_id is not null
                    and a.visited_at >= now() - interval '7 days'
                )
            ) people
          ) as visitors
        from (
          select path, count(*) as visits
          from site_visits
          where visited_at >= now() - interval '7 days'
          group by path
          order by count(*) desc
          limit 15
        ) p
      ) x
    ), '[]'::jsonb),
    'graphs', jsonb_build_object(
      'hours', coalesce((
        select jsonb_agg(row_to_json(x)::jsonb order by x.hour)
        from (
          select
            h.hour,
            to_char(h.hour, 'HH24:00') as label,
            count(v.id) as visits,
            (
              select count(*) from (
                select distinct s.user_id::text as person
                from site_visits s
                where s.user_id is not null
                  and s.visited_at >= h.hour
                  and s.visited_at < h.hour + interval '1 hour'
                union
                select distinct s.visitor_id
                from site_visits s
                where s.user_id is null
                  and s.visited_at >= h.hour
                  and s.visited_at < h.hour + interval '1 hour'
                  and not exists (
                    select 1
                    from site_visits a
                    where a.visitor_id = s.visitor_id
                      and a.user_id is not null
                      and a.visited_at >= h.hour
                      and a.visited_at < h.hour + interval '1 hour'
                  )
              ) people
            ) as people,
            count(distinct v.user_id) filter (where v.user_id is not null) as signed_in,
            (
              select count(distinct s.visitor_id)
              from site_visits s
              where s.user_id is null
                and s.visited_at >= h.hour
                and s.visited_at < h.hour + interval '1 hour'
                and not exists (
                  select 1
                  from site_visits a
                  where a.visitor_id = s.visitor_id
                    and a.user_id is not null
                    and a.visited_at >= h.hour
                    and a.visited_at < h.hour + interval '1 hour'
                )
            ) as guests,
            count(v.id) filter (where v.user_id is not null) as signed_in_visits,
            count(v.id) filter (where v.user_id is null) as guest_visits
          from generate_series(date_trunc('hour', now()) - interval '23 hours', date_trunc('hour', now()), interval '1 hour') as h(hour)
          left join site_visits v
            on v.visited_at >= h.hour
           and v.visited_at < h.hour + interval '1 hour'
          group by h.hour
        ) x
      ), '[]'::jsonb),
      'days', coalesce((
        select jsonb_agg(row_to_json(x)::jsonb order by x.day)
        from (
          select
            d.day,
            d.day::date::text as label,
            (select count(*) from site_visits v where (v.visited_at at time zone 'utc')::date = d.day) as visits,
            (
              select count(*) from (
                select distinct v.user_id::text as person
                from site_visits v
                where v.user_id is not null
                  and (v.visited_at at time zone 'utc')::date = d.day
                union
                select distinct v.visitor_id
                from site_visits v
                where v.user_id is null
                  and (v.visited_at at time zone 'utc')::date = d.day
                  and not exists (
                    select 1
                    from site_visits s
                    where s.visitor_id = v.visitor_id
                      and s.user_id is not null
                      and (s.visited_at at time zone 'utc')::date = d.day
                  )
              ) people
            ) as visitors,
            (select count(*) from site_visits v where (v.visited_at at time zone 'utc')::date = d.day and v.user_id is not null) as signed_in_visits,
            (select count(*) from site_visits v where (v.visited_at at time zone 'utc')::date = d.day and v.user_id is null) as guest_visits,
            (select count(distinct v.user_id) from site_visits v where (v.visited_at at time zone 'utc')::date = d.day and v.user_id is not null) as accounts_seen,
            (
              select count(distinct v.visitor_id)
              from site_visits v
              where (v.visited_at at time zone 'utc')::date = d.day
                and v.user_id is null
                and not exists (
                  select 1
                  from site_visits s
                  where s.visitor_id = v.visitor_id
                    and s.user_id is not null
                    and (s.visited_at at time zone 'utc')::date = d.day
                )
            ) as guests,
            (select count(*) from profiles p where (p.created_at at time zone 'utc')::date = d.day) as new_accounts,
            (select count(*) from profiles p where (p.created_at at time zone 'utc')::date <= d.day) as accounts,
            (select count(*) from profiles p where p.verified_at is not null and (p.verified_at at time zone 'utc')::date <= d.day) as verified,
            (select count(*) from profiles p
              where p.discord_id is not null and p.mc_uuid is not null
                and (greatest(p.discord_linked_at, p.mc_linked_at) at time zone 'utc')::date <= d.day) as linked,
            (select count(*) from shops s where not s.archived and (s.created_at at time zone 'utc')::date <= d.day) as shops
          from generate_series(day_start, day0, interval '1 day') as d(day)
        ) x
      ), '[]'::jsonb),
      'snapshots', coalesce((
        select jsonb_agg(row_to_json(x)::jsonb order by x.day)
        from (
          select distinct on ((s.bucket at time zone 'utc')::date)
            (s.bucket at time zone 'utc')::date as day,
            ((s.bucket at time zone 'utc')::date)::text as label,
            s.mod_online,
            s.timed_out,
            s.listings
          from site_analytics_snapshots s
          order by (s.bucket at time zone 'utc')::date, s.bucket desc
        ) x
      ), '[]'::jsonb)
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_analytics() from public, anon;
grant execute on function public.admin_analytics() to authenticated, service_role;
