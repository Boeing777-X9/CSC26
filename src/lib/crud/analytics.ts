import type { SupabaseClient } from "@supabase/supabase-js";

export interface SocialClickRow
{
  id: string;
  target_name: string;
  target_role: string | null;
  platform: "linkedin" | "github" | "instagram";
  target_url: string | null;
  source_page: string;
  viewer_user_id: string | null;
  viewer_email: string | null;
  viewer_name: string | null;
  viewer_reg_no: string | null;
  visitor_id: string | null;
  user_agent: string | null;
  ip_address: string | null;
  match_source: "session" | "cookie" | "form_cookie" | "ip" | "guest";
  created_at: string;
}

export interface LogSocialClickInput
{
  targetName: string;
  targetRole: string | null;
  platform: string;
  targetUrl: string | null;
  sourcePage: string;
  visitorId: string | null;
  userAgent: string;
  ipAddress: string | null;
}

export interface LinkVisitorInput
{
  visitorId: string;
  name: string | null;
  registrationNo: string | null;
  email: string | null;
  sourceHint: string;
  ipAddress: string | null;
  userAgent: string;
}

export async function logSocialClickRecord(
  supabase: SupabaseClient,
  input: LogSocialClickInput
): Promise<void>
{
  await supabase.rpc("log_social_click",
  {
    p_target_name: input.targetName,
    p_target_role: input.targetRole,
    p_platform: input.platform,
    p_target_url: input.targetUrl,
    p_source_page: input.sourcePage,
    p_visitor_id: input.visitorId,
    p_user_agent: input.userAgent,
    p_ip_address: input.ipAddress
  });
}

export async function linkVisitorIdentityRecord(
  supabase: SupabaseClient,
  input: LinkVisitorInput
): Promise<void>
{
  const { error } = await supabase.rpc("link_visitor_from_site",
  {
    p_visitor_id: input.visitorId,
    p_name: input.name,
    p_registration_no: input.registrationNo,
    p_email: input.email,
    p_source_hint: input.sourceHint,
    p_ip_address: input.ipAddress,
    p_user_agent: input.userAgent
  });

  if (error)
  {
    throw new Error(`link_visitor_from_site RPC failed: ${error.message}`);
  }
}

export async function listSocialClicks(
  supabase: SupabaseClient,
  limit: number = 1000
): Promise<SocialClickRow[]>
{
  const { data } = await supabase
    .from("social_clicks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as SocialClickRow[];
}

export async function deleteSocialClick(
  supabase: SupabaseClient,
  clickId: string
): Promise<{ error: string | null }>
{
  const { error } = await supabase
    .from("social_clicks")
    .delete()
    .eq("id", clickId);

  return { error: error?.message ?? null };
}
