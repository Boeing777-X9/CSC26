"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MemberPreviewOption, MemberRecord } from "@/types/member";

interface MemberProfileViewProps
{
  userEmail: string;
  googleName: string;
  googleAvatar?: string;
  member: MemberRecord | null;
  isAdmin: boolean;
  isPreview?: boolean;
  previewOptions?: MemberPreviewOption[];
}

const RESIGN_TO = "cyber.space@muj.manipal.edu";

const RESIGN_CC =
[
  "harshit.2427030685@muj.manipal.edu",
  "amritansh.2427030667@muj.manipal.edu",
  "abhinav.2430030264@muj.manipal.edu",
  "ambika.2427030104@muj.manipal.edu",
  "stuti.2427030101@muj.manipal.edu"
];

const sanitizeSocialUrl = (type: "linkedin" | "instagram" | "github", value?: string): string =>
{
  if (!value)
  {
    return "";
  }
  const trimmed = value.trim();
  if (trimmed.startsWith("http"))
  {
    return trimmed;
  }
  if (type === "instagram")
  {
    return `https://instagram.com/${trimmed.replace("@", "")}`;
  }
  if (type === "github" && !trimmed.includes("github.com"))
  {
    return `https://github.com/${trimmed}`;
  }
  return `https://${trimmed}`;
};

const optimizeMemberPhoto = (url?: string): string =>
{
  if (!url || !url.includes("res.cloudinary.com/"))
  {
    return url ?? "";
  }
  const parts = url.split("/image/upload/");
  if (parts.length !== 2)
  {
    return url;
  }
  const [base, path] = parts;
  const cleanPath = path.replace(/^f_auto,q_auto\//, "");
  if (/^[^/]*\bw_\d+/.test(cleanPath))
  {
    return url;
  }
  return `${base}/image/upload/f_auto,q_auto:good,w_400,c_limit/${cleanPath}`;
};

function buildResignSubject(member: MemberRecord): string
{
  return `Resignation - ${member.name} (${member.post}, ${member.position})`;
}

function buildResignBody(member: MemberRecord): string
{
  const signature =
  [
    "Regards,",
    member.name,
    `${member.post} (${member.position} - ${member.team})`,
    member.registrationNo ? `Reg. No.: ${member.registrationNo}` : null,
    member.outlookId ? `Outlook ID: ${member.outlookId}` : null
  ].filter((line): line is string => line !== null);

  return [
    "Dear Executive Committee,",
    "",
    "[Write your resignation message here]",
    "",
    "",
    ...signature
  ].join("\r\n");
}

function buildResignMailtoUrl(member: MemberRecord): string
{
  const cc = RESIGN_CC.join(",");
  const subject = encodeURIComponent(buildResignSubject(member));
  const body = encodeURIComponent(buildResignBody(member));
  return `mailto:${RESIGN_TO}?cc=${cc}&subject=${subject}&body=${body}`;
}

function buildResignOutlookWebUrl(member: MemberRecord): string
{
  const cc = encodeURIComponent(RESIGN_CC.join(";"));
  const subject = encodeURIComponent(buildResignSubject(member));
  const body = encodeURIComponent(buildResignBody(member));
  const hint = member.outlookId ? `&login_hint=${encodeURIComponent(member.outlookId)}` : "";
  return `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(RESIGN_TO)}&cc=${cc}&subject=${subject}&body=${body}${hint}`;
}

function buildResignOutlookAppUrl(member: MemberRecord): string
{
  const to = encodeURIComponent(RESIGN_TO);
  const cc = encodeURIComponent(RESIGN_CC.join(";"));
  const subject = encodeURIComponent(buildResignSubject(member));
  const body = encodeURIComponent(buildResignBody(member));
  return `ms-outlook://compose?to=${to}&cc=${cc}&subject=${subject}&body=${body}`;
}

export default function MemberProfileView({
  userEmail,
  googleName,
  googleAvatar,
  member,
  isAdmin,
  isPreview = false,
  previewOptions = []
}: MemberProfileViewProps)
{
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [signingOut, setSigningOut] = useState(false);
  const [imgError, setImgError] = useState(false);

  const displayName = member?.name ?? googleName;
  const photoSrc = optimizeMemberPhoto(member?.photo) || (isPreview ? "" : googleAvatar) || "";
  const isResigned = member?.status === "resigned";
  const isActiveCommittee = member?.status === "active" && (member.position === "CC" || member.position === "EC");

  const linkedinUrl = sanitizeSocialUrl("linkedin", member?.linkedin);
  const instagramUrl = sanitizeSocialUrl("instagram", member?.instagram);
  const githubUrl = sanitizeSocialUrl("github", member?.github);

  const handlePreviewChange = (selectedName: string) =>
  {
    setImgError(false);
    if (!selectedName)
    {
      router.push("/member");
      return;
    }
    router.push(`/member?view=${encodeURIComponent(selectedName)}`);
  };

  const handleSignOut = async () =>
  {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleResignClick = (e: React.MouseEvent<HTMLAnchorElement>) =>
  {
    if (!member)
    {
      return;
    }
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile)
    {
      return;
    }
    e.preventDefault();
    const appUrl = buildResignOutlookAppUrl(member);
    const webUrl = buildResignOutlookWebUrl(member);
    window.location.href = appUrl;
    window.setTimeout(() =>
    {
      if (!document.hidden)
      {
        window.location.href = webUrl;
      }
    }, 1200);
  };

  const details = member
    ? [
        { label: "Branch & Course", value: member.branchCourse },
        { label: "Registration No.", value: member.registrationNo, mono: true },
        { label: "MUJ Outlook ID", value: member.outlookId, mono: true },
        { label: "Gmail", value: member.gmail ?? (isPreview ? undefined : userEmail), mono: true },
        { label: "Date of Birth", value: member.dob, mono: true },
        { label: "Team", value: `${member.team} (${member.position})` }
      ]
    : [];

  return (
    <div className="min-h-[calc(100vh-80px)] w-full px-4 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <Link
            href="/"
            className="text-xs font-mono text-zinc-400 hover:text-white transition-colors"
          >
            &larr; Home
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            {previewOptions.length > 0 && (
              <select
                aria-label="Preview member profile"
                value={isPreview && member ? member.name : ""}
                onChange={(e) => handlePreviewChange(e.target.value)}
                className="rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs font-mono text-zinc-200 focus:border-[#ff7900] focus:outline-none cursor-pointer max-w-[230px]"
              >
                <option value="" className="bg-[#0d0f17] text-zinc-300">
                  My Profile ({googleName})
                </option>
                {previewOptions.map((opt) => (
                  <option key={opt.name} value={opt.name} className="bg-[#0d0f17] text-white">
                    {opt.name} — {opt.status === "resigned" ? `Resigned ${opt.resignedAt}` : opt.post}
                  </option>
                ))}
              </select>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="text-xs font-mono text-[#ff7900] hover:underline"
              >
                Admin
              </Link>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-mono text-zinc-300 hover:border-white/30 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>

        <div className="py-8 border-b border-white/10 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {photoSrc && !imgError ? (
              <img
                src={photoSrc}
                alt={displayName}
                onError={() => setImgError(true)}
                className="h-24 w-24 rounded-2xl object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-white/5 border border-white/15 flex items-center justify-center text-2xl font-bold text-[#ff7900] shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-mono">
                {member ? (
                  <>
                    <span className="text-[#ff7900] uppercase tracking-wider font-semibold">
                      {member.position}
                    </span>
                    <span className="text-zinc-600">/</span>
                    <span className={isResigned ? "text-rose-400" : "text-emerald-400"}>
                      {isResigned ? `Resigned ${member.resignedAt}` : "Active"}
                    </span>
                    <span className="text-zinc-600">/</span>
                    <span className="text-zinc-400">Since {member.memberSince}</span>
                  </>
                ) : (
                  <span className="text-zinc-400">{userEmail}</span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {displayName}
              </h1>

              {member && (
                <p className="text-sm sm:text-base text-zinc-300">
                  {member.post}
                </p>
              )}

              {member?.quote && member.quote !== "-" && member.quote !== "." && (
                <p className="pt-1 text-xs sm:text-sm italic text-zinc-400 max-w-xl">
                  “{member.quote}”
                </p>
              )}

              {(linkedinUrl || githubUrl || instagramUrl) && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs font-mono text-zinc-400">
                  {linkedinUrl && (
                    <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff7900] transition-colors">
                      LinkedIn
                    </a>
                  )}
                  {githubUrl && (
                    <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff7900] transition-colors">
                      GitHub
                    </a>
                  )}
                  {instagramUrl && (
                    <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#ff7900] transition-colors">
                      Instagram
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {isActiveCommittee && member && (
            <div className="flex flex-col items-center sm:items-end gap-1.5 shrink-0">
              <a
                href={buildResignMailtoUrl(member)}
                onClick={handleResignClick}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-mono font-semibold text-rose-300 hover:bg-rose-500 hover:text-white transition-colors"
              >
                Resign
              </a>
              <a
                href={buildResignOutlookWebUrl(member)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-mono text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Open in Outlook Web
              </a>
            </div>
          )}
        </div>

        {member ? (
          <div className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <section className="lg:col-span-6 space-y-5">
              <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-400">
                Club Timeline
              </h2>

              <div className="relative pl-5 space-y-6 border-l border-white/15">
                {member.timeline.map((item, idx) => (
                  <div key={`${item.period}-${idx}`} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ${
                        item.phase === "RESIGNED"
                          ? "bg-rose-500"
                          : idx === member.timeline.length - 1
                            ? "bg-[#ff7900]"
                            : "bg-zinc-500"
                      }`}
                    />
                    <p className="text-xs font-mono text-[#ff7900]">{item.period}</p>
                    <p className="text-sm font-semibold text-white mt-0.5">{item.title}</p>
                    {item.detail && (
                      <p className="text-xs text-zinc-400 mt-0.5">{item.detail}</p>
                    )}
                  </div>
                ))}
              </div>

              {(member.previousJwt || member.previousCc) && (
                <dl className="pt-4 border-t border-white/10 space-y-3 text-sm">
                  {member.previousJwt && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-xs font-mono text-zinc-400">Previous JWT</dt>
                      <dd className="text-right text-zinc-200">{member.previousJwt}</dd>
                    </div>
                  )}
                  {member.previousCc && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-xs font-mono text-zinc-400">Previous CC</dt>
                      <dd className="text-right text-zinc-200">{member.previousCc}</dd>
                    </div>
                  )}
                </dl>
              )}
            </section>

            <section className="lg:col-span-6 space-y-5">
              <h2 className="text-xs font-mono uppercase tracking-widest text-zinc-400">
                MUJ Details
              </h2>

              <dl className="divide-y divide-white/10 border-t border-b border-white/10">
                {details.map((item) => (
                  <div key={item.label} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <dt className="text-xs font-mono text-zinc-400">{item.label}</dt>
                    <dd className={`text-sm text-white break-all sm:text-right ${item.mono ? "font-mono" : ""}`}>
                      {item.value ?? "Not on file"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        ) : (
          <div className="py-10 border-b border-white/10 text-sm text-zinc-400">
            Signed in with Google as <span className="text-white font-mono">{userEmail}</span>. No EC/CC club record is linked to this email yet.
          </div>
        )}

        <div className="pt-6 border-t border-white/10 flex flex-wrap items-center gap-6 text-xs font-mono text-zinc-400">
          <Link href="/events" className="hover:text-[#ff7900] transition-colors">
            Events
          </Link>
          <Link href="/certificates" className="hover:text-[#ff7900] transition-colors">
            My Certificates
          </Link>
          <Link href="/teams" className="hover:text-[#ff7900] transition-colors">
            Teams
          </Link>
        </div>
      </div>
    </div>
  );
}
