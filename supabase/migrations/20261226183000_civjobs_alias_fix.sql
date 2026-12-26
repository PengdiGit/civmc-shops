-- Fix saved and my-jobs queries that collided with PL/pgSQL variable names.
create or replace function public.civjobs(p_action text, p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  me public.profiles%rowtype;
  j public.jobs%rowtype;
  a public.job_applications%rowtype;
  s public.job_services%rowtype;
  v_price numeric;
  v_body text;
  v_kind text;
  v_commission text;
  v_category text;
  v_duration text;
  v_deadline date;
  v_payment text;
  v_title text;
  v_escrow uuid;
  v_employer_wallet uuid;
  v_worker_wallet uuid;
  v_balance numeric;
  v_promo numeric;
  v_test numeric;
  v_tx uuid;
  v_name text;
  target uuid;
  result jsonb;
begin
  uid := public.civjobs_require();
  select * into me from public.profiles where id = uid;
  if not found then raise exception 'Account not found.'; end if;
  v_name := coalesce(me.username, 'a player');

  if p_action = 'board' then
    v_kind := nullif(p_data->>'kind', '');
    v_category := nullif(p_data->>'category', '');
    select coalesce(jsonb_agg(public.civjobs_job_json(x, uid) order by x.created_at desc), '[]'::jsonb) into result
    from public.jobs x
    where x.status = 'open'
      and (v_kind is null or x.kind = v_kind)
      and (v_category is null or x.category = v_category)
      and (nullif(btrim(coalesce(p_data->>'city','')), '') is null or lower(x.city) = lower(btrim(p_data->>'city')))
      and (
        nullif(btrim(coalesce(p_data->>'q','')), '') is null
        or strpos(lower(x.title || ' ' || x.description || ' ' || x.city), lower(btrim(p_data->>'q'))) > 0
      );
    return jsonb_build_object('jobs', result);
  end if;

  if p_action = 'services' then
    v_category := nullif(p_data->>'category', '');
    select coalesce(jsonb_agg(public.civjobs_service_json(x, uid) order by x.created_at desc), '[]'::jsonb) into result
    from public.job_services x
    where x.status = 'open'
      and (v_category is null or x.category = v_category)
      and (
        nullif(btrim(coalesce(p_data->>'q','')), '') is null
        or strpos(lower(x.title || ' ' || x.description || ' ' || x.city), lower(btrim(p_data->>'q'))) > 0
      );
    return jsonb_build_object('services', result);
  end if;

  if p_action = 'profiles' then
    select coalesce(jsonb_agg(public.civjobs_profile_json(x.user_id) order by x.updated_at desc), '[]'::jsonb) into result
    from public.job_profiles x
    where nullif(btrim(coalesce(p_data->>'q','')), '') is null
       or strpos(lower(x.headline || ' ' || x.bio || ' ' || array_to_string(x.specialties, ' ')), lower(btrim(p_data->>'q'))) > 0
       or exists (
         select 1 from public.profiles p
         where p.id = x.user_id and (
           strpos(lower(coalesce(p.username,'')), lower(btrim(p_data->>'q'))) > 0
           or strpos(lower(coalesce(p.mc_username,'')), lower(btrim(p_data->>'q'))) > 0
         )
       );
    return jsonb_build_object('profiles', result);
  end if;

  if p_action = 'get_job' then
    select * into j from public.jobs where id = (p_data->>'id')::uuid;
    if not found or not public.civjobs_can_read_job(j.id) then raise exception 'Job not found.'; end if;
    select coalesce(jsonb_agg(public.civjobs_application_json(x) order by x.created_at desc), '[]'::jsonb) into result
    from public.job_applications x
    where x.job_id = j.id and (j.poster_id = uid or x.worker_id = uid or me.is_head);
    return jsonb_build_object('job', public.civjobs_job_json(j, uid), 'applications', result);
  end if;

  if p_action = 'get_service' then
    select * into s from public.job_services where id = (p_data->>'id')::uuid;
    if not found or (s.status = 'removed' and s.worker_id is distinct from uid and not me.is_head) then
      raise exception 'Service not found.';
    end if;
    if s.status <> 'open' and s.worker_id is distinct from uid and not me.is_head then
      raise exception 'Service not found.';
    end if;
    return jsonb_build_object('service', public.civjobs_service_json(s, uid));
  end if;

  if p_action = 'get_profile' then
    target := nullif(p_data->>'user_id', '')::uuid;
    if target is null and nullif(p_data->>'username', '') is not null then
      select id into target from public.profiles where lower(username) = lower(btrim(p_data->>'username'));
    end if;
    if target is null then target := uid; end if;
    if not exists (select 1 from public.profiles where id = target) then raise exception 'Profile not found.'; end if;
    return public.civjobs_profile_json(target);
  end if;

  if p_action = 'mine' then
    return jsonb_build_object(
      'posted', coalesce((
        select jsonb_agg(public.civjobs_job_json(x, uid) order by x.updated_at desc)
        from public.jobs x where x.poster_id = uid and x.status <> 'removed'
      ), '[]'::jsonb),
      'applications', coalesce((
        select jsonb_agg(public.civjobs_application_json(x) || jsonb_build_object('job', public.civjobs_job_json(posted_job, uid)) order by x.updated_at desc)
        from public.job_applications x
        join public.jobs posted_job on posted_job.id = x.job_id
        where x.worker_id = uid
      ), '[]'::jsonb),
      'services', coalesce((
        select jsonb_agg(public.civjobs_service_json(x, uid) order by x.updated_at desc)
        from public.job_services x where x.worker_id = uid and x.status <> 'removed'
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'saved' then
    return jsonb_build_object(
      'jobs', coalesce((
        select jsonb_agg(public.civjobs_job_json(saved_job, uid) order by saved.created_at desc)
        from public.job_saves saved join public.jobs saved_job on saved_job.id = saved.target_id
        where saved.user_id = uid and saved.target_kind = 'job' and saved_job.status <> 'removed'
      ), '[]'::jsonb),
      'services', coalesce((
        select jsonb_agg(public.civjobs_service_json(saved_service, uid) order by saved.created_at desc)
        from public.job_saves saved join public.job_services saved_service on saved_service.id = saved.target_id
        where saved.user_id = uid and saved.target_kind = 'service' and saved_service.status <> 'removed'
      ), '[]'::jsonb)
    );
  end if;

  if public.still_timed_out(me.timed_out, me.timed_out_until) then
    raise exception 'Your account is timed out.';
  end if;

  if p_action = 'save_profile' then
    if char_length(btrim(coalesce(p_data->>'headline',''))) > 120
       or char_length(btrim(coalesce(p_data->>'bio',''))) > 2000
       or char_length(btrim(coalesce(p_data->>'experience',''))) > 2000 then
      raise exception 'That profile text is too long.';
    end if;
    insert into public.job_profiles(user_id, headline, bio, experience, specialties, city, nation, updated_at)
    values (
      uid,
      btrim(coalesce(p_data->>'headline','')),
      btrim(coalesce(p_data->>'bio','')),
      btrim(coalesce(p_data->>'experience','')),
      coalesce(array(select jsonb_array_elements_text(coalesce(p_data->'specialties','[]'::jsonb))), '{}'),
      btrim(coalesce(p_data->>'city','')),
      btrim(coalesce(p_data->>'nation','')),
      now()
    )
    on conflict (user_id) do update set
      headline = excluded.headline,
      bio = excluded.bio,
      experience = excluded.experience,
      specialties = excluded.specialties,
      city = excluded.city,
      nation = excluded.nation,
      updated_at = now();
    return public.civjobs_profile_json(uid);
  end if;

  if p_action = 'save' or p_action = 'unsave' then
    v_kind := p_data->>'target_kind';
    target := (p_data->>'target_id')::uuid;
    if v_kind not in ('job','service') or target is null then raise exception 'Choose something to save.'; end if;
    if p_action = 'save' then
      if v_kind = 'job' and not public.civjobs_can_read_job(target) then raise exception 'Job not found.'; end if;
      if v_kind = 'service' and not exists (select 1 from public.job_services where id = target and status <> 'removed') then
        raise exception 'Service not found.';
      end if;
      insert into public.job_saves(user_id, target_kind, target_id) values (uid, v_kind, target)
      on conflict do nothing;
    else
      delete from public.job_saves where user_id = uid and target_kind = v_kind and target_id = target;
    end if;
    return jsonb_build_object('saved', p_action = 'save');
  end if;

  if p_action = 'create_job' then
    if not public.is_verified() then raise exception 'Connect Discord and Minecraft to post a job.'; end if;
    v_kind := p_data->>'kind';
    v_commission := nullif(p_data->>'commission_type','');
    v_category := p_data->>'category';
    v_duration := p_data->>'duration';
    v_payment := p_data->>'payment_method';
    v_title := btrim(coalesce(p_data->>'title',''));
    v_body := btrim(coalesce(p_data->>'description',''));
    if v_kind not in ('job','commission') then raise exception 'Choose a long-term job or a commission.'; end if;
    if v_kind = 'job' then v_commission := null;
    elsif v_commission not in ('general','schematic','bounty') then raise exception 'Choose a commission type.';
    end if;
    if v_category not in ('building','redstone','farming','mining','transport','schematics','combat','other') then
      raise exception 'Choose a category.';
    end if;
    if v_duration not in ('one_day','few_days','one_week','ongoing','custom') then raise exception 'Choose how long the work should take.'; end if;
    if v_payment not in ('wallet','physical') then raise exception 'Choose wallet or physical payment.'; end if;
    if char_length(v_title) < 1 or char_length(v_title) > 120 then raise exception 'Enter a title.'; end if;
    if char_length(v_body) > 2000 then raise exception 'The description is too long.'; end if;
    v_price := public.civjobs_price(btrim(p_data->>'pay'));
    if v_duration = 'custom' then
      begin v_deadline := (p_data->>'deadline')::date;
      exception when others then raise exception 'Enter a deadline.';
      end;
      if v_deadline is null then raise exception 'Enter a deadline.'; end if;
    end if;
    insert into public.jobs(poster_id, kind, commission_type, title, description, category, city, nation, pay, pay_note, payment_method, duration, deadline)
    values (
      uid, v_kind, v_commission, v_title, v_body, v_category,
      btrim(coalesce(p_data->>'city','')), btrim(coalesce(p_data->>'nation','')),
      v_price, left(btrim(coalesce(p_data->>'pay_note','')), 80), v_payment, v_duration, v_deadline
    ) returning * into j;
    return jsonb_build_object('job', public.civjobs_job_json(j, uid));
  end if;

  if p_action = 'close_job' then
    select * into j from public.jobs where id = (p_data->>'id')::uuid for update;
    if not found or j.poster_id is distinct from uid then raise exception 'You can only close your own listing.'; end if;
    if j.status <> 'open' then raise exception 'This listing is not open.'; end if;
    update public.jobs set status = 'closed', updated_at = now() where id = j.id;
    update public.job_applications set status = 'declined', updated_at = now()
      where job_id = j.id and status = 'pending';
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'create_service' then
    if not public.is_verified() then raise exception 'Connect Discord and Minecraft to post a service.'; end if;
    v_category := p_data->>'category';
    v_title := btrim(coalesce(p_data->>'title',''));
    v_body := btrim(coalesce(p_data->>'description',''));
    if v_category not in ('building','redstone','farming','mining','transport','schematics','combat','other') then
      raise exception 'Choose a category.';
    end if;
    if char_length(v_title) < 1 or char_length(v_title) > 120 then raise exception 'Enter a title.'; end if;
    if char_length(v_body) > 2000 then raise exception 'The description is too long.'; end if;
    insert into public.job_services(worker_id, title, description, category, city, price_min, price_max)
    values (
      uid, v_title, v_body, v_category, btrim(coalesce(p_data->>'city','')),
      public.civjobs_price(btrim(p_data->>'price_min')),
      public.civjobs_price(btrim(p_data->>'price_max'))
    ) returning * into s;
    if s.price_max < s.price_min then raise exception 'The highest price must be at least the lowest price.'; end if;
    return jsonb_build_object('service', public.civjobs_service_json(s, uid));
  end if;

  if p_action = 'close_service' then
    select * into s from public.job_services where id = (p_data->>'id')::uuid for update;
    if not found or s.worker_id is distinct from uid then raise exception 'You can only close your own service.'; end if;
    update public.job_services set status = 'closed', updated_at = now() where id = s.id;
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'apply' then
    if not public.is_verified() then raise exception 'Connect Discord and Minecraft to apply.'; end if;
    select * into j from public.jobs where id = (p_data->>'job_id')::uuid for update;
    if not found or j.status <> 'open' then raise exception 'This listing is not open.'; end if;
    if j.poster_id = uid then raise exception 'You cannot apply to your own listing.'; end if;
    if exists (select 1 from public.job_applications where job_id = j.id and worker_id = uid and status in ('pending','accepted')) then
      raise exception 'You already have an application on this listing.';
    end if;
    v_price := public.civjobs_price(btrim(coalesce(nullif(p_data->>'price',''), j.pay::text)));
    v_body := btrim(coalesce(p_data->>'message',''));
    if char_length(v_body) > 500 then raise exception 'Application messages can be up to 500 characters.'; end if;
    insert into public.job_applications(job_id, worker_id, price, message, proposed_by, payment_method)
    values (j.id, uid, v_price, v_body, uid, j.payment_method)
    returning * into a;
    perform public.civjobs_send_offer_message(a.id, v_body, 'offer');
    perform public.civjobs_notify(j.poster_id, j.id, 'New application',
      v_name || ' applied for ' || j.title || ' at ' || v_price::text || ' diamonds.');
    return jsonb_build_object('application_id', a.id, 'job_id', j.id);
  end if;

  if p_action = 'review' then
    select * into a from public.job_applications where id = (p_data->>'application_id')::uuid;
    if not found or a.status <> 'completed' then raise exception 'Reviews open after the job is completed.'; end if;
    select * into j from public.jobs where id = a.job_id;
    if uid is distinct from j.poster_id and uid is distinct from a.worker_id then
      raise exception 'Only the employer and the worker can review this job.';
    end if;
    if (p_data->>'rating') !~ '^[1-5]$' then raise exception 'Choose a rating from 1 to 5.'; end if;
    v_body := btrim(coalesce(p_data->>'body',''));
    if char_length(v_body) > 500 then raise exception 'Reviews can be up to 500 characters.'; end if;
    insert into public.job_reviews(application_id, reviewer_id, reviewee_id, rating, body)
    values (
      a.id, uid,
      case when uid = j.poster_id then a.worker_id else j.poster_id end,
      (p_data->>'rating')::integer, v_body
    );
    return jsonb_build_object('ok', true);
  end if;

  select * into a from public.job_applications where id = (p_data->>'application_id')::uuid for update;
  if not found then raise exception 'Application not found.'; end if;
  select * into j from public.jobs where id = a.job_id for update;
  if uid is distinct from j.poster_id and uid is distinct from a.worker_id and not me.is_head then
    raise exception 'This application belongs to other players.' using errcode = '42501';
  end if;

  if p_action in ('counter','accept','decline','withdraw') then
    if a.status <> 'pending' then raise exception 'This application is no longer pending.'; end if;
    if p_action in ('counter','accept','decline') and (p_data->>'revision')::integer is distinct from a.revision then
      raise exception 'This application changed. Review the latest price and try again.';
    end if;
    if p_action = 'withdraw' then
      if uid is distinct from a.worker_id then raise exception 'Only the worker can withdraw this application.'; end if;
      update public.job_applications set status = 'withdrawn', updated_at = now() where id = a.id;
      perform public.civjobs_notify(j.poster_id, j.id, 'Application withdrawn', v_name || ' withdrew an application for ' || j.title || '.');
    elsif p_action = 'decline' then
      if uid = a.proposed_by then raise exception 'Wait for the other player to respond.'; end if;
      update public.job_applications set status = 'declined', updated_at = now() where id = a.id;
      perform public.civjobs_notify(a.proposed_by, j.id, 'Application declined', v_name || ' declined the application for ' || j.title || '.');
    elsif p_action = 'counter' then
      if j.status <> 'open' then raise exception 'This listing is not open.'; end if;
      if uid = a.proposed_by then raise exception 'Wait for the other player to respond.'; end if;
      v_price := public.civjobs_price(btrim(p_data->>'price'));
      v_body := btrim(coalesce(p_data->>'message',''));
      if char_length(v_body) > 500 then raise exception 'Messages can be up to 500 characters.'; end if;
      update public.job_applications
        set price = v_price, message = v_body, proposed_by = uid, revision = revision + 1, message_in_chat = false, updated_at = now()
        where id = a.id;
      perform public.civjobs_send_offer_message(a.id, v_body, 'counter');
      perform public.civjobs_notify(case when uid = j.poster_id then a.worker_id else j.poster_id end,
        j.id, 'New counteroffer', v_name || ' proposed ' || v_price::text || ' diamonds for ' || j.title || '.');
    elsif p_action = 'accept' then
      if uid = a.proposed_by then raise exception 'Wait for the other player to accept your price.'; end if;
      if j.status <> 'open' then raise exception 'This listing is not open.'; end if;
      if j.poster_id is null or a.worker_id is null then raise exception 'One of the accounts no longer exists.'; end if;
      if a.payment_method = 'wallet' then
        select id into v_escrow from public.monument_accounts where external_ref = 'PFA_ESCROW';
        if v_escrow is null then raise exception 'Escrow wallet not found.'; end if;
        v_employer_wallet := public.promo_wallet_id(j.poster_id);
        v_worker_wallet := public.promo_wallet_id(a.worker_id);
        perform 1 from public.monument_accounts where id in (v_employer_wallet, v_escrow) order by id::text for update;
        select balance_diamonds, promo_diamonds, test_diamonds
          into v_balance, v_promo, v_test
          from public.monument_accounts where id = v_employer_wallet;
        -- Spendable diamonds include test money and exclude promotional credit.
        if v_balance is null or (v_balance - coalesce(v_promo, 0)) < a.price then
          raise exception 'The employer does not have enough diamonds in their wallet. Credit cannot be used for jobs.';
        end if;
        perform set_config('pfa.wallet_escrow_key', 'civjob:' || a.id::text, true);
        v_tx := public.wallet_transfer(v_employer_wallet, v_escrow, a.price, left('CivJobs: ' || j.title, 180), null, 'transfer');
        perform set_config('pfa.wallet_escrow_key', '', true);
      end if;
      update public.job_applications
        set status = 'accepted', employer_wallet = v_employer_wallet, worker_wallet = v_worker_wallet,
            escrow_tx_id = v_tx, updated_at = now()
        where id = a.id;
      update public.jobs set status = 'filled', updated_at = now() where id = j.id;
      for a in select * from public.job_applications where job_id = j.id and status = 'pending' and id <> (p_data->>'application_id')::uuid loop
        update public.job_applications set status = 'declined', updated_at = now() where id = a.id;
        perform public.civjobs_notify(a.worker_id, j.id, 'Listing filled', j.title || ' was filled by another application.');
      end loop;
      select * into a from public.job_applications where id = (p_data->>'application_id')::uuid;
      perform public.civjobs_notify(a.proposed_by, j.id, 'Application accepted',
        v_name || ' accepted the price for ' || j.title || '.');
    end if;
    return jsonb_build_object('job_id', j.id, 'application_id', (p_data->>'application_id')::uuid);
  end if;

  if a.status <> 'accepted' then raise exception 'This job is not active.'; end if;

  if p_action = 'mark_done' then
    if uid is distinct from a.worker_id then raise exception 'Only the worker can mark the work as done.'; end if;
    update public.job_applications set done_at = coalesce(done_at, now()), updated_at = now() where id = a.id;
    if a.done_at is null then
      perform public.civjobs_notify(j.poster_id, j.id, 'Work marked done',
        v_name || ' marked ' || j.title || ' as done. Confirm when you are satisfied.');
    end if;
    return jsonb_build_object('job_id', j.id, 'application_id', a.id);
  end if;

  if p_action = 'request_cancel' then
    if a.cancel_requested_by is not null and a.cancel_requested_by <> uid then
      p_action := 'cancel';
    else
      update public.job_applications set cancel_requested_by = uid, updated_at = now() where id = a.id;
      perform public.civjobs_notify(case when uid = j.poster_id then a.worker_id else j.poster_id end,
        j.id, 'Cancellation requested', v_name || ' asked to cancel ' || j.title || '.');
      return jsonb_build_object('job_id', j.id, 'application_id', a.id);
    end if;
  end if;

  if p_action = 'complete' then
    if uid is distinct from j.poster_id then raise exception 'Only the employer can confirm the work.'; end if;
    if a.payment_method = 'wallet' then
      select id into v_escrow from public.monument_accounts where external_ref = 'PFA_ESCROW';
      perform set_config('pfa.wallet_escrow_key', 'civjob:' || a.id::text, true);
      v_tx := public.wallet_transfer(v_escrow, a.worker_wallet, a.price, left('CivJobs payment: ' || j.title, 180), null, 'payout');
      perform set_config('pfa.wallet_escrow_key', '', true);
    end if;
    update public.job_applications set status = 'completed', settlement_tx_id = v_tx, cancel_requested_by = null, updated_at = now() where id = a.id;
    update public.jobs set status = 'closed', updated_at = now() where id = j.id;
    perform public.civjobs_notify(a.worker_id, j.id, 'Job completed',
      j.title || case when a.payment_method = 'wallet' then ' is complete. ' || a.price::text || ' diamonds were added to your wallet.' else ' is complete.' end);
    return jsonb_build_object('job_id', j.id, 'application_id', a.id);
  end if;

  if p_action = 'cancel' then
    if uid is distinct from a.worker_id and not (
      uid is not distinct from j.poster_id and a.cancel_requested_by is not null and a.cancel_requested_by <> uid
    ) and not me.is_head then
      raise exception 'The other player must agree to cancel this job.';
    end if;
    if a.payment_method = 'wallet' then
      select id into v_escrow from public.monument_accounts where external_ref = 'PFA_ESCROW';
      perform set_config('pfa.wallet_escrow_key', 'civjob:' || a.id::text, true);
      v_tx := public.wallet_transfer(v_escrow, a.employer_wallet, a.price, left('CivJobs refund: ' || j.title, 180), null, 'refund');
      perform set_config('pfa.wallet_escrow_key', '', true);
    end if;
    update public.job_applications set status = 'cancelled', settlement_tx_id = v_tx, cancel_requested_by = null, updated_at = now() where id = a.id;
    update public.jobs set status = 'open', updated_at = now() where id = j.id and status = 'filled';
    perform public.civjobs_notify(a.worker_id, j.id, 'Job cancelled', j.title || ' was cancelled.');
    perform public.civjobs_notify(j.poster_id, j.id, 'Job cancelled',
      j.title || case when a.payment_method = 'wallet' then ' was cancelled and the diamonds were refunded.' else ' was cancelled.' end);
    return jsonb_build_object('job_id', j.id, 'application_id', a.id);
  end if;

  raise exception 'Unknown CivJobs action.';
end;
$$;

grant execute on function public.civjobs(text, jsonb) to authenticated, service_role;
