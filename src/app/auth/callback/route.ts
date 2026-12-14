import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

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
  const fallbackLogin = next.startsWith("/admin") ? "/admin/login" : "/login";

  if (code)
  {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user)
    {
      if (next.startsWith("/admin"))
      {
        const adminRes = NextResponse.redirect(`${origin}${next}`);
        adminRes.cookies.delete("csc_auth_next");
        return adminRes;
      }

      const userEmail = data.user.email?.trim() ?? "";
      const { data: memberRows } = await supabase
        .from("members")
        .select("id")
        .limit(1);

      let isAdmin = false;
      if (userEmail)
      {
        const { data: adminRow } = await supabase
          .from("admins")
          .select("email")
          .ilike("email", userEmail)
          .maybeSingle();
        isAdmin = Boolean(adminRow);
      }

      if ((memberRows && memberRows.length > 0) || isAdmin)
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
