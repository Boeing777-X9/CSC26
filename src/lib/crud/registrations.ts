import type { SupabaseClient } from "@supabase/supabase-js";

export interface TeamSummary
{
  team_id: string;
  team_name: string;
  leader_name: string;
  member_count: number;
  max_size: number;
  payment_submitted: boolean;
}

export interface SubmitRegistrationInput
{
  eventId: string;
  name: string;
  registrationNo: string;
  outlookId?: string | null;
  course: string;
  year: number;
  yearLabel: string;
  email: string | null;
  phoneCountryCode?: string;
  phone: string;
  teamInviteCode: string | null;
  teamName: string | null;
  paymentProofUrl: string | null;
  utrNumber: string | null;
}

export interface SubmitRegistrationResponse
{
  registration_id: string;
  cyberspace_id?: string | null;
  profile_token?: string | null;
  checkin_code?: string | null;
  team_id: string | null;
  invite_code: string | null;
  team_name: string | null;
  is_team_leader: boolean;
  max_team_size: number;
  whatsapp_group_link?: string | null;
}

export interface MyRegisteredEventRow
{
  registration_id: string;
  event_id: string;
  cyberspace_id: string | null;
  profile_token: string | null;
  checkin_code: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
  allotted_room: string | null;
  participant_name: string;
  registration_no: string;
  course: string;
  year_label: string;
  phone: string | null;
  email: string | null;
  registered_at: string;
  event_title: string;
  event_date: string;
  event_time: string | null;
  event_venue: string | null;
  event_image_url: string | null;
  event_is_paid: boolean;
  event_ticket_price: number;
  event_is_team_event: boolean;
  whatsapp_group_link: string | null;
  team_id: string | null;
  team_name: string | null;
  invite_code: string | null;
  is_team_leader: boolean;
  payment_verified: boolean;
  utr_number: string | null;
}

export interface CyberspaceProfileRow
{
  id: string;
  cyberspace_id: string;
  user_id?: string | null;
  registration_no: string;
  outlook_id?: string | null;
  name: string;
  course: string;
  year: number;
  year_label: string;
  phone_country_code?: string | null;
  phone: string;
  email: string | null;
  avatar_url?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ParticipantDirectoryProfile
{
  id: string;
  cyberspace_id: string;
  profile_token: string;
  registration_no: string;
  outlook_id: string | null;
  name: string;
  course: string;
  year: number;
  year_label: string;
  phone_country_code: string;
  phone: string;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface SaveParticipantDirectoryInput
{
  name: string;
  registrationNo: string;
  outlookId: string;
  course: string;
  year: number;
  yearLabel: string;
  phoneCountryCode: string;
  phoneNumber: string;
}

export interface CyberspaceIdLookupResult
{
  cyberspace_id: string;
  profile_token?: string | null;
  name: string;
  registration_no: string;
  course: string;
  year_label: string;
  email: string | null;
  phone: string;
}

export interface TeamRow
{
  id: string;
  event_id: string;
  invite_code: string;
  team_name: string;
  payment_verified: boolean;
  payment_proof_url: string | null;
  utr_number: string | null;
  allotted_room?: string | null;
}

export interface RegistrationRow
{
  id: string;
  event_id: string;
  team_id: string | null;
  is_team_leader: boolean;
  cyberspace_id?: string | null;
  checkin_code?: string | null;
  checked_in?: boolean;
  checked_in_at?: string | null;
  checked_in_by?: string | null;
  allotted_room?: string | null;
  outlook_id?: string | null;
  name: string;
  registration_no: string;
  course: string;
  year: number;
  year_label: string;
  email: string | null;
  phone_country_code?: string | null;
  phone: string | null;
  payment_proof_url: string | null;
  utr_number: string | null;
  created_at: string;
}

export interface UserCertificateRow
{
  event_id: string;
  events:
  {
    name: string;
    certificates_live: boolean;
  };
}

export async function getEventTeamSummary(
  supabase: SupabaseClient,
  eventId: string,
  inviteCode: string
): Promise<{ data: TeamSummary | null; error: string | null }>
{
  const { data, error } = await supabase.rpc("get_event_team_summary",
  {
    p_event_id: eventId,
    p_invite_code: inviteCode.trim().toUpperCase()
  });

  if (error)
  {
    return { data: null, error: error.message };
  }

  const row = Array.isArray(data) ? (data[0] as TeamSummary | undefined) : undefined;
  return { data: row ?? null, error: null };
}

export async function submitEventRegistration(
  supabase: SupabaseClient,
  input: SubmitRegistrationInput
): Promise<{ data: SubmitRegistrationResponse | null; error: string | null }>
{
  const { data, error } = await supabase.rpc("submit_event_registration",
  {
    p_event_id: input.eventId,
    p_name: input.name,
    p_registration_no: input.registrationNo,
    p_course: input.course,
    p_year: input.year,
    p_year_label: input.yearLabel,
    p_email: input.email,
    p_phone: input.phone,
    p_team_invite_code: input.teamInviteCode,
    p_team_name: input.teamName,
    p_payment_proof_url: input.paymentProofUrl,
    p_utr_number: input.utrNumber,
    p_outlook_id: input.outlookId ?? null,
    p_phone_country_code: input.phoneCountryCode ?? "+91"
  });

  if (error)
  {
    return { data: null, error: error.message };
  }

  return { data: (data as SubmitRegistrationResponse) ?? null, error: null };
}

export async function listAllRegistrations(
  supabase: SupabaseClient
): Promise<RegistrationRow[]>
{
  const { data } = await supabase
    .from("event_registrations")
    .select("*")
    .order("created_at", { ascending: false });

  return (data ?? []) as RegistrationRow[];
}

export async function listAllEventTeams(supabase: SupabaseClient): Promise<TeamRow[]>
{
  const { data } = await supabase
    .from("event_teams")
    .select("id, event_id, invite_code, team_name, payment_verified, payment_proof_url, utr_number, allotted_room");

  return (data ?? []) as TeamRow[];
}

export async function setTeamPaymentVerified(
  supabase: SupabaseClient,
  teamId: string,
  verified: boolean
): Promise<{ error: string | null }>
{
  const { error } = await supabase
    .from("event_teams")
    .update({ payment_verified: verified })
    .eq("id", teamId);

  return { error: error?.message ?? null };
}

export async function listUserCertificatesByEmail(
  supabase: SupabaseClient,
  email: string
): Promise<{ data: UserCertificateRow[]; error: string | null }>
{
  const { data, error } = await supabase
    .from("event_registrations")
    .select(`
      event_id,
      events (
        name,
        certificates_live
      )
    `)
    .eq("email", email);

  if (error)
  {
    return { data: [], error: error.message };
  }

  const live = ((data ?? []) as unknown as UserCertificateRow[]).filter(
    (reg) => reg.events?.certificates_live === true
  );
  return { data: live, error: null };
}

export async function lookupCyberspaceId(
  supabase: SupabaseClient,
  registrationNo: string,
  phone: string
): Promise<{ data: CyberspaceIdLookupResult | null; error: string | null }>
{
  const { data, error } = await supabase.rpc("lookup_cyberspace_id",
  {
    p_registration_no: registrationNo.trim(),
    p_phone: phone.trim()
  });

  if (error)
  {
    return { data: null, error: error.message };
  }

  const row = Array.isArray(data) ? (data[0] as CyberspaceIdLookupResult | undefined) : undefined;
  return { data: row ?? null, error: null };
}

export async function getMyParticipantProfile(
  supabase: SupabaseClient
): Promise<{ data: ParticipantDirectoryProfile | null; error: string | null }>
{
  const { data, error } = await supabase.rpc("get_my_participant_profile");

  if (error)
  {
    return { data: null, error: error.message };
  }

  const row = Array.isArray(data)
    ? (data[0] as ParticipantDirectoryProfile | undefined)
    : undefined;

  return { data: row ?? null, error: null };
}

export async function saveParticipantDirectoryProfile(
  supabase: SupabaseClient,
  input: SaveParticipantDirectoryInput
): Promise<{ data: ParticipantDirectoryProfile | null; error: string | null }>
{
  const { data, error } = await supabase.rpc("save_participant_directory_profile",
  {
    p_name: input.name,
    p_registration_no: input.registrationNo,
    p_outlook_id: input.outlookId,
    p_course: input.course,
    p_year: input.year,
    p_year_label: input.yearLabel,
    p_phone_country_code: input.phoneCountryCode,
    p_phone_number: input.phoneNumber
  });

  if (error)
  {
    return { data: null, error: error.message };
  }

  const row = Array.isArray(data)
    ? (data[0] as ParticipantDirectoryProfile | undefined)
    : undefined;

  return { data: row ?? null, error: null };
}

export async function listCyberspaceProfiles(
  supabase: SupabaseClient
): Promise<CyberspaceProfileRow[]>
{
  const { data } = await supabase
    .from("cyberspace_profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (data ?? []) as CyberspaceProfileRow[];
}

export async function getMyRegisteredEvents(
  supabase: SupabaseClient,
  profileToken?: string | null
): Promise<{ data: MyRegisteredEventRow[]; error: string | null }>
{
  const { data, error } = await supabase.rpc("get_my_registered_events",
  {
    p_profile_token: profileToken || null
  });

  if (error)
  {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as MyRegisteredEventRow[], error: null };
}

export interface UpdateCheckinRoomInput
{
  registrationId: string;
  teamId: string | null;
  checkedIn: boolean;
  allottedRoom: string | null;
  applyRoomToTeam: boolean;
  markWholeTeamCheckedIn: boolean;
  adminEmail: string;
}

export async function updateRegistrationCheckinAndRoom(
  supabase: SupabaseClient,
  input: UpdateCheckinRoomInput
): Promise<{ error: string | null }>
{
  const cleanRoom = input.allottedRoom?.trim() || null;
  const nowIso = new Date().toISOString();

  if (input.teamId && (input.applyRoomToTeam || input.markWholeTeamCheckedIn))
  {
    if (input.applyRoomToTeam)
    {
      const { error: teamError } = await supabase
        .from("event_teams")
        .update({ allotted_room: cleanRoom })
        .eq("id", input.teamId);

      if (teamError)
      {
        return { error: teamError.message };
      }

      const teamRegsPayload: Record<string, unknown> =
      {
        allotted_room: cleanRoom
      };
      if (input.markWholeTeamCheckedIn)
      {
        teamRegsPayload.checked_in = input.checkedIn;
        teamRegsPayload.checked_in_at = input.checkedIn ? nowIso : null;
        teamRegsPayload.checked_in_by = input.checkedIn ? input.adminEmail : null;
      }

      const { error: groupError } = await supabase
        .from("event_registrations")
        .update(teamRegsPayload)
        .eq("team_id", input.teamId);

      if (groupError)
      {
        return { error: groupError.message };
      }

      if (input.markWholeTeamCheckedIn)
      {
        return { error: null };
      }
    }
  }

  const { error } = await supabase
    .from("event_registrations")
    .update(
    {
      checked_in: input.checkedIn,
      checked_in_at: input.checkedIn ? nowIso : null,
      checked_in_by: input.checkedIn ? input.adminEmail : null,
      allotted_room: cleanRoom
    })
    .eq("id", input.registrationId);

  return { error: error?.message ?? null };
}

export interface AdminScanResult
{
  primary: RegistrationRow;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  isPaid: boolean;
  isTeamEvent: boolean;
  team: TeamRow | null;
  teamMembers: RegistrationRow[];
}

function normalizeScanToken(raw: string): string
{
  const trimmed = raw.trim();
  if (!trimmed)
  {
    return "";
  }
  try
  {
    const parsed = JSON.parse(trimmed) as { code?: string; checkin_code?: string };
    if (typeof parsed.code === "string")
    {
      return parsed.code.trim();
    }
    if (typeof parsed.checkin_code === "string")
    {
      return parsed.checkin_code.trim();
    }
  }
  catch
  {
  }

  try
  {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
    {
      const url = new URL(trimmed);
      const param = url.searchParams.get("code") || url.searchParams.get("checkin");
      if (param)
      {
        return param.trim();
      }
    }
  }
  catch
  {
  }

  return trimmed;
}

export async function findAdminScanTarget(
  supabase: SupabaseClient,
  rawQuery: string,
  eventIdFilter?: string
): Promise<{ data: AdminScanResult | null; error: string | null }>
{
  const token = normalizeScanToken(rawQuery);
  if (!token)
  {
    return { data: null, error: "Enter or scan a valid pass code." };
  }

  const upper = token.toUpperCase();
  const useEventFilter = Boolean(eventIdFilter && eventIdFilter !== "all");

  let query = supabase
    .from("event_registrations")
    .select("*")
    .or(
      `checkin_code.ilike.${upper},cyberspace_id.ilike.${upper},registration_no.ilike.${upper}`
    )
    .order("created_at", { ascending: false })
    .limit(5);

  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token))
  {
    query = supabase
      .from("event_registrations")
      .select("*")
      .eq("id", token)
      .limit(1);
  }

  if (useEventFilter && eventIdFilter)
  {
    query = query.eq("event_id", eventIdFilter);
  }

  const { data: regMatches, error: regError } = await query;

  if (regError)
  {
    return { data: null, error: regError.message };
  }

  let primary = (regMatches?.[0] as RegistrationRow | undefined) ?? undefined;

  if (!primary)
  {
    let teamQuery = supabase
      .from("event_teams")
      .select("id")
      .ilike("invite_code", upper)
      .limit(1);

    if (useEventFilter && eventIdFilter)
    {
      teamQuery = teamQuery.eq("event_id", eventIdFilter);
    }

    const { data: matchedTeam } = await teamQuery;
    const teamId = matchedTeam?.[0]?.id as string | undefined;
    if (teamId)
    {
      const { data: teamReg } = await supabase
        .from("event_registrations")
        .select("*")
        .eq("team_id", teamId)
        .order("is_team_leader", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(1);

      primary = (teamReg?.[0] as RegistrationRow | undefined) ?? undefined;
    }
  }

  if (!primary)
  {
    return { data: null, error: "No registration matched that QR code or ID." };
  }

  const { data: eventRow } = await supabase
    .from("events")
    .select("title, date, venue, is_paid, is_team_event")
    .eq("id", primary.event_id)
    .maybeSingle();

  let team: TeamRow | null = null;
  let teamMembers: RegistrationRow[] = [primary];

  if (primary.team_id)
  {
    const [teamRes, membersRes] = await Promise.all(
    [
      supabase
        .from("event_teams")
        .select("id, event_id, invite_code, team_name, payment_verified, payment_proof_url, utr_number, allotted_room")
        .eq("id", primary.team_id)
        .maybeSingle(),
      supabase
        .from("event_registrations")
        .select("*")
        .eq("team_id", primary.team_id)
        .order("is_team_leader", { ascending: false })
        .order("created_at", { ascending: true })
    ]);

    team = (teamRes.data as TeamRow | null) ?? null;
    if (membersRes.data && membersRes.data.length > 0)
    {
      teamMembers = membersRes.data as RegistrationRow[];
    }
  }

  return (
  {
    data:
    {
      primary,
      eventTitle: eventRow?.title ?? "Event",
      eventDate: eventRow?.date ?? "",
      eventVenue: eventRow?.venue ?? "MUJ Campus",
      isPaid: Boolean(eventRow?.is_paid),
      isTeamEvent: Boolean(eventRow?.is_team_event),
      team,
      teamMembers
    },
    error: null
  });
}
