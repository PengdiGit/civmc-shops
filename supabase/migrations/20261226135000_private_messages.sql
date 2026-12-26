-- Private messages between players. Starts as a private preview.
begin;

insert into public.feature_releases(feature, released, tester_ids)
select 'messages', false, coalesce(array_agg(id), '{}')
from public.profiles
where id in ('c1b50103-210b-4ddf-88ad-51c1f0ba2377','0356cb03-b7c0-4b8d-8a55-ae415124c0f2');

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index chat_conversations_user_b on public.chat_conversations(user_b);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) <= 2000),
  buy_order_id uuid references public.buy_orders(id) on delete set null,
  shop_id bigint references public.shops(id) on delete set null,
  client_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deleted_at timestamptz,
  unique (sender_id, client_id)
);
create index chat_messages_conversation on public.chat_messages(conversation_id, id desc);
create index chat_messages_sender_created on public.chat_messages(sender_id, created_at desc);

create table public.chat_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_blocks enable row level security;
revoke all on public.chat_conversations, public.chat_messages, public.chat_blocks from public, anon, authenticated;
revoke all on sequence public.chat_messages_id_seq from public, anon, authenticated;
grant all on public.chat_conversations, public.chat_messages, public.chat_blocks to service_role;

create function public.chat_person(p_user uuid, p_contact boolean default false)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'mc_username', p.mc_username,
    'avatar_path', p.avatar_path
  ) || case when p_contact then jsonb_build_object(
    'discord_id', p.discord_id,
    'discord_username', p.discord_username
  ) else '{}'::jsonb end
  from public.profiles p where p.id = p_user;
$$;

create function public.chat_message_json(p_message public.chat_messages)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p_message.id,
    'sender_id', p_message.sender_id,
    'body', case when p_message.deleted_at is null then p_message.body else '' end,
    'created_at', p_message.created_at,
    'read_at', p_message.read_at,
    'deleted', p_message.deleted_at is not null,
    'buy_order', (
      select jsonb_build_object('id', b.id, 'title', b.title)
      from public.buy_orders b
      where b.id = p_message.buy_order_id and p_message.deleted_at is null
        and public.buy_order_can_read(b.id)
    ),
    'shop', (
      select jsonb_build_object('id', s.id, 'name', s.name)
      from public.shops s
      where s.id = p_message.shop_id and p_message.deleted_at is null
        and ((not public.still_timed_out(s.timed_out, s.timed_out_until) and not s.archived and s.is_open and public.account_ok(s.owner_id))
             or s.owner_id = auth.uid())
    )
  );
$$;

create function public.chat(p_action text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  me_profile public.profiles%rowtype;
  c public.chat_conversations%rowtype;
  m public.chat_messages%rowtype;
  other uuid;
  body_text text;
  bo uuid;
  sh bigint;
  cid uuid;
  q text;
  result jsonb;
  msgs jsonb;
  more boolean;
  blocked_me boolean;
  blocked_other boolean;
  can_contact boolean;
  last_id bigint;
  n_id bigint;
begin
  if uid is null or not public.feature_user_access('messages', uid) then
    raise exception 'Messages are not available for this account.' using errcode = '42501';
  end if;
  select * into me_profile from public.profiles where id = uid;
  if not found then raise exception 'Account not found.'; end if;

  if p_action = 'unread' then
    return jsonb_build_object('unread', (
      select count(*) from public.chat_messages x
      join public.chat_conversations y on y.id = x.conversation_id
      where uid in (y.user_a, y.user_b) and x.sender_id <> uid
        and x.read_at is null and x.deleted_at is null
    ));
  end if;

  if p_action = 'inbox' then
    select coalesce(jsonb_agg(z.item order by z.updated_at desc), '[]'::jsonb) into result
    from (
      select y.updated_at, jsonb_build_object(
        'id', y.id,
        'updated_at', y.updated_at,
        'person', public.chat_person(case when y.user_a = uid then y.user_b else y.user_a end),
        'last_message', (
          select jsonb_build_object(
            'sender_id', x.sender_id,
            'body', case when x.deleted_at is null then left(x.body, 140) else '' end,
            'deleted', x.deleted_at is not null,
            'created_at', x.created_at)
          from public.chat_messages x where x.conversation_id = y.id
          order by x.id desc limit 1
        ),
        'unread', (
          select count(*) from public.chat_messages x
          where x.conversation_id = y.id and x.sender_id <> uid
            and x.read_at is null and x.deleted_at is null
        )
      ) as item
      from public.chat_conversations y
      where uid in (y.user_a, y.user_b)
      order by y.updated_at desc
      limit 200
    ) z;
    return jsonb_build_object('conversations', result);
  end if;

  if p_action = 'search' then
    q := lower(btrim(coalesce(p_data->>'q', '')));
    select coalesce(jsonb_agg(public.chat_person(p.id) order by lower(p.username)), '[]'::jsonb) into result
    from (
      select pr.*
      from public.profiles pr
      where pr.id <> uid
        and public.feature_user_access('messages', pr.id)
        and not exists (
          select 1 from public.chat_blocks k
          where (k.blocker_id = uid and k.blocked_id = pr.id)
             or (k.blocker_id = pr.id and k.blocked_id = uid)
        )
        and (q = '' or strpos(lower(coalesce(pr.username, '')), q) > 0
             or strpos(lower(coalesce(pr.mc_username, '')), q) > 0)
      order by lower(pr.username)
      limit 20
    ) p;
    return jsonb_build_object('people', result);
  end if;

  if p_action = 'contact' then
    other := nullif(p_data->>'user_id', '')::uuid;
    return jsonb_build_object('allowed', coalesce(
      other is not null and other <> uid and public.feature_user_access('messages', other), false));
  end if;

  if p_action = 'contacts' then
    select coalesce(jsonb_agg(p.id), '[]'::jsonb) into result
    from public.profiles p
    where p.id <> uid
      and p.id::text in (select jsonb_array_elements_text(coalesce(p_data->'user_ids', '[]'::jsonb)))
      and public.feature_user_access('messages', p.id);
    return jsonb_build_object('user_ids', result);
  end if;

  if p_action = 'delete' then
    select * into m from public.chat_messages where id = (p_data->>'message_id')::bigint for update;
    if not found or m.sender_id <> uid then
      raise exception 'You can only delete your own messages.';
    end if;
    update public.chat_messages set body = '', deleted_at = coalesce(deleted_at, now()) where id = m.id;
    update public.notifications
      set payload = jsonb_set(payload, '{body}', to_jsonb('This message was deleted.'::text))
      where type = 'message' and payload->>'message_id' = m.id::text;
    if not exists (
      select 1 from public.chat_messages x
      join public.chat_conversations y on y.id = x.conversation_id
      where x.conversation_id = m.conversation_id and x.sender_id = uid
        and x.read_at is null and x.deleted_at is null
    ) then
      update public.notifications set read_at = now()
        where type = 'message' and read_at is null and user_id <> uid
          and payload->>'conversation_id' = m.conversation_id::text;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_action not in ('open','older','read','send','block','unblock') then
    raise exception 'Unknown messages action.';
  end if;

  if nullif(p_data->>'conversation_id', '') is not null then
    select * into c from public.chat_conversations where id = (p_data->>'conversation_id')::uuid;
    if not found or uid not in (c.user_a, c.user_b) then
      raise exception 'Conversation not found.';
    end if;
    other := case when c.user_a = uid then c.user_b else c.user_a end;
  else
    other := nullif(p_data->>'user_id', '')::uuid;
    if other is null or other = uid then
      raise exception 'Choose another player to message.';
    end if;
    select * into c from public.chat_conversations
      where user_a = least(uid, other) and user_b = greatest(uid, other);
  end if;

  if p_action in ('send','block','unblock') then
    perform pg_advisory_xact_lock(hashtext('chat:' || least(uid, other)::text || ':' || greatest(uid, other)::text));
    select * into c from public.chat_conversations
      where user_a = least(uid, other) and user_b = greatest(uid, other);
  end if;

  if p_action = 'block' then
    if not exists (select 1 from public.profiles where id = other) then raise exception 'Player not found.'; end if;
    if c.id is null and not public.feature_user_access('messages', other) then raise exception 'Player not found.'; end if;
    insert into public.chat_blocks(blocker_id, blocked_id) values (uid, other) on conflict do nothing;
    return jsonb_build_object('ok', true);
  elsif p_action = 'unblock' then
    delete from public.chat_blocks where blocker_id = uid and blocked_id = other;
    return jsonb_build_object('ok', true);
  end if;

  blocked_me := exists (select 1 from public.chat_blocks where blocker_id = other and blocked_id = uid);
  blocked_other := exists (select 1 from public.chat_blocks where blocker_id = uid and blocked_id = other);
  can_contact := public.feature_user_access('messages', other) and not blocked_me and not blocked_other;

  if p_action = 'send' then
    if public.still_timed_out(me_profile.timed_out, me_profile.timed_out_until) then
      raise exception 'Your account is timed out.';
    end if;
    if not public.is_verified() then
      raise exception 'Connect Discord and Minecraft to send messages.';
    end if;
    if not can_contact then
      raise exception 'You cannot send messages to this player.';
    end if;
    body_text := btrim(coalesce(p_data->>'body', ''), E' \t\r\n');
    if char_length(body_text) < 1 or char_length(body_text) > 2000 then
      raise exception 'Write a message between 1 and 2000 characters.';
    end if;

    -- Serialize sends by the same user for rate limiting and duplicate requests.
    perform pg_advisory_xact_lock(hashtext('chat_sender:' || uid::text));
    cid := nullif(p_data->>'client_id', '')::uuid;
    if cid is not null then
      select * into m from public.chat_messages where sender_id = uid and client_id = cid;
      if found then
        if c.id is null or m.conversation_id <> c.id then raise exception 'Duplicate message request.'; end if;
        return jsonb_build_object('conversation_id', c.id, 'message', public.chat_message_json(m));
      end if;
    end if;
    if (select count(*) from public.chat_messages where sender_id = uid and created_at > now() - interval '1 minute') >= 30 then
      raise exception 'You are sending messages too quickly. Wait a moment and try again.';
    end if;

    bo := nullif(p_data->>'buy_order_id', '')::uuid;
    sh := nullif(p_data->>'shop_id', '')::bigint;
    if bo is not null then
      if not public.feature_user_access('buy_orders', uid)
         or not public.feature_user_access('buy_orders', other)
         or not public.buy_order_can_read(bo)
         or not exists (
           select 1 from public.buy_orders b
           where b.id = bo and b.buyer_id in (uid, other) and b.status <> 'removed'
         ) then
        raise exception 'This buy order is not available for this conversation.';
      end if;
    end if;
    if sh is not null then
      if not exists (
        select 1 from public.shops s where s.id = sh and s.owner_id in (uid, other)
          and ((not public.still_timed_out(s.timed_out, s.timed_out_until) and not s.archived and s.is_open and public.account_ok(s.owner_id))
               or s.owner_id = uid)
      ) then
        raise exception 'This shop is not available for this conversation.';
      end if;
    end if;

    if c.id is null then
      insert into public.chat_conversations(user_a, user_b)
      values (least(uid, other), greatest(uid, other))
      returning * into c;
    end if;
    insert into public.chat_messages(conversation_id, sender_id, body, buy_order_id, shop_id, client_id)
    values (c.id, uid, body_text, bo, sh, cid)
    returning * into m;
    update public.chat_conversations set updated_at = now() where id = c.id;

    select id into n_id from public.notifications
      where user_id = other and type = 'message' and read_at is null
        and payload->>'conversation_id' = c.id::text
      order by id desc limit 1;
    if n_id is not null then
      update public.notifications
        set payload = jsonb_build_object(
              'title', 'New message from ' || coalesce(me_profile.username, 'a player'),
              'body', left(body_text, 140),
              'conversation_id', c.id,
              'message_id', m.id),
            created_at = now()
        where id = n_id;
    else
      insert into public.notifications(user_id, type, payload)
      values (other, 'message', jsonb_build_object(
        'title', 'New message from ' || coalesce(me_profile.username, 'a player'),
        'body', left(body_text, 140),
        'conversation_id', c.id,
        'message_id', m.id));
    end if;
    return jsonb_build_object('conversation_id', c.id, 'message', public.chat_message_json(m));
  end if;

  if p_action = 'read' then
    if c.id is not null then
      last_id := (p_data->>'last_id')::bigint;
      update public.chat_messages set read_at = now()
        where conversation_id = c.id and sender_id <> uid and read_at is null
          and id <= last_id;
      if not exists (
        select 1 from public.chat_messages
        where conversation_id = c.id and sender_id <> uid and read_at is null and deleted_at is null
      ) then
        update public.notifications set read_at = now()
          where user_id = uid and type = 'message' and read_at is null
            and payload->>'conversation_id' = c.id::text;
      end if;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'older' then
    if c.id is null then raise exception 'Conversation not found.'; end if;
    last_id := (p_data->>'before')::bigint;
  else
    last_id := null;
  end if;

  if p_action = 'open' and c.id is null then
    if not public.feature_user_access('messages', other) then
      raise exception 'This player is not available for messages.';
    end if;
  end if;

  select coalesce(jsonb_agg(public.chat_message_json(x) order by x.id), '[]'::jsonb) into msgs
  from public.chat_messages x
  where x.id in (
    select y.id from public.chat_messages y
    where y.conversation_id = c.id and (last_id is null or y.id < last_id)
    order by y.id desc limit 50
  );
  select exists (
    select 1 from public.chat_messages y
    where y.conversation_id = c.id
      and y.id < (select min((e->>'id')::bigint) from jsonb_array_elements(msgs) e)
  ) into more;

  if p_action = 'older' then
    return jsonb_build_object('messages', msgs, 'has_more', more);
  end if;

  return jsonb_build_object(
    'conversation_id', c.id,
    'person', public.chat_person(other, not blocked_me),
    'blocked_by_me', blocked_other,
    'can_send', can_contact,
    'messages', msgs,
    'has_more', more
  );
end;
$$;

revoke all on function public.chat_person(uuid, boolean) from public, anon, authenticated;
revoke all on function public.chat_message_json(public.chat_messages) from public, anon, authenticated;
revoke all on function public.chat(text, jsonb) from public, anon, authenticated;
grant execute on function public.chat(text, jsonb) to authenticated, service_role;

commit;
