import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { TimelineEntry } from "@/data/publicTeam";
import type { MemberPreviewOption, MemberRecord } from "@/types/member";
import MemberProfileView from "@/components/member/MemberProfileView";

export const dynamic = "force-dynamic";

interface MemberPageProps
{
  searchParams:
  {
    view?: string;
  };
}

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

export default async function MemberPage({ searchParams }: MemberPageProps)
{
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user)
  {
    redirect("/login?next=/member");
  }

  const userEmail = user.email ?? "";
  const normalizedEmail = userEmail.trim().toLowerCase();
  const googleName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    userEmail.split("@")[0] ||
    "Member";
  const googleAvatar =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined);

  let isAdmin = false;
  if (userEmail)
  {
    const { data: adminRow } = await supabase
      .from("admins")
      .select("email")
      .ilike("email", userEmail.trim())
      .maybeSingle();
    isAdmin = Boolean(adminRow);
  }

  const { data: memberRows } = await supabase
    .from("members")
    .select(MEMBER_SELECT_COLUMNS)
    .order("status", { ascending: true })
    .order("position", { ascending: false })
    .order("name", { ascending: true });

  const members = ((memberRows ?? []) as MemberRow[]).map(mapRowToMemberRecord);
  const requestedView = searchParams?.view?.trim().toLowerCase();

  const requestedPreview =
    isAdmin && requestedView
      ? members.find((entry) => entry.name.trim().toLowerCase() === requestedView) ?? null
      : null;

  const ownMember =
    members.find(
      (entry) =>
        entry.userId === user.id ||
        entry.gmail?.trim().toLowerCase() === normalizedEmail ||
        entry.outlookId?.trim().toLowerCase() === normalizedEmail
    ) ?? null;

  const member = requestedPreview ?? ownMember;
  if (!member && !isAdmin)
  {
    redirect("/login?error=unauthorized-member");
  }

  const previewOptions: MemberPreviewOption[] = isAdmin
    ? members.map((entry) => (
      {
        name: entry.name,
        post: entry.post,
        status: entry.status,
        resignedAt: entry.resignedAt
      }))
    : [];

  return (
    <MemberProfileView
      key={member?.name ?? userEmail}
      userEmail={userEmail}
      googleName={googleName}
      googleAvatar={googleAvatar}
      member={member}
      isAdmin={isAdmin}
      isPreview={Boolean(requestedPreview)}
      previewOptions={previewOptions}
    />
  );
}
