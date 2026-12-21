import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, logSocialClickRecord } from "@/lib/crud";

const ALLOWED_PLATFORMS = new Set(["linkedin", "github", "instagram"]);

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
    const data = JSON.parse(rawBody) as
    {
      targetName?: string;
      targetRole?: string;
      platform?: string;
      targetUrl?: string;
      sourcePage?: string;
      visitorId?: string;
    };

    const targetName = (data.targetName ?? "").trim();
    const platform = (data.platform ?? "").trim().toLowerCase();

    if (!targetName || !ALLOWED_PLATFORMS.has(platform))
    {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const cookieStore = cookies();
    const visitorId = (cookieStore.get("csc_vid")?.value || data.visitorId || "").trim() || null;

    const supabase = createClient();
    await getCurrentUser(supabase);

    await logSocialClickRecord(supabase,
    {
      targetName,
      targetRole: data.targetRole ?? null,
      platform,
      targetUrl: data.targetUrl ?? null,
      sourcePage: data.sourcePage ?? "/teams",
      visitorId,
      userAgent: request.headers.get("user-agent") ?? "",
      ipAddress: getClientIp(request)
    });

    const response = NextResponse.json({ ok: true });
    if (visitorId && !cookieStore.get("csc_vid")?.value)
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
    return NextResponse.json({ error: "Failed to record click." }, { status: 400 });
  }
}
