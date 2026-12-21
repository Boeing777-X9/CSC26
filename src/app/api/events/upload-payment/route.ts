import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { createClient } from "@/lib/supabase/server";
import { getPaidEventForUpload } from "@/lib/crud";

cloudinary.config(
{
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_PAYMENT_FILE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request)
{
  try
  {
    const formData = await request.formData();
    const file = formData.get("file");
    const eventId = formData.get("eventId");

    if (typeof eventId !== "string" || !eventId.trim())
    {
      return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
    }

    if (!(file instanceof File))
    {
      return NextResponse.json({ error: "Payment image file is required." }, { status: 400 });
    }

    if (!file.type.startsWith("image/"))
    {
      return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    }

    if (file.size > MAX_PAYMENT_FILE_BYTES)
    {
      return NextResponse.json({ error: "Payment screenshot must be under 5 MB." }, { status: 400 });
    }

    const supabase = createClient();
    const eventRow = await getPaidEventForUpload(supabase, eventId.trim());

    if (!eventRow)
    {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (!eventRow.registration_live || !eventRow.is_paid)
    {
      return NextResponse.json({ error: "Paid registration is not active for this event." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = `data:${file.type};base64,${buffer.toString("base64")}`;

    const result = await cloudinary.uploader.upload(base64Image,
    {
      folder: "csc_payment_proofs",
    });

    return NextResponse.json({ url: result.secure_url });
  }
  catch
  {
    return NextResponse.json({ error: "Failed to upload payment screenshot." }, { status: 500 });
  }
}
