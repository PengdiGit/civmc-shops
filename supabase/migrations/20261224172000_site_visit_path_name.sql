-- The visit recorder used a variable named path, which collided with the table column.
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

revoke all on function public.record_site_visit(text, text, boolean) from public;
grant execute on function public.record_site_visit(text, text, boolean) to anon, authenticated, service_role;
