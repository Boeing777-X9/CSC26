alter table public.events
  add column if not exists whatsapp_group_link text;

alter table public.event_registrations
  add column if not exists cyberspace_id text,
  add column if not exists user_id uuid;

create index if not exists event_registrations_cyberspace_id_idx
  on public.event_registrations (cyberspace_id)
  where cyberspace_id is not null;

create index if not exists event_registrations_user_id_idx
  on public.event_registrations (user_id)
  where user_id is not null;

create sequence if not exists public.cyberspace_id_seq
  start with 1
  increment by 1
  minvalue 1;

create table if not exists public.cyberspace_profiles
(
  id uuid primary key default gen_random_uuid(),
  cyberspace_id text not null unique,
  access_token uuid not null default gen_random_uuid(),
  user_id uuid,
  registration_no text not null,
  name text not null,
  course text not null,
  year integer not null check (year >= 1 and year <= 6),
  year_label text not null,
  phone text not null,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cyberspace_profiles
  add column if not exists access_token uuid not null default gen_random_uuid(),
  add column if not exists user_id uuid;

create unique index if not exists cyberspace_profiles_reg_no_uidx
  on public.cyberspace_profiles (lower(registration_no));

create unique index if not exists cyberspace_profiles_access_token_uidx
  on public.cyberspace_profiles (access_token);

create index if not exists cyberspace_profiles_user_id_idx
  on public.cyberspace_profiles (user_id)
  where user_id is not null;

alter table public.cyberspace_profiles enable row level security;

revoke all on table public.cyberspace_profiles from public, anon;
grant select, update on table public.cyberspace_profiles to authenticated;

drop policy if exists "Admins can view cyberspace profiles" on public.cyberspace_profiles;
create policy "Admins can view cyberspace profiles"
  on public.cyberspace_profiles
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admins
      where lower(admins.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
    )
  );

drop policy if exists "Admins can update cyberspace profiles" on public.cyberspace_profiles;
create policy "Admins can update cyberspace profiles"
  on public.cyberspace_profiles
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins
      where lower(admins.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
    )
  )
  with check (
    exists (
      select 1 from public.admins
      where lower(admins.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
    )
  );

do $$
declare
  v_row record;
  v_cyberspace_id text;
begin
  for v_row in
    select distinct on (lower(r.registration_no))
      r.registration_no,
      r.name,
      r.course,
      r.year,
      r.year_label,
      coalesce(nullif(btrim(r.phone), ''), 'Not provided') as phone,
      r.email,
      r.created_at
    from public.event_registrations r
    where r.cyberspace_id is null
    order by lower(r.registration_no), r.created_at asc
  loop
    select cp.cyberspace_id
    into v_cyberspace_id
    from public.cyberspace_profiles cp
    where lower(cp.registration_no) = lower(v_row.registration_no)
    limit 1;

    if v_cyberspace_id is null then
      loop
        v_cyberspace_id := 'CSC-' || to_char(coalesce(v_row.created_at, now()), 'YY') || '-' || lpad(nextval('public.cyberspace_id_seq')::text, 4, '0');
        exit when not exists (
          select 1 from public.cyberspace_profiles cp where cp.cyberspace_id = v_cyberspace_id
        );
      end loop;

      insert into public.cyberspace_profiles (
        cyberspace_id,
        registration_no,
        name,
        course,
        year,
        year_label,
        phone,
        email,
        created_at
      )
      values (
        v_cyberspace_id,
        upper(btrim(v_row.registration_no)),
        v_row.name,
        v_row.course,
        v_row.year,
        v_row.year_label,
        v_row.phone,
        v_row.email,
        coalesce(v_row.created_at, now())
      );
    end if;

    update public.event_registrations r
    set cyberspace_id = v_cyberspace_id
    where lower(r.registration_no) = lower(v_row.registration_no)
      and r.cyberspace_id is null;
  end loop;
end;
$$;

drop function if exists public.lookup_cyberspace_id(text, text);
create or replace function public.lookup_cyberspace_id(
  p_registration_no text,
  p_phone text
)
returns table (
  cyberspace_id text,
  profile_token uuid,
  name text,
  registration_no text,
  course text,
  year_label text,
  email text,
  phone text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(v_digits) < 10 then
    return;
  end if;

  if v_user_id is not null then
    update public.cyberspace_profiles cp
    set user_id = coalesce(cp.user_id, v_user_id)
    where lower(cp.registration_no) = lower(btrim(coalesce(p_registration_no, '')))
      and right(regexp_replace(coalesce(cp.phone, ''), '\D', '', 'g'), 10) = right(v_digits, 10);
  end if;

  return query
  select
    cp.cyberspace_id,
    cp.access_token as profile_token,
    cp.name,
    cp.registration_no,
    cp.course,
    cp.year_label,
    cp.email,
    cp.phone
  from public.cyberspace_profiles cp
  where lower(cp.registration_no) = lower(btrim(coalesce(p_registration_no, '')))
    and right(regexp_replace(coalesce(cp.phone, ''), '\D', '', 'g'), 10) = right(v_digits, 10)
  limit 1;
end;
$$;

revoke all on function public.lookup_cyberspace_id(text, text) from public;
grant execute on function public.lookup_cyberspace_id(text, text) to anon, authenticated;

create or replace function public.get_my_registered_events(
  p_profile_token uuid default null
)
returns table (
  registration_id uuid,
  event_id uuid,
  cyberspace_id text,
  profile_token uuid,
  participant_name text,
  registration_no text,
  course text,
  year_label text,
  phone text,
  email text,
  registered_at timestamptz,
  event_title text,
  event_date text,
  event_time text,
  event_venue text,
  event_image_url text,
  event_is_paid boolean,
  event_ticket_price integer,
  event_is_team_event boolean,
  whatsapp_group_link text,
  team_id uuid,
  team_name text,
  invite_code text,
  is_team_leader boolean,
  payment_verified boolean,
  utr_number text
)
language sql
security definer
set search_path = ''
as $$
  with viewer_identity as (
    select
      auth.uid() as uid,
      nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '') as jwt_email,
      (
        select m.registration_no
        from public.members m
        where auth.uid() is not null
          and (
            m.user_id = auth.uid()
            or lower(coalesce(m.gmail, '')) = nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '')
            or lower(coalesce(m.outlook_id, '')) = nullif(lower(btrim(coalesce((select auth.jwt()) ->> 'email', ''))), '')
          )
        limit 1
      ) as member_reg_no,
      (
        select cp.cyberspace_id
        from public.cyberspace_profiles cp
        where p_profile_token is not null
          and cp.access_token = p_profile_token
        limit 1
      ) as token_cyberspace_id,
      (
        select cp.registration_no
        from public.cyberspace_profiles cp
        where p_profile_token is not null
          and cp.access_token = p_profile_token
        limit 1
      ) as token_reg_no
  )
  select
    r.id as registration_id,
    r.event_id,
    r.cyberspace_id,
    cp.access_token as profile_token,
    r.name as participant_name,
    r.registration_no,
    r.course,
    r.year_label,
    r.phone,
    r.email,
    r.created_at as registered_at,
    e.title as event_title,
    e.date as event_date,
    e.time as event_time,
    e.venue as event_venue,
    coalesce(e.image_url, e.image) as event_image_url,
    coalesce(e.is_paid, false) as event_is_paid,
    coalesce(e.ticket_price, 0) as event_ticket_price,
    coalesce(e.is_team_event, false) as event_is_team_event,
    case
      when not coalesce(e.is_paid, false) then nullif(btrim(coalesce(e.whatsapp_group_link, '')), '')
      else null
    end as whatsapp_group_link,
    r.team_id,
    t.team_name,
    t.invite_code,
    r.is_team_leader,
    coalesce(t.payment_verified, false) as payment_verified,
    coalesce(r.utr_number, t.utr_number) as utr_number
  from public.event_registrations r
  join public.events e on e.id = r.event_id
  cross join viewer_identity vi
  left join public.event_teams t on t.id = r.team_id
  left join public.cyberspace_profiles cp on lower(cp.registration_no) = lower(r.registration_no)
  where (
    (vi.uid is not null and (
      r.user_id = vi.uid
      or (vi.jwt_email is not null and lower(coalesce(r.email, '')) = vi.jwt_email)
      or (vi.member_reg_no is not null and lower(r.registration_no) = lower(vi.member_reg_no))
      or (cp.user_id = vi.uid)
    ))
    or (
      p_profile_token is not null
      and (
        (vi.token_cyberspace_id is not null and r.cyberspace_id = vi.token_cyberspace_id)
        or (vi.token_reg_no is not null and lower(r.registration_no) = lower(vi.token_reg_no))
      )
    )
  )
  order by r.created_at desc;
$$;

revoke all on function public.get_my_registered_events(uuid) from public;
grant execute on function public.get_my_registered_events(uuid) to anon, authenticated;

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
  p_utr_number text default null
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
  v_clean_name text := btrim(coalesce(p_name, ''));
  v_clean_reg text := upper(btrim(coalesce(p_registration_no, '')));
  v_clean_course text := btrim(coalesce(p_course, ''));
  v_clean_email text := nullif(btrim(coalesce(p_email, '')), '');
  v_effective_email text := coalesce(nullif(btrim(coalesce(p_email, '')), ''), v_jwt_email);
  v_clean_phone text := btrim(coalesce(p_phone, ''));
  v_phone_digits text := regexp_replace(btrim(coalesce(p_phone, '')), '\D', '', 'g');
  v_clean_utr text := upper(regexp_replace(btrim(coalesce(p_utr_number, '')), '\s+', '', 'g'));
  v_clean_proof text := nullif(btrim(coalesce(p_payment_proof_url, '')), '');
  v_clean_team_name text := btrim(coalesce(p_team_name, ''));
  v_clean_invite text := upper(btrim(coalesce(p_team_invite_code, '')));
  v_cyberspace_id text;
  v_profile_token uuid;
  v_candidate_id text;
  v_reg_id uuid;
begin
  if v_clean_name = '' or v_clean_reg = '' or v_clean_course = '' then
    raise exception 'Name, registration number, and course are required.';
  end if;

  if length(v_phone_digits) < 10 or length(v_phone_digits) > 15 then
    raise exception 'A valid 10-digit Phone / WhatsApp number is required.';
  end if;

  if p_year < 1 or p_year > 6 then
    raise exception 'Academic year must be between 1 and 6.';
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
        or (v_user_id is not null and r.user_id = v_user_id)
        or (
          length(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g')) >= 10
          and right(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g'), 10) = right(v_phone_digits, 10)
        )
        or (
          v_effective_email is not null
          and lower(coalesce(r.email, '')) = lower(v_effective_email)
        )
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

  select cp.cyberspace_id, cp.access_token
  into v_cyberspace_id, v_profile_token
  from public.cyberspace_profiles cp
  where lower(cp.registration_no) = lower(v_clean_reg)
  limit 1;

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
      name,
      course,
      year,
      year_label,
      phone,
      email
    )
    values (
      v_candidate_id,
      v_user_id,
      v_clean_reg,
      v_clean_name,
      v_clean_course,
      p_year,
      p_year_label,
      v_clean_phone,
      v_effective_email
    )
    on conflict (lower(registration_no)) do update
    set
      user_id = coalesce(public.cyberspace_profiles.user_id, excluded.user_id),
      name = excluded.name,
      course = excluded.course,
      year = excluded.year,
      year_label = excluded.year_label,
      phone = excluded.phone,
      email = coalesce(excluded.email, public.cyberspace_profiles.email),
      updated_at = now()
    returning cyberspace_id, access_token into v_cyberspace_id, v_profile_token;
  else
    update public.cyberspace_profiles
    set
      user_id = coalesce(user_id, v_user_id),
      name = v_clean_name,
      course = v_clean_course,
      year = p_year,
      year_label = p_year_label,
      phone = v_clean_phone,
      email = coalesce(v_effective_email, email),
      updated_at = now()
    where lower(registration_no) = lower(v_clean_reg)
    returning access_token into v_profile_token;
  end if;

  insert into public.event_registrations (
    event_id,
    team_id,
    is_team_leader,
    user_id,
    cyberspace_id,
    name,
    registration_no,
    course,
    year,
    year_label,
    email,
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
    v_clean_name,
    v_clean_reg,
    v_clean_course,
    p_year,
    p_year_label,
    v_effective_email,
    v_clean_phone,
    v_clean_proof,
    nullif(v_clean_utr, '')
  )
  returning id into v_reg_id;

  return jsonb_build_object(
    'registration_id', v_reg_id,
    'cyberspace_id', v_cyberspace_id,
    'profile_token', v_profile_token,
    'team_id', v_team_id,
    'invite_code', v_invite_code,
    'team_name', nullif(v_clean_team_name, ''),
    'is_team_leader', v_is_leader,
    'max_team_size', v_event.max_team_size,
    'whatsapp_group_link', case when not v_event.is_paid then v_event.whatsapp_group_link else null end
  );
end;
$$;

revoke all on function public.submit_event_registration(uuid, text, text, text, integer, text, text, text, text, text, text, text) from public;
grant execute on function public.submit_event_registration(uuid, text, text, text, integer, text, text, text, text, text, text, text) to anon, authenticated;
