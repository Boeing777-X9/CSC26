import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuditLogRow
{
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  summary: string;
  changed_fields: string[];
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminAuditEventInput
{
  action: string;
  tableName: string;
  recordId: string | null;
  summary: string;
  newData?: Record<string, unknown> | null;
}

export async function listAuditLogs(
  supabase: SupabaseClient,
  limit: number = 500
): Promise<AuditLogRow[]>
{
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as AuditLogRow[];
}

export async function listAdminChangeAuditLogs(
  supabase: SupabaseClient,
  limit: number = 500
): Promise<AuditLogRow[]>
{
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .not("table_name", "in", "(cyberspace_profiles,social_clicks,visitor_identities)")
    .order("created_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as AuditLogRow[]).filter(
    (row) =>
      !(
        (row.table_name === "event_registrations" || row.table_name === "event_teams") &&
        row.action === "INSERT"
      )
  );
}

export async function listParticipantAuditLogs(
  supabase: SupabaseClient,
  limit: number = 500
): Promise<AuditLogRow[]>
{
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .in("table_name", ["cyberspace_profiles", "event_registrations", "event_teams"])
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as AuditLogRow[];
}

export async function logAdminAuditEvent(
  supabase: SupabaseClient,
  input: AdminAuditEventInput
): Promise<void>
{
  await supabase.rpc("log_admin_audit_event",
  {
    p_action: input.action,
    p_table_name: input.tableName,
    p_record_id: input.recordId,
    p_summary: input.summary,
    p_new_data: input.newData ?? null
  });
}
