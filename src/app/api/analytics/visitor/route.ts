import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, linkVisitorIdentityRecord } from "@/lib/crud";

function getClientIp(request: Request): string | null
{
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp)
  {
    return cfIp.trim();
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded)
  {
    const first = forwarded.split(",")[0]?.trim();
    if (first)
    {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip");
  return realIp ? realIp.trim() : null;
}

export async function POST(request: Request)
{
  try
  {
    const rawBody = await request.text();
    const data = rawBody
      ? (JSON.parse(rawBody) as
        {
          visitorId?: string;
          name?: string;
          registrationNo?: string;
          email?: string;
          sourceHint?: string;
        })
      : {};

    const cookieStore = cookies();
    const visitorId = (cookieStore.get("csc_vid")?.value || data.visitorId || "").trim();

    if (!visitorId)
    {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const supabase = createClient();
    await getCurrentUser(supabase);

    await linkVisitorIdentityRecord(supabase,
    {
      visitorId,
      name: data.name ?? null,
      registrationNo: data.registrationNo ?? null,
      email: data.email ?? null,
      sourceHint: data.sourceHint ?? "visit",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") ?? ""
    });

    const response = NextResponse.json({ ok: true });
    if (!cookieStore.get("csc_vid")?.value)
    {
      response.cookies.set("csc_vid", visitorId,
      {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax"
      });
    }
    return response;
  }
  catch
  {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
