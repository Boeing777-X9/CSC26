import type { SupabaseClient } from "@supabase/supabase-js";
import type { TimelineEntry } from "@/data/publicTeam";
import type { MemberRecord } from "@/types/member";

interface MemberRow
{
  user_id: string | null;
  name: string;
  position: "EC" | "CC";
  team: string;
  post: string;
  status: "active" | "resigned";
  resigned_at: string | null;
  dob: string | null;
  branch_course: string | null;
  outlook_id: string | null;
  registration_no: string | null;
  gmail: string | null;
  previous_jwt: string | null;
  previous_cc: string | null;
  member_since: string;
  linkedin: string | null;
  instagram: string | null;
  github: string | null;
  quote: string | null;
  photo: string | null;
  timeline: unknown;
}

const MEMBER_SELECT_COLUMNS =
  "user_id, name, position, team, post, status, resigned_at, dob, branch_course, outlook_id, registration_no, gmail, previous_jwt, previous_cc, member_since, linkedin, instagram, github, quote, photo, timeline";

function mapRowToMemberRecord(row: MemberRow): MemberRecord
{
  return (
  {
    userId: row.user_id ?? undefined,
    name: row.name,
    position: row.position,
    team: row.team,
    post: row.post,
    status: row.status,
    resignedAt: row.resigned_at ?? undefined,
    dob: row.dob ?? undefined,
    branchCourse: row.branch_course ?? undefined,
    outlookId: row.outlook_id ?? undefined,
    registrationNo: row.registration_no ?? undefined,
    gmail: row.gmail ?? undefined,
    previousJwt: row.previous_jwt ?? undefined,
    previousCc: row.previous_cc ?? undefined,
    memberSince: row.member_since,
    linkedin: row.linkedin ?? undefined,
    instagram: row.instagram ?? undefined,
    github: row.github ?? undefined,
    quote: row.quote ?? undefined,
    photo: row.photo ?? undefined,
    timeline: Array.isArray(row.timeline) ? (row.timeline as TimelineEntry[]) : []
  });
}

export async function hasAccessibleMemberRow(supabase: SupabaseClient): Promise<boolean>
{
  const { data } = await supabase
    .from("members")
    .select("id")
    .limit(1);

  return Boolean(data && data.length > 0);
}

export async function listAccessibleMembers(supabase: SupabaseClient): Promise<MemberRecord[]>
{
  const { data } = await supabase
    .from("members")
    .select(MEMBER_SELECT_COLUMNS)
    .order("status", { ascending: true })
    .order("position", { ascending: false })
    .order("name", { ascending: true });

  return ((data ?? []) as MemberRow[]).map(mapRowToMemberRecord);
}
