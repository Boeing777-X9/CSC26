alter table public.cyberspace_profiles
  add column if not exists outlook_id text,
  add column if not exists phone_country_code text not null default '+91';

create unique index if not exists cyberspace_profiles_outlook_id_uidx
  on public.cyberspace_profiles (lower(outlook_id))
  where outlook_id is not null;

alter table public.event_registrations
  add column if not exists outlook_id text,
  add column if not exists phone_country_code text;

drop function if exists public.get_my_participant_profile();
create or replace function public.get_my_participant_profile()
returns table (
  id uuid,
  cyberspace_id text,
  profile_token uuid,
  registration_no text,
  outlook_id text,
  name text,
  course text,
  year integer,
  year_label text,
  phone_country_code text,
  phone text,
  email text,
  avatar_url text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_jwt_email text := nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '');
  v_avatar_url text := nullif(
    btrim(
      coalesce(
        (select auth.jwt()) -> 'user_metadata' ->> 'avatar_url',
        (select auth.jwt()) -> 'user_metadata' ->> 'picture',
        ''
      )
    ),
    ''
  );
  v_member_reg_no text;
  v_profile_id uuid;
  v_profile_reg_no text;
begin
  if v_user_id is null then
    return;
  end if;

  select cp.id, cp.registration_no
  into v_profile_id, v_profile_reg_no
  from public.cyberspace_profiles cp
  where cp.user_id = v_user_id
  limit 1;

  if v_profile_id is null and v_jwt_email is not null then
    select cp.id, cp.registration_no
    into v_profile_id, v_profile_reg_no
    from public.cyberspace_profiles cp
    where cp.user_id is null
      and lower(coalesce(cp.email, '')) = v_jwt_email
    order by cp.created_at asc
    limit 1;

    if v_profile_id is null then
      select m.registration_no
      into v_member_reg_no
      from public.members m
      where m.user_id = v_user_id
         or lower(coalesce(m.gmail, '')) = v_jwt_email
         or lower(coalesce(m.outlook_id, '')) = v_jwt_email
      limit 1;

      if v_member_reg_no is not null then
        select cp.id, cp.registration_no
        into v_profile_id, v_profile_reg_no
        from public.cyberspace_profiles cp
        where cp.user_id is null
          and lower(cp.registration_no) = lower(v_member_reg_no)
        limit 1;
      end if;
    end if;

    if v_profile_id is not null then
      update public.cyberspace_profiles cp
      set
        user_id = v_user_id,
        email = coalesce(v_jwt_email, cp.email),
        avatar_url = coalesce(v_avatar_url, cp.avatar_url),
        updated_at = now()
      where cp.id = v_profile_id;
    end if;
  end if;

  if v_jwt_email is not null then
    update public.event_registrations r
    set user_id = v_user_id
    where r.user_id is null
      and (
        lower(coalesce(r.email, '')) = v_jwt_email
        or (v_profile_reg_no is not null and lower(r.registration_no) = lower(v_profile_reg_no))
      );
  end if;

  return query
  select
    cp.id,
    cp.cyberspace_id,
    cp.access_token as profile_token,
    cp.registration_no,
    cp.outlook_id,
    cp.name,
    cp.course,
    cp.year,
    cp.year_label,
    coalesce(cp.phone_country_code, '+91') as phone_country_code,
    cp.phone,
    cp.email,
    cp.avatar_url,
    cp.created_at
  from public.cyberspace_profiles cp
  where cp.user_id = v_user_id
  limit 1;
end;
$$;

revoke all on function public.get_my_participant_profile() from public, anon;
grant execute on function public.get_my_participant_profile() to authenticated;

drop function if exists public.save_participant_directory_profile(text, text, text, text, integer, text, text, text);
create or replace function public.save_participant_directory_profile(
  p_name text,
  p_registration_no text,
  p_outlook_id text,
  p_course text,
  p_year integer,
  p_year_label text,
  p_phone_country_code text default '+91',
  p_phone_number text default ''
)
returns table (
  id uuid,
  cyberspace_id text,
  profile_token uuid,
  registration_no text,
  outlook_id text,
  name text,
  course text,
  year integer,
  year_label text,
  phone_country_code text,
  phone text,
  email text,
  avatar_url text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_jwt_email text := nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '');
  v_avatar_url text := nullif(
    btrim(
      coalesce(
        (select auth.jwt()) -> 'user_metadata' ->> 'avatar_url',
        (select auth.jwt()) -> 'user_metadata' ->> 'picture',
        ''
      )
    ),
    ''
  );
  v_clean_name text := btrim(coalesce(p_name, ''));
  v_clean_reg text := upper(btrim(coalesce(p_registration_no, '')));
  v_clean_outlook text := lower(btrim(coalesce(p_outlook_id, '')));
  v_clean_course text := btrim(coalesce(p_course, ''));
  v_clean_cc text := coalesce(nullif(btrim(coalesce(p_phone_country_code, '')), ''), '+91');
  v_national_digits text := regexp_replace(btrim(coalesce(p_phone_number, '')), '\D', '', 'g');
  v_cc_digits text;
  v_formatted_phone text;
  v_first_name text;
  v_reg_alnum text;
  v_expected_outlook text;
  v_user_csc_id text;
  v_user_reg_no text;
  v_reg_owner_user_id uuid;
  v_outlook_owner_user_id uuid;
  v_existing_csc_id text;
  v_candidate_id text;
begin
  if v_user_id is null or v_jwt_email is null then
    raise exception 'Please sign in with Google first.';
  end if;

  if v_clean_name = '' or v_clean_reg = '' or v_clean_course = '' then
    raise exception 'Full name, registration number, and branch are required.';
  end if;

  if p_year < 1 or p_year > 6 then
    raise exception 'Academic year must be between 1 and 6.';
  end if;

  v_first_name := lower(regexp_replace(split_part(regexp_replace(v_clean_name, '\s+', ' ', 'g'), ' ', 1), '[^a-zA-Z0-9]', '', 'g'));
  v_reg_alnum := lower(regexp_replace(v_clean_reg, '[^a-zA-Z0-9]', '', 'g'));
  v_expected_outlook := v_first_name || '.' || v_reg_alnum || '@muj.manipal.edu';

  if v_first_name = '' or v_reg_alnum = '' or v_clean_outlook <> v_expected_outlook then
    raise exception 'MUJ Outlook ID does not match your Name or MUJ Registration Number.';
  end if;

  if v_clean_cc <> 'OTHER' then
    v_cc_digits := regexp_replace(v_clean_cc, '\D', '', 'g');
    if v_cc_digits <> '' and btrim(coalesce(p_phone_number, '')) like ('+' || v_cc_digits || '%') then
      v_national_digits := substr(v_national_digits, length(v_cc_digits) + 1);
    end if;
  end if;

  if v_clean_cc = '+91' then
    if length(v_national_digits) <> 10 then
      raise exception 'Indian mobile number (+91) must be exactly 10 digits.';
    end if;
    v_formatted_phone := '+91 ' || v_national_digits;
  else
    if length(v_national_digits) < 6 or length(v_national_digits) > 15 then
      raise exception 'Enter a valid mobile number (6 to 15 digits) for the selected country.';
    end if;
    if v_clean_cc = 'OTHER' then
      v_formatted_phone := '+' || v_national_digits;
    else
      v_formatted_phone := v_clean_cc || ' ' || v_national_digits;
    end if;
  end if;

  select cp.cyberspace_id, cp.registration_no
  into v_user_csc_id, v_user_reg_no
  from public.cyberspace_profiles cp
  where cp.user_id = v_user_id
  limit 1;

  if v_user_reg_no is not null and lower(v_user_reg_no) <> lower(v_clean_reg) then
    raise exception 'Your Google account is already linked to CSC ID % (%). Use that MUJ Registration Number.', v_user_csc_id, v_user_reg_no;
  end if;

  select cp.user_id, cp.cyberspace_id
  into v_reg_owner_user_id, v_existing_csc_id
  from public.cyberspace_profiles cp
  where lower(cp.registration_no) = lower(v_clean_reg)
  limit 1;

  if v_reg_owner_user_id is not null and v_reg_owner_user_id <> v_user_id then
    raise exception 'This MUJ Registration Number is already linked to another Google account.';
  end if;

  select cp.user_id
  into v_outlook_owner_user_id
  from public.cyberspace_profiles cp
  where lower(cp.outlook_id) = v_clean_outlook
  limit 1;

  if v_outlook_owner_user_id is not null and v_outlook_owner_user_id <> v_user_id then
    raise exception 'This MUJ Outlook ID is already linked to another participant profile.';
  end if;

  if v_existing_csc_id is null then
    loop
      v_candidate_id := 'CSC-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.cyberspace_id_seq')::text, 4, '0');
      exit when not exists (
        select 1 from public.cyberspace_profiles cp where cp.cyberspace_id = v_candidate_id
      );
    end loop;

    insert into public.cyberspace_profiles (
      cyberspace_id,
      user_id,
      registration_no,
      outlook_id,
      name,
      course,
      year,
      year_label,
      phone_country_code,
      phone,
      email,
      avatar_url
    )
    values (
      v_candidate_id,
      v_user_id,
      v_clean_reg,
      v_clean_outlook,
      v_clean_name,
      v_clean_course,
      p_year,
      p_year_label,
      v_clean_cc,
      v_formatted_phone,
      v_jwt_email,
      v_avatar_url
    )
    on conflict (lower(registration_no)) do update
    set
      user_id = coalesce(public.cyberspace_profiles.user_id, excluded.user_id),
      outlook_id = excluded.outlook_id,
      name = excluded.name,
      course = excluded.course,
      year = excluded.year,
      year_label = excluded.year_label,
      phone_country_code = excluded.phone_country_code,
      phone = excluded.phone,
      email = v_jwt_email,
      avatar_url = coalesce(excluded.avatar_url, public.cyberspace_profiles.avatar_url),
      updated_at = now();
  else
    update public.cyberspace_profiles as cp
    set
      user_id = coalesce(cp.user_id, v_user_id),
      outlook_id = v_clean_outlook,
      name = v_clean_name,
      course = v_clean_course,
      year = p_year,
      year_label = p_year_label,
      phone_country_code = v_clean_cc,
      phone = v_formatted_phone,
      email = v_jwt_email,
      avatar_url = coalesce(v_avatar_url, cp.avatar_url),
      updated_at = now()
    where lower(cp.registration_no) = lower(v_clean_reg);
  end if;

  return query
  select
    cp.id,
    cp.cyberspace_id,
    cp.access_token as profile_token,
    cp.registration_no,
    cp.outlook_id,
    cp.name,
    cp.course,
    cp.year,
    cp.year_label,
    coalesce(cp.phone_country_code, '+91') as phone_country_code,
    cp.phone,
    cp.email,
    cp.avatar_url,
    cp.created_at
  from public.cyberspace_profiles cp
  where cp.user_id = v_user_id
  limit 1;
end;
$$;

revoke all on function public.save_participant_directory_profile(text, text, text, text, integer, text, text, text) from public, anon;
grant execute on function public.save_participant_directory_profile(text, text, text, text, integer, text, text, text) to authenticated;

drop function if exists public.submit_event_registration(uuid, text, text, text, integer, text, text, text, text, text, text, text);
create or replace function public.submit_event_registration(
  p_event_id uuid,
  p_name text,
  p_registration_no text,
  p_course text,
  p_year integer,
  p_year_label text,
  p_email text default null,
  p_phone text default null,
  p_team_invite_code text default null,
  p_team_name text default null,
  p_payment_proof_url text default null,
  p_utr_number text default null,
  p_outlook_id text default null,
  p_phone_country_code text default '+91'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event record;
  v_team record;
  v_team_id uuid;
  v_invite_code text;
  v_is_leader boolean := false;
  v_member_count bigint := 0;
  v_user_id uuid := auth.uid();
  v_jwt_email text := nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '');
  v_avatar_url text := nullif(
    btrim(
      coalesce(
        (select auth.jwt()) -> 'user_metadata' ->> 'avatar_url',
        (select auth.jwt()) -> 'user_metadata' ->> 'picture',
        ''
      )
    ),
    ''
  );
  v_clean_name text := btrim(coalesce(p_name, ''));
  v_clean_reg text := upper(btrim(coalesce(p_registration_no, '')));
  v_clean_course text := btrim(coalesce(p_course, ''));
  v_effective_email text;
  v_clean_cc text := coalesce(nullif(btrim(coalesce(p_phone_country_code, '')), ''), '+91');
  v_national_digits text := regexp_replace(btrim(coalesce(p_phone, '')), '\D', '', 'g');
  v_cc_digits text;
  v_formatted_phone text;
  v_all_phone_digits text;
  v_clean_outlook text;
  v_first_name text;
  v_reg_alnum text;
  v_expected_outlook text;
  v_clean_utr text := upper(regexp_replace(btrim(coalesce(p_utr_number, '')), '\s+', '', 'g'));
  v_clean_proof text := nullif(btrim(coalesce(p_payment_proof_url, '')), '');
  v_clean_team_name text := btrim(coalesce(p_team_name, ''));
  v_clean_invite text := upper(btrim(coalesce(p_team_invite_code, '')));
  v_user_csc_id text;
  v_user_reg_no text;
  v_existing_outlook text;
  v_reg_owner_user_id uuid;
  v_outlook_owner_user_id uuid;
  v_cyberspace_id text;
  v_profile_token uuid;
  v_candidate_id text;
  v_checkin_code text;
  v_reg_id uuid;
begin
  if v_user_id is null or v_jwt_email is null then
    raise exception 'Please sign in with Google before registering for an event.';
  end if;

  v_effective_email := v_jwt_email;

  if v_clean_name = '' or v_clean_reg = '' or v_clean_course = '' then
    raise exception 'Name, registration number, and branch are required.';
  end if;

  if p_year < 1 or p_year > 6 then
    raise exception 'Academic year must be between 1 and 6.';
  end if;

  select cp.cyberspace_id, cp.registration_no, cp.outlook_id
  into v_user_csc_id, v_user_reg_no, v_existing_outlook
  from public.cyberspace_profiles cp
  where cp.user_id = v_user_id
  limit 1;

  if v_user_reg_no is not null and lower(v_user_reg_no) <> lower(v_clean_reg) then
    raise exception 'Your Google account is already linked to CSC ID % (%). Use that MUJ Registration Number.', v_user_csc_id, v_user_reg_no;
  end if;

  v_clean_outlook := lower(btrim(coalesce(nullif(p_outlook_id, ''), v_existing_outlook, '')));
  v_first_name := lower(regexp_replace(split_part(regexp_replace(v_clean_name, '\s+', ' ', 'g'), ' ', 1), '[^a-zA-Z0-9]', '', 'g'));
  v_reg_alnum := lower(regexp_replace(v_clean_reg, '[^a-zA-Z0-9]', '', 'g'));
  v_expected_outlook := v_first_name || '.' || v_reg_alnum || '@muj.manipal.edu';

  if v_first_name = '' or v_reg_alnum = '' or v_clean_outlook <> v_expected_outlook then
    raise exception 'MUJ Outlook ID does not match your Name or MUJ Registration Number.';
  end if;

  if v_clean_cc <> 'OTHER' then
    v_cc_digits := regexp_replace(v_clean_cc, '\D', '', 'g');
    if v_cc_digits <> '' and btrim(coalesce(p_phone, '')) like ('+' || v_cc_digits || '%') then
      v_national_digits := substr(v_national_digits, length(v_cc_digits) + 1);
    elsif v_clean_cc = '+91' and length(v_national_digits) = 12 and v_national_digits like '91%' then
      v_national_digits := substr(v_national_digits, 3);
    end if;
  end if;

  if v_clean_cc = '+91' then
    if length(v_national_digits) <> 10 then
      raise exception 'Indian mobile number (+91) must be exactly 10 digits.';
    end if;
    v_formatted_phone := '+91 ' || v_national_digits;
  else
    if length(v_national_digits) < 6 or length(v_national_digits) > 15 then
      raise exception 'Enter a valid mobile number (6 to 15 digits) for the selected country.';
    end if;
    if v_clean_cc = 'OTHER' then
      v_formatted_phone := '+' || v_national_digits;
    else
      v_formatted_phone := v_clean_cc || ' ' || v_national_digits;
    end if;
  end if;

  v_all_phone_digits := regexp_replace(v_formatted_phone, '\D', '', 'g');

  select cp.user_id, cp.cyberspace_id, cp.access_token
  into v_reg_owner_user_id, v_cyberspace_id, v_profile_token
  from public.cyberspace_profiles cp
  where lower(cp.registration_no) = lower(v_clean_reg)
  limit 1;

  if v_reg_owner_user_id is not null and v_reg_owner_user_id <> v_user_id then
    raise exception 'This MUJ Registration Number is already linked to another Google account.';
  end if;

  select cp.user_id
  into v_outlook_owner_user_id
  from public.cyberspace_profiles cp
  where lower(cp.outlook_id) = v_clean_outlook
  limit 1;

  if v_outlook_owner_user_id is not null and v_outlook_owner_user_id <> v_user_id then
    raise exception 'This MUJ Outlook ID is already linked to another participant profile.';
  end if;

  select
    e.id,
    e.title,
    e.registration_live,
    coalesce(e.is_paid, false) as is_paid,
    coalesce(e.is_team_event, false) as is_team_event,
    greatest(coalesce(e.max_team_size, 1), 1) as max_team_size,
    nullif(btrim(coalesce(e.whatsapp_group_link, '')), '') as whatsapp_group_link
  into v_event
  from public.events e
  where e.id = p_event_id;

  if not found then
    raise exception 'Event not found.';
  end if;

  if not v_event.registration_live then
    raise exception 'Registrations are currently closed for this event.';
  end if;

  if exists (
    select 1
    from public.event_registrations r
    where r.event_id = p_event_id
      and (
        lower(r.registration_no) = lower(v_clean_reg)
        or r.user_id = v_user_id
        or lower(coalesce(r.outlook_id, '')) = v_clean_outlook
        or (
          length(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g')) >= 6
          and regexp_replace(coalesce(r.phone, ''), '\D', '', 'g') = v_all_phone_digits
        )
        or (
          v_clean_cc = '+91'
          and length(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g')) >= 10
          and right(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g'), 10) = v_national_digits
        )
        or lower(coalesce(r.email, '')) = lower(v_effective_email)
      )
  ) then
    raise exception 'You have already registered for this event. Only one registration per person is allowed.';
  end if;

  if v_event.is_team_event then
    if v_clean_invite <> '' then
      select *
      into v_team
      from public.event_teams t
      where t.event_id = p_event_id
        and upper(t.invite_code) = v_clean_invite
      for update;

      if not found then
        raise exception 'Invalid team invite link for this event.';
      end if;

      select count(*)
      into v_member_count
      from public.event_registrations r
      where r.team_id = v_team.id;

      if v_member_count >= v_team.max_size then
        raise exception 'This team is already full.';
      end if;

      v_team_id := v_team.id;
      v_invite_code := v_team.invite_code;
      v_clean_team_name := v_team.team_name;
      v_is_leader := false;
      v_clean_utr := null;
      v_clean_proof := null;
    else
      if v_clean_team_name = '' then
        raise exception 'Team name is required for team leader registration.';
      end if;

      if v_event.is_paid then
        if v_clean_utr = '' or v_clean_proof is null then
          raise exception 'Payment screenshot and UTR / Transaction ID are required for paid events.';
        end if;

        if exists (
          select 1
          from public.event_registrations r
          where r.event_id = p_event_id
            and lower(r.utr_number) = lower(v_clean_utr)
        ) or exists (
          select 1
          from public.event_teams t
          where t.event_id = p_event_id
            and lower(t.utr_number) = lower(v_clean_utr)
        ) then
          raise exception 'This UTR / Transaction ID has already been used for this event.';
        end if;
      end if;

      loop
        v_invite_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
        exit when not exists (
          select 1 from public.event_teams t where t.invite_code = v_invite_code
        );
      end loop;

      insert into public.event_teams (
        event_id,
        invite_code,
        team_name,
        leader_name,
        leader_reg_no,
        max_size,
        payment_proof_url,
        utr_number
      )
      values (
        p_event_id,
        v_invite_code,
        v_clean_team_name,
        v_clean_name,
        v_clean_reg,
        v_event.max_team_size,
        v_clean_proof,
        nullif(v_clean_utr, '')
      )
      returning id into v_team_id;

      v_is_leader := true;
    end if;
  else
    if v_event.is_paid then
      if v_clean_utr = '' or v_clean_proof is null then
        raise exception 'Payment screenshot and UTR / Transaction ID are required for paid events.';
      end if;

      if exists (
        select 1
        from public.event_registrations r
        where r.event_id = p_event_id
          and lower(r.utr_number) = lower(v_clean_utr)
      ) then
        raise exception 'This UTR / Transaction ID has already been used for this event.';
      end if;
    end if;
  end if;

  if v_cyberspace_id is null then
    loop
      v_candidate_id := 'CSC-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.cyberspace_id_seq')::text, 4, '0');
      exit when not exists (
        select 1 from public.cyberspace_profiles cp where cp.cyberspace_id = v_candidate_id
      );
    end loop;

    insert into public.cyberspace_profiles (
      cyberspace_id,
      user_id,
      registration_no,
      outlook_id,
      name,
      course,
      year,
      year_label,
      phone_country_code,
      phone,
      email,
      avatar_url
    )
    values (
      v_candidate_id,
      v_user_id,
      v_clean_reg,
      v_clean_outlook,
      v_clean_name,
      v_clean_course,
      p_year,
      p_year_label,
      v_clean_cc,
      v_formatted_phone,
      v_effective_email,
      v_avatar_url
    )
    on conflict (lower(registration_no)) do update
    set
      user_id = coalesce(public.cyberspace_profiles.user_id, excluded.user_id),
      outlook_id = excluded.outlook_id,
      name = excluded.name,
      course = excluded.course,
      year = excluded.year,
      year_label = excluded.year_label,
      phone_country_code = excluded.phone_country_code,
      phone = excluded.phone,
      email = v_effective_email,
      avatar_url = coalesce(excluded.avatar_url, public.cyberspace_profiles.avatar_url),
      updated_at = now()
    returning cyberspace_id, access_token into v_cyberspace_id, v_profile_token;
  else
    update public.cyberspace_profiles as cp
    set
      user_id = coalesce(cp.user_id, v_user_id),
      outlook_id = v_clean_outlook,
      name = v_clean_name,
      course = v_clean_course,
      year = p_year,
      year_label = p_year_label,
      phone_country_code = v_clean_cc,
      phone = v_formatted_phone,
      email = v_effective_email,
      avatar_url = coalesce(v_avatar_url, cp.avatar_url),
      updated_at = now()
    where lower(cp.registration_no) = lower(v_clean_reg)
    returning cp.access_token into v_profile_token;
  end if;

  loop
    v_checkin_code := 'CSC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    exit when not exists (
      select 1 from public.event_registrations r where upper(r.checkin_code) = v_checkin_code
    );
  end loop;

  insert into public.event_registrations (
    event_id,
    team_id,
    is_team_leader,
    user_id,
    cyberspace_id,
    checkin_code,
    name,
    registration_no,
    outlook_id,
    course,
    year,
    year_label,
    email,
    phone_country_code,
    phone,
    payment_proof_url,
    utr_number
  )
  values (
    p_event_id,
    v_team_id,
    v_is_leader,
    v_user_id,
    v_cyberspace_id,
    v_checkin_code,
    v_clean_name,
    v_clean_reg,
    v_clean_outlook,
    v_clean_course,
    p_year,
    p_year_label,
    v_effective_email,
    v_clean_cc,
    v_formatted_phone,
    v_clean_proof,
    nullif(v_clean_utr, '')
  )
  returning id into v_reg_id;

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'cyberspace_id', v_cyberspace_id,
    'profile_token', v_profile_token,
    'checkin_code', v_checkin_code,
    'team_id', v_team_id,
    'invite_code', v_invite_code,
    'team_name', nullif(v_clean_team_name, ''),
    'is_team_leader', v_is_leader,
    'max_team_size', v_event.max_team_size,
    'whatsapp_group_link', case when not v_event.is_paid then v_event.whatsapp_group_link else null end
  );
end;
$$;

revoke all on function public.submit_event_registration(uuid, text, text, text, integer, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.submit_event_registration(uuid, text, text, text, integer, text, text, text, text, text, text, text, text, text) to authenticated;
