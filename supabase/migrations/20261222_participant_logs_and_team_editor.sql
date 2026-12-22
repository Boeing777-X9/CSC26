alter table public.members
  add column if not exists display_order integer;

create index if not exists members_display_order_idx
  on public.members (status, position, display_order, name);

drop trigger if exists audit_cyberspace_profiles_changes on public.cyberspace_profiles;
create trigger audit_cyberspace_profiles_changes
  after insert or update or delete on public.cyberspace_profiles
  for each row execute function public.record_audit_log();

drop function if exists public.get_public_team_roster();

create function public.get_public_team_roster()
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
  timeline jsonb,
  display_order integer
)
language sql
security definer
set search_path to ''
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
    m.timeline,
    m.display_order
  from public.members m
  order by m.status asc, m.position desc, m.display_order asc nulls last, m.name asc;
$$;

grant execute on function public.get_public_team_roster() to anon, authenticated;
