-- Buyers choose how they will receive the items.
begin;

alter table public.buy_orders
  add column receive_method text check (receive_method in ('delivered','meetup','other')),
  add column receive_details jsonb not null default '{}'::jsonb check (jsonb_typeof(receive_details) = 'object');

create function public.buy_order_save_receiving(p_order uuid, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  method text := p_data->>'receive_method';
  details jsonb := coalesce(p_data->'receive_details','{}'::jsonb);
  clean jsonb := '{}'::jsonb;
  city_value text := btrim(coalesce(p_data->>'city',''));
  axis text;
  val text;
  note text;
begin
  if method is null or method not in ('delivered','meetup','other') then
    raise exception 'Choose how you will receive the items: delivered, meet-up, or other.';
  end if;
  if jsonb_typeof(details) <> 'object' then
    raise exception 'Enter valid details for receiving the items.';
  end if;
  note := btrim(coalesce(details->>'notes',''));
  if char_length(note) > 300 then
    raise exception 'Receiving details can be up to 300 characters.';
  end if;

  if method = 'meetup' then
    if coalesce(details->>'meetup','') not in ('location','anywhere') then
      raise exception 'Choose a meet-up location or Anywhere.';
    end if;
    clean := jsonb_build_object('meetup',details->>'meetup');
    if details->>'meetup' = 'location' and city_value = '' then
      raise exception 'Enter the city for the meet-up.';
    end if;
    if details->>'meetup' = 'anywhere' then
      city_value := '';
    end if;
  end if;

  if method = 'delivered' or (method = 'meetup' and details->>'meetup' = 'location') then
    foreach axis in array array['x','y','z'] loop
      val := btrim(coalesce(details->>axis,''));
      if val = '' and axis = 'y' then
        clean := clean || jsonb_build_object(axis,null);
      else
        if val !~ '^-?[0-9]{1,8}$' then
          raise exception 'Enter whole numbers for the location coordinates.';
        end if;
        if abs(val::integer) > 30000000 then
          raise exception 'Enter valid location coordinates.';
        end if;
        clean := clean || jsonb_build_object(axis,val::integer);
      end if;
    end loop;
  end if;

  if method = 'other' and note = '' then
    raise exception 'Describe how you will receive the items.';
  end if;
  if method in ('delivered','other') then
    clean := clean || jsonb_build_object('notes',note);
  end if;

  update public.buy_orders
    set receive_method = method,
        receive_details = clean,
        city = city_value,
        handover = ''
    where id = p_order;
end;
$$;
revoke all on function public.buy_order_save_receiving(uuid,jsonb) from public, anon, authenticated;

do $patch$
declare
  def text;
  marker text := $a$    return jsonb_build_object('order_id',b.id);
  end if;

  if p_data ? 'offer_id' then$a$;
begin
  def := pg_get_functiondef('public.buy_order_action(text,jsonb)'::regprocedure);
  if position(marker in def) = 0 then
    raise exception 'Could not find buy order creation and editing.';
  end if;
  def := replace(def, marker,
    $a$    perform public.buy_order_save_receiving(b.id,p_data);
$a$ || marker);
  execute def;
end;
$patch$;

commit;
