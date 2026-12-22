import type { SupabaseClient } from "@supabase/supabase-js";
import type { TimelineEntry } from "@/data/publicTeam";
import type { MemberRecord } from "@/types/member";

interface MemberRow
{
  id?: string;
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
  display_order: number | null;
  timeline: unknown;
}

export interface AdminMemberRecord extends MemberRecord
{
  id: string;
}

export interface PublicRosterMember
{
  id: string;
  name: string;
  position: "EC" | "CC";
  team: string;
  post: string;
  status: "active" | "resigned";
  resigned_at: string | null;
  member_since: string;
  linkedin: string | null;
  instagram: string | null;
  github: string | null;
  quote: string | null;
  photo: string | null;
  display_order: number | null;
  timeline: TimelineEntry[];
}

export interface CreateTeamMemberInput
{
  name: string;
  position: "EC" | "CC";
  team: string;
  post: string;
  memberSince: string;
  displayOrder?: number | null;
  gmail?: string | null;
  outlookId?: string | null;
  registrationNo?: string | null;
  branchCourse?: string | null;
  dob?: string | null;
  linkedin?: string | null;
  instagram?: string | null;
  github?: string | null;
  quote?: string | null;
  photo?: string | null;
}

export interface UpdateTeamMemberInput
{
  name: string;
  position: "EC" | "CC";
  team: string;
  post: string;
  memberSince: string;
  displayOrder: number | null;
  gmail?: string | null;
  outlookId?: string | null;
  registrationNo?: string | null;
  branchCourse?: string | null;
  dob?: string | null;
  linkedin?: string | null;
  instagram?: string | null;
  github?: string | null;
  quote?: string | null;
  photo?: string | null;
}

const MEMBER_SELECT_COLUMNS =
  "id, user_id, name, position, team, post, status, resigned_at, dob, branch_course, outlook_id, registration_no, gmail, previous_jwt, previous_cc, member_since, linkedin, instagram, github, quote, photo, display_order, timeline";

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
    displayOrder: row.display_order ?? null,
    timeline: Array.isArray(row.timeline) ? (row.timeline as TimelineEntry[]) : []
  });
}

const SHORT_MONTHS =
[
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const FULL_MONTHS =
[
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export function formatShortMonthYear(monthInput: string): string
{
  const match = monthInput.match(/^(\d{4})-(\d{2})$/);
  if (!match)
  {
    return monthInput;
  }
  const year = match[1];
  const idx = Number.parseInt(match[2], 10) - 1;
  return `${SHORT_MONTHS[idx] ?? SHORT_MONTHS[0]} ${year}`;
}

export function formatFullMonthYear(monthInput: string): string
{
  const match = monthInput.match(/^(\d{4})-(\d{2})$/);
  if (!match)
  {
    return monthInput;
  }
  const year = match[1];
  const idx = Number.parseInt(match[2], 10) - 1;
  return `${FULL_MONTHS[idx] ?? FULL_MONTHS[0]} ${year}`;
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

export async function listAdminTeamMembers(supabase: SupabaseClient): Promise<AdminMemberRecord[]>
{
  const { data } = await supabase
    .from("members")
    .select(MEMBER_SELECT_COLUMNS)
    .order("status", { ascending: true })
    .order("position", { ascending: false })
    .order("display_order", { ascending: true, nullsFirst: false })
    .order("name", { ascending: true });

  return ((data ?? []) as MemberRow[]).map((row) => (
  {
    ...mapRowToMemberRecord(row),
    id: row.id ?? row.name
  }));
}

export async function getPublicTeamRoster(
  supabase: SupabaseClient
): Promise<{ data: PublicRosterMember[]; error: string | null }>
{
  const { data, error } = await supabase.rpc("get_public_team_roster");
  if (error)
  {
    return { data: [], error: error.message };
  }

  const rows = ((data ?? []) as Record<string, unknown>[]).map((row) => (
  {
    id: String(row.id ?? row.name ?? ""),
    name: String(row.name ?? ""),
    position: (row.position === "EC" ? "EC" : "CC") as "EC" | "CC",
    team: String(row.team ?? ""),
    post: String(row.post ?? ""),
    status: (row.status === "resigned" ? "resigned" : "active") as "active" | "resigned",
    resigned_at: typeof row.resigned_at === "string" ? row.resigned_at : null,
    member_since: String(row.member_since ?? ""),
    linkedin: typeof row.linkedin === "string" ? row.linkedin : null,
    instagram: typeof row.instagram === "string" ? row.instagram : null,
    github: typeof row.github === "string" ? row.github : null,
    quote: typeof row.quote === "string" ? row.quote : null,
    photo: typeof row.photo === "string" ? row.photo : null,
    display_order: typeof row.display_order === "number" ? row.display_order : null,
    timeline: Array.isArray(row.timeline) ? (row.timeline as TimelineEntry[]) : []
  }));

  return { data: rows, error: null };
}

export async function createTeamMemberRecord(
  supabase: SupabaseClient,
  input: CreateTeamMemberInput
): Promise<{ error: string | null }>
{
  const since = input.memberSince.trim();
  const timeline: TimelineEntry[] =
  [
    {
      period: `${since} - Present`,
      title: input.position === "EC" ? "Executive Committee (EC)" : "Core Committee (CC)",
      detail: input.post.trim(),
      phase: input.position
    }
  ];

  const { data, error } = await supabase
    .from("members")
    .insert(
    [
      {
        name: input.name.trim(),
        position: input.position,
        team: input.team.trim(),
        post: input.post.trim(),
        status: "active",
        resigned_at: null,
        member_since: since,
        display_order: input.displayOrder ?? null,
        gmail: input.gmail?.trim() || null,
        outlook_id: input.outlookId?.trim() || null,
        registration_no: input.registrationNo?.trim() || null,
        branch_course: input.branchCourse?.trim() || null,
        dob: input.dob?.trim() || null,
        linkedin: input.linkedin?.trim() || null,
        instagram: input.instagram?.trim() || null,
        github: input.github?.trim() || null,
        quote: input.quote?.trim() || null,
        photo: input.photo?.trim() || null,
        timeline
      }
    ])
    .select("id")
    .maybeSingle();

  if (error)
  {
    return { error: error.message };
  }
  if (!data)
  {
    return { error: "Could not insert member. Apply the pending SQL migrations in Supabase first." };
  }
  return { error: null };
}

export async function updateTeamMemberRecord(
  supabase: SupabaseClient,
  memberId: string,
  input: UpdateTeamMemberInput
): Promise<{ error: string | null }>
{
  const { data, error } = await supabase
    .from("members")
    .update(
    {
      name: input.name.trim(),
      position: input.position,
      team: input.team.trim(),
      post: input.post.trim(),
      member_since: input.memberSince.trim(),
      display_order: input.displayOrder,
      gmail: input.gmail?.trim() || null,
      outlook_id: input.outlookId?.trim() || null,
      registration_no: input.registrationNo?.trim() || null,
      branch_course: input.branchCourse?.trim() || null,
      dob: input.dob?.trim() || null,
      linkedin: input.linkedin?.trim() || null,
      instagram: input.instagram?.trim() || null,
      github: input.github?.trim() || null,
      quote: input.quote?.trim() || null,
      photo: input.photo?.trim() || null,
      updated_at: new Date().toISOString()
    })
    .eq("id", memberId)
    .select("id")
    .maybeSingle();

  if (error)
  {
    return { error: error.message };
  }
  if (!data)
  {
    return { error: "No team member row updated. Ensure super-admin permissions are active." };
  }
  return { error: null };
}

export async function markTeamMemberResigned(
  supabase: SupabaseClient,
  member: AdminMemberRecord,
  monthIso: string
): Promise<{ error: string | null; resignedAt: string }>
{
  const fullResignedMonth = formatFullMonthYear(monthIso);
  const shortResignedMonth = formatShortMonthYear(monthIso);

  const baseTimeline = member.timeline.filter((item) => item.phase !== "RESIGNED");
  const updatedTimeline: TimelineEntry[] =
    baseTimeline.length > 0
      ? baseTimeline.map((item, idx) =>
        {
          const isLast = idx === baseTimeline.length - 1;
          if (/present/i.test(item.period))
          {
            return {
              ...item,
              period: item.period.replace(/present/i, shortResignedMonth)
            };
          }
          if (isLast && !item.period.includes("-"))
          {
            return {
              ...item,
              period: `${item.period} - ${shortResignedMonth}`
            };
          }
          return item;
        })
      : [
          {
            period: `${member.memberSince} - ${shortResignedMonth}`,
            title: member.position === "EC" ? "Executive Committee (EC)" : "Core Committee (CC)",
            detail: member.post,
            phase: member.position
          }
        ];

  updatedTimeline.push(
  {
    period: shortResignedMonth,
    title: "Left Club",
    detail: `Removed as ${member.post} (${member.position})`,
    phase: "RESIGNED"
  });

  const { data, error } = await supabase
    .from("members")
    .update(
    {
      status: "resigned",
      resigned_at: fullResignedMonth,
      timeline: updatedTimeline,
      updated_at: new Date().toISOString()
    })
    .eq("id", member.id)
    .select("id")
    .maybeSingle();

  if (error)
  {
    return { error: error.message, resignedAt: fullResignedMonth };
  }
  if (!data)
  {
    return {
      error: "No row updated. Ensure the team management SQL migration has been run in Supabase.",
      resignedAt: fullResignedMonth
    };
  }
  return { error: null, resignedAt: fullResignedMonth };
}

export async function restoreTeamMemberRecord(
  supabase: SupabaseClient,
  member: AdminMemberRecord,
  monthIso: string
): Promise<{ error: string | null }>
{
  const shortCurrentMonth = formatShortMonthYear(monthIso);
  const withoutResigned = member.timeline.filter((item) => item.phase !== "RESIGNED");

  let updatedTimeline: TimelineEntry[];

  if (withoutResigned.length === 0)
  {
    updatedTimeline =
    [
      {
        period: `${shortCurrentMonth} - Present`,
        title: member.position === "EC" ? "Executive Committee (EC)" : "Core Committee (CC)",
        detail: member.post,
        phase: member.position
      }
    ];
  }
  else
  {
    const lastEntry = withoutResigned[withoutResigned.length - 1];
    const parts = lastEntry.period.split("-");
    const startPart = parts[0]?.trim() || shortCurrentMonth;
    const endPart = parts[1]?.trim() || "";

    if (!endPart || /present/i.test(endPart) || endPart.toLowerCase() === shortCurrentMonth.toLowerCase())
    {
      updatedTimeline = withoutResigned.map((item, idx) =>
        idx === withoutResigned.length - 1
          ? { ...item, period: `${startPart} - Present` }
          : item
      );
    }
    else
    {
      updatedTimeline =
      [
        ...withoutResigned,
        {
          period: `${shortCurrentMonth} - Present`,
          title: member.position === "EC" ? "Executive Committee (EC)" : "Core Committee (CC)",
          detail: member.post,
          phase: member.position
        }
      ];
    }
  }

  const { data, error } = await supabase
    .from("members")
    .update(
    {
      status: "active",
      resigned_at: null,
      timeline: updatedTimeline,
      updated_at: new Date().toISOString()
    })
    .eq("id", member.id)
    .select("id")
    .maybeSingle();

  if (error)
  {
    return { error: error.message };
  }
  if (!data)
  {
    return {
      error: "No row updated. Ensure the team management SQL migration has been run in Supabase."
    };
  }
  return { error: null };
}
