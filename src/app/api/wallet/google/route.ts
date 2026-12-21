import { createSign } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMyRegisteredEvents } from "@/lib/crud";

function toBase64Url(input: Buffer | string): string
{
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signRs256Jwt(payload: Record<string, unknown>, privateKeyPem: string): string
{
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = toBase64Url(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;

  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = toBase64Url(signer.sign(privateKeyPem));

  return `${signingInput}.${signature}`;
}

export async function POST(request: Request)
{
  try
  {
    const body = await request.json();
    const registrationId = typeof body?.registrationId === "string" ? body.registrationId.trim() : "";
    const profileToken = typeof body?.profileToken === "string" ? body.profileToken.trim() : null;

    if (!registrationId)
    {
      return NextResponse.json({ error: "Registration ID is required." }, { status: 400 });
    }

    const supabase = createClient();
    const { data, error } = await getMyRegisteredEvents(supabase, profileToken);

    if (error)
    {
      return NextResponse.json({ error: "Failed to verify event pass." }, { status: 500 });
    }

    const registration = data.find((row) => row.registration_id === registrationId);
    if (!registration)
    {
      return NextResponse.json({ error: "Event pass not found for this account." }, { status: 404 });
    }

    const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID?.trim() ?? "";
    const clientEmail = process.env.GOOGLE_WALLET_CLIENT_EMAIL?.trim() ?? "";
    const rawPrivateKey = process.env.GOOGLE_WALLET_PRIVATE_KEY ?? "";
    const privateKey = rawPrivateKey.replace(/\\n/g, "\n").trim();

    if (!issuerId || !clientEmail || !privateKey)
    {
      return NextResponse.json(
      {
        configured: false,
        message: "Google Wallet issuer credentials are not configured on the server yet."
      });
    }

    const classSuffix = "csc_muj_event_pass_v1";
    const classId = `${issuerId}.${classSuffix}`;
    const objectId = `${issuerId}.${registration.registration_id.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const qrValue = registration.checkin_code || registration.registration_id;

    const textModules =
    [
      {
        id: "participant",
        header: "PARTICIPANT",
        body: `${registration.participant_name} (${registration.registration_no})`
      },
      {
        id: "cyberspace_id",
        header: "CYBERSPACE ID",
        body: registration.cyberspace_id || "Assigned"
      },
      {
        id: "schedule",
        header: "DATE & VENUE",
        body: [registration.event_date, registration.event_time, registration.event_venue]
          .filter(Boolean)
          .join(" | ")
      },
      {
        id: "team_room",
        header: registration.team_name ? "TEAM / ROOM" : "ROOM ALLOTMENT",
        body: registration.team_name
          ? `${registration.team_name} (${registration.is_team_leader ? "Leader" : "Member"})${registration.allotted_room ? ` | Room ${registration.allotted_room}` : ""}`
          : registration.allotted_room || "To be allotted at check-in"
      }
    ];

    const claims =
    {
      iss: clientEmail,
      aud: "google",
      typ: "savetowallet",
      iat: Math.floor(Date.now() / 1000),
      payload:
      {
        genericClasses:
        [
          {
            id: classId
          }
        ],
        genericObjects:
        [
          {
            id: objectId,
            classId,
            state: "ACTIVE",
            hexBackgroundColor: "#0b0d14",
            cardTitle:
            {
              defaultValue:
              {
                language: "en-US",
                value: "Cyber Space Club MUJ"
              }
            },
            subheader:
            {
              defaultValue:
              {
                language: "en-US",
                value: registration.cyberspace_id || registration.registration_no
              }
            },
            header:
            {
              defaultValue:
              {
                language: "en-US",
                value: registration.event_title
              }
            },
            barcode:
            {
              type: "QR_CODE",
              value: qrValue,
              alternateText: qrValue
            },
            textModulesData: textModules
          }
        ]
      }
    };

    const jwt = signRs256Jwt(claims, privateKey);
    return NextResponse.json(
    {
      configured: true,
      saveUrl: `https://pay.google.com/gp/v/save/${jwt}`
    });
  }
  catch
  {
    return NextResponse.json({ error: "Could not create Google Wallet pass." }, { status: 500 });
  }
}
