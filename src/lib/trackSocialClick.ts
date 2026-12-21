export type SocialPlatform = "linkedin" | "github" | "instagram";

interface SocialClickPayload
{
  targetName: string;
  targetRole?: string;
  platform: SocialPlatform;
  targetUrl: string;
  sourcePage: string;
}

interface VisitorProfilePayload
{
  name?: string;
  registrationNo?: string;
  email?: string;
  sourceHint?: "visit" | "form" | "certificate";
}

const VISITOR_STORAGE_KEY = "csc_visitor_id";
const VISITOR_COOKIE_NAME = "csc_vid";

function readVisitorCookie(): string
{
  if (typeof document === "undefined")
  {
    return "";
  }
  const cookies = document.cookie.split(";");
  for (const cookie of cookies)
  {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(`${VISITOR_COOKIE_NAME}=`))
    {
      return decodeURIComponent(trimmed.slice(VISITOR_COOKIE_NAME.length + 1));
    }
  }
  return "";
}

function writeVisitorCookie(id: string): void
{
  if (typeof document === "undefined" || !id)
  {
    return;
  }
  document.cookie = `${VISITOR_COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function getOrCreateVisitorId(): string
{
  if (typeof window === "undefined")
  {
    return "";
  }
  try
  {
    const fromCookie = readVisitorCookie();
    if (fromCookie)
    {
      window.localStorage.setItem(VISITOR_STORAGE_KEY, fromCookie);
      return fromCookie;
    }

    const fromStorage = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (fromStorage)
    {
      writeVisitorCookie(fromStorage);
      return fromStorage;
    }

    const generated =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().slice(0, 12)
        : Math.random().toString(36).slice(2, 14);
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    writeVisitorCookie(generated);
    return generated;
  }
  catch
  {
    return "";
  }
}

export function syncVisitorIdentity(userId?: string): void
{
  if (typeof window === "undefined")
  {
    return;
  }
  try
  {
    const cacheKey = userId ? `csc_vid_synced_${userId}` : "csc_vid_synced_guest";
    if (window.sessionStorage.getItem(cacheKey) === "1")
    {
      return;
    }
    const visitorId = getOrCreateVisitorId();
    if (!visitorId)
    {
      return;
    }
    window.sessionStorage.setItem(cacheKey, "1");
    fetch("/api/analytics/visitor",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId, sourceHint: "visit" }),
      keepalive: true
    }).catch(() => {});
  }
  catch
  {
  }
}

export function syncVisitorProfile(profile: VisitorProfilePayload): void
{
  if (typeof window === "undefined")
  {
    return;
  }
  try
  {
    const visitorId = getOrCreateVisitorId();
    if (!visitorId)
    {
      return;
    }
    fetch("/api/analytics/visitor",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
      {
        visitorId,
        name: profile.name,
        registrationNo: profile.registrationNo,
        email: profile.email,
        sourceHint: profile.sourceHint ?? "form"
      }),
      keepalive: true
    }).catch(() => {});
  }
  catch
  {
  }
}

export function trackSocialClick(payload: SocialClickPayload): void
{
  if (typeof window === "undefined")
  {
    return;
  }

  const body = JSON.stringify(
  {
    targetName: payload.targetName,
    targetRole: payload.targetRole ?? "",
    platform: payload.platform,
    targetUrl: payload.targetUrl,
    sourcePage: payload.sourcePage,
    visitorId: getOrCreateVisitorId()
  });

  try
  {
    if (typeof navigator.sendBeacon === "function")
    {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/social-click", blob))
      {
        return;
      }
    }

    fetch("/api/analytics/social-click",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true
    }).catch(() => {});
  }
  catch
  {
  }
}
