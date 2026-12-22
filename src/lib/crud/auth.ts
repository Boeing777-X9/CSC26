import type { SupabaseClient, User } from "@supabase/supabase-js";

export type AdminPageKey =
  | "events"
  | "certificates"
  | "registrations"
  | "participant_logs"
  | "checkin"
  | "socials"
  | "audit"
  | "access"
  | "team";

export const ASSIGNABLE_ADMIN_PAGES: { key: Exclude<AdminPageKey, "access">; label: string; href: string }[] =
[
  { key: "events", label: "Manage Events", href: "/admin/events" },
  { key: "certificates", label: "Certificates", href: "/admin/certificates" },
  { key: "registrations", label: "Registrations", href: "/admin/registeration" },
  { key: "participant_logs", label: "Participant Profile Logs", href: "/admin/participant-logs" },
  { key: "checkin", label: "QR Check-In & Rooms", href: "/admin/checkin" },
  { key: "socials", label: "Social Analytics", href: "/admin/socials" },
  { key: "audit", label: "Audit Log", href: "/admin/audit" }
];

const ALL_ADMIN_PAGE_KEYS: AdminPageKey[] =
[
  "events",
  "certificates",
  "registrations",
  "participant_logs",
  "checkin",
  "socials",
  "audit",
  "access",
  "team"
];

const SUPER_ADMIN_EMAILS = new Set(
[
  "mohammedfaisal.twf@gmail.com",
  "rudrapratapsinghc83@gmail.com"
]);

export interface AdminSessionResult
{
  user: User | null;
  email: string | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  allowedPages: AdminPageKey[];
}

export interface AdminAccessRow
{
  id: string;
  email: string;
  is_super_admin: boolean;
  allowed_pages: AdminPageKey[];
  created_at: string;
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

export async function verifyAdminSession(
  supabase: SupabaseClient,
  requiredPage?: AdminPageKey
): Promise<AdminSessionResult>
{
  const user = await getCurrentUser(supabase);
  if (!user?.email)
  {
    return (
    {
      user: user,
      email: user?.email ?? null,
      isAdmin: false,
      isSuperAdmin: false,
      allowedPages: []
    });
  }

  const normalizedEmail = user.email.trim().toLowerCase();

  const { data, error } = await supabase
    .from("admins")
    .select("email, is_super_admin, allowed_pages")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (error)
  {
    const { data: fallbackRow } = await supabase
      .from("admins")
      .select("email")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (!fallbackRow)
    {
      return (
      {
        user,
        email: user.email,
        isAdmin: false,
        isSuperAdmin: false,
        allowedPages: []
      });
    }

    const isSuper = SUPER_ADMIN_EMAILS.has(normalizedEmail);
    const pages: AdminPageKey[] = isSuper ? ALL_ADMIN_PAGE_KEYS : [];
    const allowed = requiredPage
      ? isSuper
      : true;

    return (
    {
      user,
      email: user.email,
      isAdmin: allowed,
      isSuperAdmin: isSuper,
      allowedPages: pages
    });
  }

  if (!data)
  {
    return (
    {
      user,
      email: user.email,
      isAdmin: false,
      isSuperAdmin: false,
      allowedPages: []
    });
  }

  const isSuper = Boolean(data.is_super_admin) || SUPER_ADMIN_EMAILS.has(normalizedEmail);
  const rawPages = Array.isArray(data.allowed_pages) ? (data.allowed_pages as AdminPageKey[]) : [];
  const allowedPages: AdminPageKey[] = isSuper
    ? ALL_ADMIN_PAGE_KEYS
    : rawPages.filter((page) => page !== "access" && page !== "team");

  const hasRequiredAccess = requiredPage
    ? isSuper || (requiredPage !== "access" && requiredPage !== "team" && allowedPages.includes(requiredPage))
    : true;

  return (
  {
    user,
    email: user.email,
    isAdmin: hasRequiredAccess,
    isSuperAdmin: isSuper,
    allowedPages
  });
}

export async function listAdminPermissions(supabase: SupabaseClient): Promise<AdminAccessRow[]>
{
  const { data, error } = await supabase
    .from("admins")
    .select("id, email, is_super_admin, allowed_pages, created_at")
    .order("is_super_admin", { ascending: false })
    .order("created_at", { ascending: true });

  if (error || !data)
  {
    return [];
  }

  return data.map((row) => (
  {
    id: row.id as string,
    email: row.email as string,
    is_super_admin: Boolean(row.is_super_admin) || SUPER_ADMIN_EMAILS.has(String(row.email).trim().toLowerCase()),
    allowed_pages: Array.isArray(row.allowed_pages) ? (row.allowed_pages as AdminPageKey[]) : [],
    created_at: row.created_at as string
  }));
}

export async function upsertAdminPermission(
  supabase: SupabaseClient,
  email: string,
  allowedPages: AdminPageKey[]
): Promise<{ error: string | null }>
{
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail)
  {
    return { error: "Email is required." };
  }

  if (SUPER_ADMIN_EMAILS.has(cleanEmail))
  {
    return { error: "Super admin access cannot be restricted." };
  }

  const sanitizedPages = allowedPages.filter((p) => p !== "access" && p !== "team");

  const { data: existing } = await supabase
    .from("admins")
    .select("id")
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (existing?.id)
  {
    const { error } = await supabase
      .from("admins")
      .update({ allowed_pages: sanitizedPages, is_super_admin: false })
      .eq("id", existing.id);

    return { error: error?.message ?? null };
  }

  const { error } = await supabase
    .from("admins")
    .insert(
    [
      {
        email: cleanEmail,
        is_super_admin: false,
        allowed_pages: sanitizedPages
      }
    ]);

  return { error: error?.message ?? null };
}

export async function removeAdminPermission(
  supabase: SupabaseClient,
  adminId: string,
  email: string
): Promise<{ error: string | null }>
{
  if (SUPER_ADMIN_EMAILS.has(email.trim().toLowerCase()))
  {
    return { error: "Super admins cannot be removed." };
  }

  const { error } = await supabase
    .from("admins")
    .delete()
    .eq("id", adminId);

  return { error: error?.message ?? null };
}
