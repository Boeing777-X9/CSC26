import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyAdminSession } from "@/lib/crud";

export async function GET(request: Request)
{
  try
  {
    const supabase = createClient();
    const [teamSession, eventsSession] = await Promise.all(
    [
      verifyAdminSession(supabase, "team"),
      verifyAdminSession(supabase, "events")
    ]);

    if (!teamSession.user?.email)
    {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!teamSession.isAdmin && !eventsSession.isAdmin)
    {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get("url") ?? "";
    let parsed: URL;

    try
    {
      parsed = new URL(targetUrl);
    }
    catch
    {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com")
    {
      return NextResponse.json({ error: "Only Cloudinary HTTPS images can be proxied" }, { status: 400 });
    }

    const upstream = await fetch(parsed.toString());
    if (!upstream.ok)
    {
      return NextResponse.json({ error: "Failed to load image" }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/"))
    {
      return NextResponse.json({ error: "URL did not return an image" }, { status: 400 });
    }

    const buffer = await upstream.arrayBuffer();
    return new NextResponse(buffer,
    {
      status: 200,
      headers:
      {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300"
      }
    });
  }
  catch
  {
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 500 });
  }
}
