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
  course: string;
  year: number;
  yearLabel: string;
  email: string | null;
  phone: string | null;
  teamInviteCode: string | null;
  teamName: string | null;
  paymentProofUrl: string | null;
  utrNumber: string | null;
}

export interface SubmitRegistrationResponse
{
  registration_id: string;
  team_id: string | null;
  invite_code: string | null;
  team_name: string | null;
  is_team_leader: boolean;
  max_team_size: number;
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
}

export interface RegistrationRow
{
  id: string;
  event_id: string;
  team_id: string | null;
  is_team_leader: boolean;
  name: string;
  registration_no: string;
  course: string;
  year: number;
  year_label: string;
  email: string | null;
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
    p_utr_number: input.utrNumber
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
    .select("id, event_id, invite_code, team_name, payment_verified, payment_proof_url, utr_number");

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
