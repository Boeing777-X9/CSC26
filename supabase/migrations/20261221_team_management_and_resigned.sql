alter table public.admins
  add column if not exists is_super_admin boolean not null default false,
  add column if not exists allowed_pages text[] not null default array[]::text[];

grant select, insert, update, delete on table public.members to authenticated;

drop policy if exists "Super admins can insert members" on public.members;
create policy "Super admins can insert members"
  on public.members
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and (
          a.is_super_admin = true
          or lower(a.email) in ('mohammedfaisal.twf@gmail.com', 'rudrapratapsinghc83@gmail.com')
        )
    )
  );

drop policy if exists "Super admins can update members" on public.members;
create policy "Super admins can update members"
  on public.members
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and (
          a.is_super_admin = true
          or lower(a.email) in ('mohammedfaisal.twf@gmail.com', 'rudrapratapsinghc83@gmail.com')
        )
    )
  )
  with check (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and (
          a.is_super_admin = true
          or lower(a.email) in ('mohammedfaisal.twf@gmail.com', 'rudrapratapsinghc83@gmail.com')
        )
    )
  );

drop policy if exists "Super admins can delete members" on public.members;
create policy "Super admins can delete members"
  on public.members
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admins a
      where lower(a.email) = lower(nullif((select auth.jwt()) ->> 'email', ''))
        and (
          a.is_super_admin = true
          or lower(a.email) in ('mohammedfaisal.twf@gmail.com', 'rudrapratapsinghc83@gmail.com')
        )
    )
  );

create or replace function public.get_public_team_roster()
returns table (
  id uuid,
  name text,
  "position" text,
  team text,
  post text,
  status text,
  resigned_at text,
  member_since text,
  linkedin text,
  instagram text,
  github text,
  quote text,
  photo text,
  timeline jsonb
)
language sql
security definer
set search_path = ''
as $$
  select
    m.id,
    m.name,
    m.position,
    m.team,
    m.post,
    m.status,
    m.resigned_at,
    m.member_since,
    m.linkedin,
    m.instagram,
    m.github,
    m.quote,
    m.photo,
    m.timeline
  from public.members m
  order by m.status asc, m.position desc, m.name asc;
$$;

revoke all on function public.get_public_team_roster() from public;
grant execute on function public.get_public_team_roster() to anon, authenticated;
