import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(rawNext: string | null): string
{
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//"))
  {
    return "/member";
  }
  return rawNext;
}

export async function GET(request: Request)
{
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeNextPath(searchParams.get("next"));
  const fallbackLogin = next.startsWith("/admin") ? "/admin/login" : "/login";

  if (code)
  {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user)
    {
      if (next.startsWith("/admin"))
      {
        return NextResponse.redirect(`${origin}${next}`);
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
        return NextResponse.redirect(`${origin}${next}`);
      }

      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=unauthorized-member`);
    }
  }

  return NextResponse.redirect(`${origin}${fallbackLogin}?error=auth-failed`);
}
