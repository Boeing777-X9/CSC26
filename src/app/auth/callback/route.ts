import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { hasAccessibleMemberRow, isAdminEmail } from "@/lib/crud";

function getSafeNextPath(rawNext: string | null | undefined): string
{
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//") || rawNext.startsWith("/\\"))
  {
    return "/member";
  }
  return rawNext;
}

export async function GET(request: Request)
{
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const cookieStore = cookies();
  const rawCookieNext = cookieStore.get("csc_auth_next")?.value;
  const decodedCookieNext = rawCookieNext ? decodeURIComponent(rawCookieNext) : null;
  const next = getSafeNextPath(searchParams.get("next") ?? decodedCookieNext);
  const fallbackLogin = next.startsWith("/whoarewe") ? "/whoarewe/login" : "/login";

  if (code)
  {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user)
    {
      const isParticipantRoute =
        next.startsWith("/events") ||
        next.startsWith("/member/events") ||
        next.startsWith("/certificates");

      if (next.startsWith("/whoarewe") || isParticipantRoute)
      {
        const allowRes = NextResponse.redirect(`${origin}${next}`);
        allowRes.cookies.delete("csc_auth_next");
        return allowRes;
      }

      const [hasMember, isAdmin] = await Promise.all(
      [
        hasAccessibleMemberRow(supabase),
        isAdminEmail(supabase, data.user.email)
      ]);

      if (hasMember || isAdmin)
      {
        const okRes = NextResponse.redirect(`${origin}${next}`);
        okRes.cookies.delete("csc_auth_next");
        return okRes;
      }

      await supabase.auth.signOut();
      const blockedRes = NextResponse.redirect(`${origin}/login?error=unauthorized-member`);
      blockedRes.cookies.delete("csc_auth_next");
      return blockedRes;
    }
  }

  return NextResponse.redirect(`${origin}${fallbackLogin}?error=auth-failed`);
}
