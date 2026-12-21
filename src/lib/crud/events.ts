import type { SupabaseClient } from "@supabase/supabase-js";

export interface EventRecord
{
  id: string;
  title: string;
  description: string;
  date: string;
  time: string | null;
  venue: string | null;
  image_url: string | null;
  image: string | null;
  category: string | null;
  type: string | null;
  registration_live: boolean;
  is_visible: boolean;
  certificates_live: boolean | null;
  is_paid: boolean | null;
  ticket_price: number | null;
  razorpay_link: string | null;
  is_team_event: boolean | null;
  max_team_size: number | null;
  team_size?: string | null;
  prize_pool?: string | null;
  status?: string | null;
  certificate_available?: boolean | null;
  rules?: string | null;
  rounds?: string | null;
  schedule?: string | null;
  show_winners?: boolean | null;
  winners?: { position: number; name: string; prize?: string }[] | null;
  whatsapp_group_link?: string | null;
  created_at?: string;
}

export interface EventMutationPayload
{
  title: string;
  date: string;
  time: string;
  venue: string;
  description: string;
  category: string;
  type: string;
  image_url: string | null;
  registration_live: boolean;
  is_visible: boolean;
  is_paid: boolean;
  ticket_price: number;
  razorpay_link: string | null;
  whatsapp_group_link: string | null;
  is_team_event: boolean;
  max_team_size: number;
}

export interface AdminCertificateEventRow
{
  id: string;
  title: string;
  certificates_live: boolean;
}

export interface EventOptionRow
{
  id: string;
  title: string;
  date: string;
}

export async function listVisibleEvents(supabase: SupabaseClient): Promise<EventRecord[]>
{
  const { data } = await supabase
    .from("events")
    .select("*")
    .neq("is_visible", false);

  return (data ?? []) as EventRecord[];
}

export async function listAllEvents(supabase: SupabaseClient): Promise<EventRecord[]>
{
  const { data } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  return (data ?? []) as EventRecord[];
}

export async function listOpenRegistrationEvents(supabase: SupabaseClient): Promise<
{
  data: EventRecord[];
  error: string | null;
}>
{
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("registration_live", true)
    .neq("is_visible", false)
    .order("created_at", { ascending: false });

  return (
  {
    data: (data ?? []) as EventRecord[],
    error: error?.message ?? null
  });
}

export async function getEventById(
  supabase: SupabaseClient,
  eventId: string
): Promise<{ data: EventRecord | null; error: string | null }>
{
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();

  return (
  {
    data: (data as EventRecord | null) ?? null,
    error: error?.message ?? null
  });
}

export async function getPaidEventForUpload(
  supabase: SupabaseClient,
  eventId: string
): Promise<{ id: string; registration_live: boolean; is_paid: boolean | null } | null>
{
  const { data, error } = await supabase
    .from("events")
    .select("id, registration_live, is_paid")
    .eq("id", eventId)
    .maybeSingle();

  if (error || !data)
  {
    return null;
  }

  return data as { id: string; registration_live: boolean; is_paid: boolean | null };
}

export async function createEvent(
  supabase: SupabaseClient,
  payload: EventMutationPayload
): Promise<{ error: string | null }>
{
  const { error } = await supabase.from("events").insert([payload]);
  return { error: error?.message ?? null };
}

export async function updateEvent(
  supabase: SupabaseClient,
  eventId: string,
  payload: EventMutationPayload
): Promise<{ error: string | null }>
{
  const { error } = await supabase.from("events").update(payload).eq("id", eventId);
  return { error: error?.message ?? null };
}

export async function deleteEvent(
  supabase: SupabaseClient,
  eventId: string
): Promise<{ error: string | null }>
{
  const { error } = await supabase.from("events").delete().eq("id", eventId);
  return { error: error?.message ?? null };
}

export async function listEventsForCertificates(
  supabase: SupabaseClient
): Promise<{ data: AdminCertificateEventRow[]; error: string | null }>
{
  const { data, error } = await supabase
    .from("events")
    .select("id, title, certificates_live")
    .order("created_at", { ascending: false });

  return (
  {
    data: (data ?? []) as AdminCertificateEventRow[],
    error: error?.message ?? null
  });
}

export async function toggleEventCertificates(
  supabase: SupabaseClient,
  eventId: string,
  certificatesLive: boolean
): Promise<{ error: string | null }>
{
  const { error } = await supabase
    .from("events")
    .update({ certificates_live: certificatesLive })
    .eq("id", eventId);

  return { error: error?.message ?? null };
}

export async function listEventOptionsForAdmin(
  supabase: SupabaseClient
): Promise<EventOptionRow[]>
{
  const { data } = await supabase
    .from("events")
    .select("id, title, date")
    .order("created_at", { ascending: false });

  return (data ?? []) as EventOptionRow[];
}
