-- Send optional buy order offer and counteroffer messages to private conversations.
begin;

alter table public.chat_messages
  add column buy_order_offer_kind text check (buy_order_offer_kind in ('offer','counter'));
alter table public.buy_order_offers
  add column message_in_chat boolean not null default false;

create function public.buy_order_send_offer_message(p_offer uuid, p_body text, p_kind text)
returns void language plpgsql security definer set search_path=public as $$
declare
  o public.buy_order_offers%rowtype;
  b public.buy_orders%rowtype;
  recipient uuid;
  result jsonb;
begin
  if coalesce(btrim(p_body),'') = '' then return; end if;
  select * into o from public.buy_order_offers where id=p_offer;
  select * into b from public.buy_orders where id=o.order_id;
  recipient := case when auth.uid()=b.buyer_id then o.seller_id else b.buyer_id end;
  if not public.feature_user_access('messages',auth.uid())
     or not public.feature_user_access('messages',recipient) then
    return;
  end if;

  begin
    result := public.chat('send',jsonb_build_object(
      'user_id',recipient,'body',p_body,'buy_order_id',b.id));
  exception when others then
    raise exception 'Your offer was not sent because its message could not be delivered: %',sqlerrm;
  end;

  update public.chat_messages set buy_order_offer_kind=p_kind
    where id=(result->'message'->>'id')::bigint;
  update public.buy_order_offers set message='',message_in_chat=true where id=o.id;
  update public.notifications
    set payload=jsonb_set(payload,'{body}',to_jsonb(left('From buy order "' || b.title || '": ' || p_body,240)))
    where user_id=recipient and type='message'
      and payload->>'message_id'=result->'message'->>'id';
end;
$$;
revoke all on function public.buy_order_send_offer_message(uuid,text,text) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION public.buy_order_action(p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  me_profile public.profiles%rowtype;
  b public.buy_orders%rowtype;
  o public.buy_order_offers%rowtype;
  c public.buy_order_comments%rowtype;
  v_order uuid;
  v_items jsonb;
  x jsonb;
  v_price numeric;
  v_title text;
  v_body text;
  v_payment text;
  v_parent uuid;
  v_escrow uuid;
  v_buyer_wallet uuid;
  v_seller_wallet uuid;
  v_tx uuid;
  v_balance numeric;
  v_promo numeric;
  v_full boolean;
  v_i integer;
  v_name text;
  v_head boolean;
begin
  if uid is null or not public.feature_user_access('buy_orders', uid) then
    raise exception 'Buy orders are not available for this account.' using errcode = '42501';
  end if;
  select * into me_profile from public.profiles where id = uid;
  if not found then raise exception 'Account not found.'; end if;
  v_head := me_profile.is_head;
  v_name := me_profile.username;

  -- Timed-out users may still finish or cancel existing deals.
  if p_action not in ('delivered','complete','request_cancel','reject_cancel','cancel_deal','withdraw','resolve_refund','resolve_pay') then
    if public.still_timed_out(me_profile.timed_out, me_profile.timed_out_until) then
      raise exception 'Your account is timed out.';
    end if;
    if not public.is_verified() then
      raise exception 'Connect Discord and Minecraft before using buy orders.';
    end if;
  end if;

  if p_action in ('create','edit') then
    if p_action = 'edit' then
      select * into b from public.buy_orders where id = (p_data->>'order_id')::uuid for update;
      if not found or b.buyer_id is distinct from uid then raise exception 'Only the buyer can edit this buy order.'; end if;
      if b.status <> 'open' then raise exception 'Only open buy orders can be edited.'; end if;
      if exists (select 1 from public.buy_order_offers where order_id = b.id and status in ('accepted','completed')) then
        raise exception 'This buy order already has an accepted deal and cannot be edited.';
      end if;
    else
      perform pg_advisory_xact_lock(hashtext('buy_order_create:' || uid::text));
      if (select count(*) from public.buy_orders where buyer_id = uid and status = 'open') >= 30 then
        raise exception 'You can have up to 30 open buy orders.';
      end if;
    end if;

    if p_data->'items' is null or jsonb_typeof(p_data->'items') <> 'array' then
      raise exception 'Add at least one item.';
    end if;
    if jsonb_array_length(p_data->'items') < 1 or jsonb_array_length(p_data->'items') > 20 then
      raise exception 'Add between 1 and 20 items.';
    end if;
    v_items := '[]'::jsonb;
    for x in select value from jsonb_array_elements(p_data->'items') loop
      if char_length(btrim(coalesce(x->>'item',''))) not between 1 and 100 then
        raise exception 'Enter an item name.';
      end if;
      if coalesce(x->>'quantity','') !~ '^[0-9]{1,8}$' or (x->>'quantity')::bigint not between 1 and 10000000 then
        raise exception 'Enter a quantity from 1 to 10000000.';
      end if;
      if char_length(coalesce(x->>'notes','')) > 200 then
        raise exception 'Item details can be up to 200 characters.';
      end if;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'item', lower(btrim(x->>'item')),
        'quantity', (x->>'quantity')::integer,
        'notes', btrim(coalesce(x->>'notes',''))
      ));
    end loop;

    v_payment := p_data->>'payment_method';
    if v_payment is null or v_payment not in ('wallet','physical') then
      raise exception 'Choose wallet payment or physical payment.';
    end if;
    if nullif(btrim(coalesce(p_data->>'price','')), '') is not null then
      v_price := public.buy_order_price(btrim(p_data->>'price'));
    end if;
    v_title := btrim(coalesce(p_data->>'title',''));
    if v_title = '' then
      v_title := left('Wanted: ' || (v_items->0->>'item') ||
        case when jsonb_array_length(v_items) > 1 then ' and ' || (jsonb_array_length(v_items)-1) || ' more' else '' end, 120);
    end if;

    if p_action = 'create' then
      insert into public.buy_orders(buyer_id,title,items,price,city,handover,description,payment_method,allow_partial)
      values (uid,v_title,v_items,v_price,btrim(coalesce(p_data->>'city','')),
        btrim(coalesce(p_data->>'handover','')),btrim(coalesce(p_data->>'description','')),
        v_payment,coalesce((p_data->>'allow_partial')::boolean,true))
      returning * into b;
    else
      update public.buy_orders set
        title=v_title, items=v_items, price=v_price,
        city=btrim(coalesce(p_data->>'city','')),
        handover=btrim(coalesce(p_data->>'handover','')),
        description=btrim(coalesce(p_data->>'description','')),
        payment_method=v_payment,
        allow_partial=coalesce((p_data->>'allow_partial')::boolean,true),
        revision=revision+1, updated_at=now()
      where id=b.id returning * into b;
      for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
        update public.buy_order_offers set status='declined', updated_at=now() where id=o.id;
        perform public.buy_order_notify(o.seller_id,b.id,'Buy order changed',
          b.title || ' was edited. You can send a new offer.');
      end loop;
    end if;
    perform public.buy_order_save_receiving(b.id,p_data);
    return jsonb_build_object('order_id',b.id);
  end if;

  if p_data ? 'offer_id' then
    select order_id into v_order from public.buy_order_offers where id=(p_data->>'offer_id')::uuid;
  else
    v_order := (p_data->>'order_id')::uuid;
  end if;
  select * into b from public.buy_orders where id=v_order for update;
  if not found or not public.buy_order_can_read(b.id) then raise exception 'Buy order not found.'; end if;
  if p_data ? 'offer_id' then
    select * into o from public.buy_order_offers where id=(p_data->>'offer_id')::uuid for update;
    if not found then raise exception 'Offer not found.'; end if;
  end if;

  if p_action in ('close','reopen','remove') then
    if b.buyer_id is distinct from uid and not (p_action='remove' and v_head) then
      raise exception 'Only the buyer can change this buy order.';
    end if;
    if p_action='reopen' then
      if b.status <> 'closed' then raise exception 'Only closed buy orders can be reopened.'; end if;
      v_full := true;
      for v_i in 0..jsonb_array_length(b.items)-1 loop
        if public.buy_order_remaining(b.id,v_i)>0 then v_full := false; end if;
      end loop;
      if v_full then raise exception 'All items in this buy order are already covered.'; end if;
      update public.buy_orders set status='open',updated_at=now() where id=b.id;
    else
      if b.status='removed' then raise exception 'This buy order was removed.'; end if;
      update public.buy_orders set status=case when p_action='remove' then 'removed' else 'closed' end,updated_at=now() where id=b.id;
      for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
        update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
        perform public.buy_order_notify(o.seller_id,b.id,'Buy order closed',b.title || ' is no longer accepting offers.');
      end loop;
    end if;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='comment' then
    if b.status='removed' then raise exception 'This buy order was removed.'; end if;
    v_body := btrim(coalesce(p_data->>'body',''));
    if char_length(v_body) not between 1 and 500 then raise exception 'Write a comment of up to 500 characters.'; end if;
    v_parent := nullif(p_data->>'parent_id','')::uuid;
    if v_parent is not null then
      select * into c from public.buy_order_comments where id=v_parent and order_id=b.id;
      if not found then raise exception 'The comment you replied to no longer exists.'; end if;
      if c.parent_id is not null then v_parent := c.parent_id; end if;
    end if;
    if (select count(*) from public.buy_order_comments where author_id=uid and created_at>now()-interval '1 minute') >= 10 then
      raise exception 'You are commenting too quickly. Wait a moment.';
    end if;
    insert into public.buy_order_comments(order_id,author_id,parent_id,body)
      values(b.id,uid,v_parent,v_body);
    perform public.buy_order_notify(b.buyer_id,b.id,'New comment on your buy order',v_name || ' commented on ' || b.title || ': ' || v_body);
    if c.author_id is not null and c.author_id is distinct from b.buyer_id then
      perform public.buy_order_notify(c.author_id,b.id,'New reply on a buy order',v_name || ' replied on ' || b.title || ': ' || v_body);
    end if;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='delete_comment' then
    select * into c from public.buy_order_comments where id=(p_data->>'comment_id')::uuid and order_id=b.id;
    if not found then raise exception 'Comment not found.'; end if;
    if c.author_id is distinct from uid and not v_head then raise exception 'You cannot delete this comment.'; end if;
    delete from public.buy_order_comments where id=c.id;
    return jsonb_build_object('order_id',b.id);

  elsif p_action='offer' then
    if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
    if b.buyer_id is null then raise exception 'The buyer account no longer exists.'; end if;
    if b.buyer_id=uid then raise exception 'You cannot make an offer on your own buy order.'; end if;
    if (p_data->>'order_revision')::integer is distinct from b.revision then
      raise exception 'This buy order changed. Reload it and try again.';
    end if;
    v_items := public.buy_order_check_offer(b.id,p_data->'items');
    v_price := public.buy_order_price(btrim(p_data->>'price'));
    v_body := btrim(coalesce(p_data->>'message',''));
    if char_length(v_body)>500 then raise exception 'Offer messages can be up to 500 characters.'; end if;
    select * into o from public.buy_order_offers where order_id=b.id and seller_id=uid and status='pending' for update;
    if found then
      update public.buy_order_offers set items=v_items,price=v_price,message=v_body,proposed_by=uid,
        payment_method=b.payment_method,revision=revision+1,order_revision=b.revision,updated_at=now()
      where id=o.id returning * into o;
    else
      insert into public.buy_order_offers(order_id,seller_id,items,price,message,payment_method,proposed_by,order_revision)
      values(b.id,uid,v_items,v_price,v_body,b.payment_method,uid,b.revision) returning * into o;
    end if;
    perform public.buy_order_send_offer_message(o.id,v_body,'offer');
    perform public.buy_order_notify(b.buyer_id,b.id,'New offer on your buy order',
      v_name || ' offered ' || v_price::text || ' diamonds for ' || b.title || '.');
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if o.id is null then raise exception 'Offer not found.'; end if;

  if p_action in ('resolve_refund','resolve_pay') then
    if not v_head then raise exception 'Only the head admin can resolve a deal.'; end if;
    if o.status<>'accepted' then raise exception 'This deal is not active.'; end if;
  else
    if uid is distinct from b.buyer_id and uid is distinct from o.seller_id then
      raise exception 'This offer belongs to other players.' using errcode='42501';
    end if;
  end if;

  if p_action in ('counter','accept','decline','withdraw') then
    if o.status<>'pending' then raise exception 'This offer is no longer pending.'; end if;
    if p_action in ('counter','accept','decline') and (p_data->>'revision')::integer is distinct from o.revision then
      raise exception 'This offer changed. Review the latest offer and try again.';
    end if;

    if p_action='withdraw' then
      if uid is distinct from o.seller_id then raise exception 'Only the seller can withdraw this offer.'; end if;
      update public.buy_order_offers set status='withdrawn',updated_at=now() where id=o.id;
      perform public.buy_order_notify(b.buyer_id,b.id,'Offer withdrawn',v_name || ' withdrew an offer for ' || b.title || '.');
    elsif p_action='decline' then
      if uid=o.proposed_by then raise exception 'Wait for the other player to respond.'; end if;
      update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
      perform public.buy_order_notify(o.proposed_by,b.id,'Offer declined',v_name || ' declined your offer for ' || b.title || '.');
    elsif p_action='counter' then
      if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
      v_price := public.buy_order_price(btrim(p_data->>'price'));
      v_body := btrim(coalesce(p_data->>'message',''));
      if char_length(v_body)>500 then raise exception 'Offer messages can be up to 500 characters.'; end if;
      perform public.buy_order_check_offer(b.id,o.items);
      update public.buy_order_offers set price=v_price,message=v_body,proposed_by=uid,revision=revision+1,updated_at=now() where id=o.id;
      perform public.buy_order_send_offer_message(o.id,v_body,'counter');
      perform public.buy_order_notify(case when uid=b.buyer_id then o.seller_id else b.buyer_id end,
        b.id,'New counteroffer',v_name || ' proposed ' || v_price::text || ' diamonds for ' || b.title || '.');
    elsif p_action='accept' then
      if uid=o.proposed_by then raise exception 'Wait for the other player to accept your price.'; end if;
      if b.status<>'open' then raise exception 'This buy order is not accepting offers.'; end if;
      if o.order_revision<>b.revision or o.payment_method<>b.payment_method then
        raise exception 'This buy order changed. Send a new offer.';
      end if;
      if b.buyer_id is null or o.seller_id is null then raise exception 'One of the accounts no longer exists.'; end if;
      if not public.feature_user_access('buy_orders',b.buyer_id) or not public.feature_user_access('buy_orders',o.seller_id) then
        raise exception 'Buy orders are not available for one of these accounts.';
      end if;
      perform public.buy_order_check_offer(b.id,o.items);
      if o.payment_method='wallet' then
        select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
        if v_escrow is null then raise exception 'Escrow wallet not found.'; end if;
        v_buyer_wallet := public.promo_wallet_id(b.buyer_id);
        v_seller_wallet := public.promo_wallet_id(o.seller_id);
        perform 1 from public.monument_accounts
          where id in (v_buyer_wallet,v_escrow) order by id::text for update;
        select balance_diamonds,promo_diamonds into v_balance,v_promo
          from public.monument_accounts where id=v_buyer_wallet;
        if v_balance is null or v_balance-coalesce(v_promo,0)<o.price then
          raise exception 'The buyer does not have enough diamonds in their wallet. Credit cannot be used for buy orders.';
        end if;
        -- Transfer kind leaves promotional credit untouched.
        perform set_config('pfa.wallet_escrow_key', 'buy_order:' || o.id::text, true); v_tx := public.wallet_transfer(v_buyer_wallet,v_escrow,o.price,left('Buy order: '||b.title,180),null,'transfer'); perform set_config('pfa.wallet_escrow_key', '', true);
      end if;
      update public.buy_order_offers set status='accepted',buyer_wallet=v_buyer_wallet,seller_wallet=v_seller_wallet,
        escrow_tx_id=v_tx,updated_at=now() where id=o.id;

      v_full := true;
      for v_i in 0..jsonb_array_length(b.items)-1 loop
        if public.buy_order_remaining(b.id,v_i)>0 then v_full := false; end if;
      end loop;
      if v_full then
        update public.buy_orders set status='filled',updated_at=now() where id=b.id;
        for o in select * from public.buy_order_offers where order_id=b.id and status='pending' loop
          update public.buy_order_offers set status='declined',updated_at=now() where id=o.id;
          perform public.buy_order_notify(o.seller_id,b.id,'Buy order filled',b.title || ' has been filled by other offers.');
        end loop;
        select * into o from public.buy_order_offers where id=(p_data->>'offer_id')::uuid;
      end if;
      perform public.buy_order_notify(o.proposed_by,b.id,'Offer accepted',
        v_name || ' accepted your offer for ' || b.title || '. Arrange the handover in game.');
    end if;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if o.status<>'accepted' then raise exception 'This deal is not active.'; end if;

  if p_action='delivered' then
    if uid is distinct from o.seller_id then raise exception 'Only the seller can mark items as handed over.'; end if;
    update public.buy_order_offers set delivered_at=coalesce(delivered_at,now()),updated_at=now() where id=o.id;
    if o.delivered_at is null then
      perform public.buy_order_notify(b.buyer_id,b.id,'Items handed over',
        v_name || ' marked the items for ' || b.title || ' as handed over. Confirm when you receive them.');
    end if;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);

  elsif p_action='request_cancel' then
    if o.cancel_requested_by is not null and o.cancel_requested_by<>uid then
      p_action := 'cancel_deal';
    else
      update public.buy_order_offers set cancel_requested_by=uid,updated_at=now() where id=o.id;
      perform public.buy_order_notify(case when uid=b.buyer_id then o.seller_id else b.buyer_id end,
        b.id,'Cancellation requested',v_name || ' asked to cancel the deal for ' || b.title || '.');
      return jsonb_build_object('order_id',b.id,'offer_id',o.id);
    end if;
  elsif p_action='reject_cancel' then
    update public.buy_order_offers set cancel_requested_by=null,updated_at=now() where id=o.id;
    return jsonb_build_object('order_id',b.id,'offer_id',o.id);
  end if;

  if p_action in ('complete','resolve_pay') then
    if p_action='complete' and uid is distinct from b.buyer_id then
      raise exception 'Only the buyer can confirm receipt.';
    end if;
    if o.payment_method='wallet' then
      select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
      perform set_config('pfa.wallet_escrow_key', 'buy_order:' || o.id::text, true); v_tx := public.wallet_transfer(v_escrow,o.seller_wallet,o.price,left('Buy order payment: '||b.title,180),null,'payout'); perform set_config('pfa.wallet_escrow_key', '', true);
    end if;
    update public.buy_order_offers set status='completed',settlement_tx_id=v_tx,cancel_requested_by=null,updated_at=now() where id=o.id;
    perform public.buy_order_notify(o.seller_id,b.id,'Buy order completed',
      b.title || case when o.payment_method='wallet' then ' is complete. ' || o.price::text || ' diamonds were added to your wallet.' else ' is complete.' end);
    perform public.buy_order_notify(b.buyer_id,b.id,'Buy order completed',b.title || ' is complete.');

  elsif p_action in ('cancel_deal','resolve_refund') then
    if p_action='cancel_deal' then
      -- The seller can always refund the buyer. The buyer needs the seller's agreement.
      if uid is distinct from o.seller_id and not (
        uid is not distinct from b.buyer_id and o.cancel_requested_by is not null and o.cancel_requested_by<>uid
      ) then
        raise exception 'The other player must agree to cancel this deal.';
      end if;
    end if;
    if o.payment_method='wallet' then
      select id into v_escrow from public.monument_accounts where external_ref='PFA_ESCROW';
      perform set_config('pfa.wallet_escrow_key', 'buy_order:' || o.id::text, true); v_tx := public.wallet_transfer(v_escrow,o.buyer_wallet,o.price,left('Buy order refund: '||b.title,180),null,'refund'); perform set_config('pfa.wallet_escrow_key', '', true);
    end if;
    update public.buy_order_offers set status='cancelled',settlement_tx_id=v_tx,cancel_requested_by=null,updated_at=now() where id=o.id;
    if b.status='filled' then
      update public.buy_orders set status='open',updated_at=now() where id=b.id;
    end if;
    perform public.buy_order_notify(o.seller_id,b.id,'Buy order deal cancelled',b.title || ': the deal was cancelled.');
    perform public.buy_order_notify(b.buyer_id,b.id,'Buy order deal cancelled',
      b.title || case when o.payment_method='wallet' then ': the deal was cancelled and your diamonds were refunded.' else ': the deal was cancelled.' end);
  else
    raise exception 'Unknown buy order action.';
  end if;
  return jsonb_build_object('order_id',b.id,'offer_id',o.id);
end;
$function$;

create or replace function public.chat_message_json(p_message public.chat_messages)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p_message.id,
    'sender_id', p_message.sender_id,
    'body', case when p_message.deleted_at is null then p_message.body else '' end,
    'created_at', p_message.created_at,
    'read_at', p_message.read_at,
    'deleted', p_message.deleted_at is not null,
    'buy_order', (
      select jsonb_build_object('id', b.id, 'title', b.title, 'offer_kind', p_message.buy_order_offer_kind)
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


commit;
