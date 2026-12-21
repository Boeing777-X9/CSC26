alter table public.admins
  add column if not exists is_super_admin boolean not null default false,
  add column if not exists allowed_pages text[] not null default array[]::text[];

update public.admins
set
  is_super_admin = true,
  allowed_pages = array['events', 'certificates', 'registrations', 'checkin', 'socials', 'audit', 'access']::text[]
where lower(email) in (
  'mohammedfaisal.twf@gmail.com',
  'rudrapratapsinghc83@gmail.com'
);

create unique index if not exists admins_email_lower_uidx
  on public.admins (lower(email));

grant select, insert, update, delete on table public.admins to authenticated;

drop policy if exists "Super admins can insert admins" on public.admins;
create policy "Super admins can insert admins"
  on public.admins
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and a.is_super_admin = true
    )
  );

drop policy if exists "Super admins can update admins" on public.admins;
create policy "Super admins can update admins"
  on public.admins
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and a.is_super_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and a.is_super_admin = true
    )
  );

drop policy if exists "Super admins can delete admins" on public.admins;
create policy "Super admins can delete admins"
  on public.admins
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and a.is_super_admin = true
    )
  );
