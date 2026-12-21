const PROFILE_TOKEN_KEY = "csc_profile_token";
const CYBERSPACE_ID_KEY = "csc_cyberspace_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function readCookie(name: string): string | null
{
  if (typeof document === "undefined")
  {
    return null;
  }

  const parts = document.cookie.split("; ");
  for (const part of parts)
  {
    const idx = part.indexOf("=");
    if (idx === -1)
    {
      continue;
    }
    const key = part.slice(0, idx);
    if (key === name)
    {
      return decodeURIComponent(part.slice(idx + 1));
    }
  }
  return null;
}

function writeCookie(name: string, value: string): void
{
  if (typeof document === "undefined")
  {
    return;
  }
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

export function getStoredParticipantToken(): string | null
{
  if (typeof window === "undefined")
  {
    return null;
  }

  try
  {
    return window.localStorage.getItem(PROFILE_TOKEN_KEY) || readCookie(PROFILE_TOKEN_KEY);
  }
  catch
  {
    return readCookie(PROFILE_TOKEN_KEY);
  }
}

export function getStoredCyberspaceId(): string | null
{
  if (typeof window === "undefined")
  {
    return null;
  }

  try
  {
    return window.localStorage.getItem(CYBERSPACE_ID_KEY) || readCookie(CYBERSPACE_ID_KEY);
  }
  catch
  {
    return readCookie(CYBERSPACE_ID_KEY);
  }
}

export function saveStoredParticipantIdentity(profileToken?: string | null, cyberspaceId?: string | null): void
{
  if (typeof window === "undefined")
  {
    return;
  }

  if (profileToken)
  {
    try
    {
      window.localStorage.setItem(PROFILE_TOKEN_KEY, profileToken);
    }
    catch
    {
    }
    writeCookie(PROFILE_TOKEN_KEY, profileToken);
  }

  if (cyberspaceId)
  {
    try
    {
      window.localStorage.setItem(CYBERSPACE_ID_KEY, cyberspaceId);
    }
    catch
    {
    }
    writeCookie(CYBERSPACE_ID_KEY, cyberspaceId);
  }
}
