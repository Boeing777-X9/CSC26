import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest)
{
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("code"))
  {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  const pathname = request.nextUrl.pathname;
  const isTargetingAdmin = pathname.startsWith("/admin");
  const isLoginPage = pathname === "/admin/login";
  const isProtectedMemberRoute = pathname === "/member";

  if (!isTargetingAdmin && !isProtectedMemberRoute)
  {
    return NextResponse.next(
    {
      request:
      {
        headers: request.headers,
      },
    });
  }

  let response = NextResponse.next(
  {
    request:
    {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey)
  {
    const isTargetingAdmin = request.nextUrl.pathname.startsWith("/admin");
    const isLoginPage = request.nextUrl.pathname === "/admin/login";
    if (isTargetingAdmin && !isLoginPage)
    {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/admin/login";
      redirectUrl.searchParams.set("redirectedFrom", request.nextUrl.pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies:
      {
        get(name: string)
        {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions)
        {
          request.cookies.set(
          {
            name,
            value,
            ...options,
          });
          response = NextResponse.next(
          {
            request:
            {
              headers: request.headers,
            },
          });
          response.cookies.set(
          {
            name,
            value,
            ...options,
          });
        },
        remove(name: string, options: CookieOptions)
        {
          request.cookies.set(
          {
            name,
            value: "",
            ...options,
          });
          response = NextResponse.next(
          {
            request:
            {
              headers: request.headers,
            },
          });
          response.cookies.set(
          {
            name,
            value: "",
            ...options,
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isTargetingAdmin && !isLoginPage && !user)
  {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/login";
    redirectUrl.searchParams.set("redirectedFrom", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (isLoginPage && user)
  {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}
