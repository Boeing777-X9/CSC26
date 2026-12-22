import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logAdminAuditEvent, verifyAdminSession } from "@/lib/crud";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config(
{
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_FOLDERS = new Set(["csc_events", "csc_team"]);

export async function POST(request: Request)
{
  try
  {
    const supabase = createClient();
    const [eventsSession, teamSession] = await Promise.all(
    [
      verifyAdminSession(supabase, "events"),
      verifyAdminSession(supabase, "team")
    ]);

    if (!eventsSession.user?.email)
    {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!eventsSession.isAdmin && !teamSession.isAdmin)
    {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = formData.get("folder");
    const folder =
      typeof rawFolder === "string" && ALLOWED_FOLDERS.has(rawFolder)
        ? rawFolder
        : "csc_events";

    if (!file)
    {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "image/jpeg";
    const base64Image = `data:${mimeType};base64,${buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(base64Image,
    {
      folder,
    });

    await logAdminAuditEvent(supabase,
    {
      action: "UPLOAD",
      tableName: "cloudinary_media",
      recordId: result.public_id,
      summary: `Uploaded ${folder === "csc_team" ? "team photo" : "event poster"} (${file.name || result.public_id})`,
      newData: { url: result.secure_url, folder, file_name: file.name, size: file.size }
    });

    return NextResponse.json({ url: result.secure_url });
  }
  catch
  {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
