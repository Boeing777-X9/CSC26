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

export const ASSIGNABLE_ADMIN_PAGES: { key: Exclude<AdminPageKey, "access" | "socials">; label: string; href: string }[] =
[
  { key: "events", label: "Manage Events", href: "/whoarewe/events" },
  { key: "certificates", label: "Certificates", href: "/whoarewe/certificates" },
  { key: "registrations", label: "Registrations", href: "/whoarewe/registeration" },
  { key: "participant_logs", label: "Participant Profile Logs", href: "/whoarewe/participant-logs" },
  { key: "checkin", label: "QR Check-In & Rooms", href: "/whoarewe/checkin" },
  { key: "audit", label: "Audit Log", href: "/whoarewe/audit" }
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

const ALL_SUPER_ADMIN_PAGES_WITHOUT_SOCIALS: AdminPageKey[] = ALL_ADMIN_PAGE_KEYS.filter(
  (page) => page !== "socials"
);

const SUPER_ADMIN_EMAILS = new Set(
[
  "mohammedfaisal.twf@gmail.com",
  "rudrapratapsinghc83@gmail.com"
]);

const SOCIALS_OWNER_EMAILS = new Set(
[
  "mohammedfaisal.twf@gmail.com",
  "rudrapratapsinghc83@gmail.com"
]);

const ADMIN_CACHE_TTL_MS = 60_000;

interface CachedAdminState
{
  userId: string;
  email: string;
  user: User;
  isSuperAdmin: boolean;
  isSocialsOwner: boolean;
  allowedPages: AdminPageKey[];
  isAdminRow: boolean;
  expiresAt: number;
}

let cachedAdminState: CachedAdminState | null = null;

export function invalidateAdminSessionCache(): void
{
  cachedAdminState = null;
}

export function isSocialsOwnerEmail(email?: string | null): boolean
{
  const normalized = email?.trim().toLowerCase() ?? "";
  return Boolean(normalized && SOCIALS_OWNER_EMAILS.has(normalized));
}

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
  const {
    data: { session }
  } = await supabase.auth.getSession();

  let user: User | null = session?.user ?? null;
  if (!user)
  {
    user = await getCurrentUser(supabase);
  }

  if (!user?.email)
  {
    cachedAdminState = null;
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
  const now = Date.now();

  if (
    cachedAdminState &&
    cachedAdminState.userId === user.id &&
    cachedAdminState.email === normalizedEmail &&
    now < cachedAdminState.expiresAt
  )
  {
    const hasAccess = requiredPage
      ? requiredPage === "socials"
        ? cachedAdminState.isSocialsOwner
        : cachedAdminState.isAdminRow &&
          (cachedAdminState.isSuperAdmin ||
            (requiredPage !== "access" &&
              requiredPage !== "team" &&
              cachedAdminState.allowedPages.includes(requiredPage)))
      : cachedAdminState.isAdminRow;

    return (
    {
      user: cachedAdminState.user,
      email: user.email,
      isAdmin: hasAccess,
      isSuperAdmin: cachedAdminState.isSuperAdmin,
      allowedPages: cachedAdminState.allowedPages
    });
  }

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
      cachedAdminState =
      {
        userId: user.id,
        email: normalizedEmail,
        user,
        isSuperAdmin: false,
        isSocialsOwner: false,
        allowedPages: [],
        isAdminRow: false,
        expiresAt: now + ADMIN_CACHE_TTL_MS
      };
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
    const isSocialsOwner = SOCIALS_OWNER_EMAILS.has(normalizedEmail);
    const pages: AdminPageKey[] = isSuper
      ? (isSocialsOwner ? ALL_ADMIN_PAGE_KEYS : ALL_SUPER_ADMIN_PAGES_WITHOUT_SOCIALS)
      : [];
    const allowed = requiredPage
      ? (requiredPage === "socials" ? isSocialsOwner : isSuper)
      : true;

    cachedAdminState =
    {
      userId: user.id,
      email: normalizedEmail,
      user,
      isSuperAdmin: isSuper,
      isSocialsOwner,
      allowedPages: pages,
      isAdminRow: true,
      expiresAt: now + ADMIN_CACHE_TTL_MS
    };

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
    cachedAdminState =
    {
      userId: user.id,
      email: normalizedEmail,
      user,
      isSuperAdmin: false,
      isSocialsOwner: false,
      allowedPages: [],
      isAdminRow: false,
      expiresAt: now + ADMIN_CACHE_TTL_MS
    };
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
  const isSocialsOwner = SOCIALS_OWNER_EMAILS.has(normalizedEmail);
  const rawPages = Array.isArray(data.allowed_pages) ? (data.allowed_pages as AdminPageKey[]) : [];
  const allowedPages: AdminPageKey[] = isSuper
    ? (isSocialsOwner ? ALL_ADMIN_PAGE_KEYS : ALL_SUPER_ADMIN_PAGES_WITHOUT_SOCIALS)
    : rawPages.filter((page) => page !== "access" && page !== "team" && page !== "socials");

  cachedAdminState =
  {
    userId: user.id,
    email: normalizedEmail,
    user,
    isSuperAdmin: isSuper,
    isSocialsOwner,
    allowedPages,
    isAdminRow: true,
    expiresAt: now + ADMIN_CACHE_TTL_MS
  };

  const hasRequiredAccess = requiredPage
    ? requiredPage === "socials"
      ? isSocialsOwner
      : isSuper || (requiredPage !== "access" && requiredPage !== "team" && allowedPages.includes(requiredPage))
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
  allowedPages: AdminPageKey[],
  makeSuperAdmin: boolean = false
): Promise<{ error: string | null }>
{
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail)
  {
    return { error: "Email is required." };
  }

  if (SUPER_ADMIN_EMAILS.has(cleanEmail))
  {
    return { error: "Owner super admin access cannot be restricted." };
  }

  const sanitizedPages = makeSuperAdmin
    ? ALL_SUPER_ADMIN_PAGES_WITHOUT_SOCIALS
    : allowedPages.filter(
        (p) => p !== "access" && p !== "team" && p !== "socials"
      );

  const { data: existing } = await supabase
    .from("admins")
    .select("id")
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (existing?.id)
  {
    const { error } = await supabase
      .from("admins")
      .update({ allowed_pages: sanitizedPages, is_super_admin: makeSuperAdmin })
      .eq("id", existing.id);

    return { error: error?.message ?? null };
  }

  const { error } = await supabase
    .from("admins")
    .insert(
    [
      {
        email: cleanEmail,
        is_super_admin: makeSuperAdmin,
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
