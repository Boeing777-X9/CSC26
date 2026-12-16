import type { SupabaseClient, User } from "@supabase/supabase-js";

export interface AdminSessionResult
{
  user: User | null;
  email: string | null;
  isAdmin: boolean;
}

export async function getCurrentUser(supabase: SupabaseClient): Promise<User | null>
{
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user)
  {
    return null;
  }
  return user;
}

export async function isAdminEmail(
  supabase: SupabaseClient,
  email?: string | null
): Promise<boolean>
{
  const trimmed = email?.trim() ?? "";
  if (!trimmed)
  {
    return false;
  }

  const { data } = await supabase
    .from("admins")
    .select("email")
    .ilike("email", trimmed)
    .maybeSingle();

  return Boolean(data);
}

export async function verifyAdminSession(supabase: SupabaseClient): Promise<AdminSessionResult>
{
  const user = await getCurrentUser(supabase);
  if (!user?.email)
  {
    return (
    {
      user: user,
      email: user?.email ?? null,
      isAdmin: false
    });
  }

  const isAdmin = await isAdminEmail(supabase, user.email);
  return (
  {
    user,
    email: user.email,
    isAdmin
  });
}
