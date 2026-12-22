"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { User } from "lucide-react";
import PixelTransition from "@/components/ui/PixelTransition";
import "@/app/globals.css";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { getPublicTeamRoster, type PublicRosterMember } from "@/lib/crud";
import {
  facultyCoordinators,
  dswMembers,
  advisoryBoard,
  executiveBoard,
  communityManagers,
  heads,
  jointHeads,
  seniorCoordinators,
  type PublicMember,
  type TimelineEntry
} from "@/data/publicTeam";
import { trackSocialClick } from "@/lib/trackSocialClick";

interface FlipCardProps
{
  name: string;
  role: string;
  photo?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
  quote?: string;
  memberSince?: string;
  timeline?: TimelineEntry[];
  disableFlip?: boolean;
  priority?: boolean;
}

const LinkedInIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const GitHubIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const InstagramIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.07M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

const sanitizeUrl = (type: "linkedin" | "instagram" | "github", value?: string): string =>
{
  if (!value)
  {
    return "";
  }
  if (value.startsWith("http"))
  {
    return value;
  }
  if (type === "instagram")
  {
    return `https://instagram.com/${value.replace("@", "")}`;
  }
  if (type === "linkedin" && value.includes("linkedin.com"))
  {
    return `https://${value}`;
  }
  if (type === "github" && !value.includes("github.com"))
  {
    return `https://github.com/${value}`;
  }
  return `https://${value}`;
};

const optimizePhotoUrl = (url?: string): string =>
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

  if (/(?:^|\/)[^/]*\bw_\d+/.test(cleanPath))
  {
    return url;
  }

  return `${base}/image/upload/f_auto,q_auto:good,w_500,c_limit/${cleanPath}`;
};

const SectionHeader = ({ title }: { title: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    viewport={{ once: true, amount: 0.3, margin: "0px 0px -80px 0px" }}
    transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
    className="relative mb-6 sm:mb-8 w-full flex flex-col items-center justify-center select-none"
  >
    <h2 className="font-cyber text-3xl sm:text-4xl md:text-5xl font-black uppercase text-center tracking-wider bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,140,50,0.4)] py-1">
      {title}
    </h2>
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.3, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 1.0, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="h-[2px] w-32 mx-auto mt-2 bg-gradient-to-r from-transparent via-orange-500 to-transparent rounded-full origin-center"
    />
  </motion.div>
);

function FlipCard({
  name,
  role,
  photo,
  linkedin,
  github,
  instagram,
  quote,
  memberSince,
  timeline,
  disableFlip = false,
  priority = false
}: FlipCardProps)
{
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const tiltRafRef = useRef<number>(0);

  const safeLinkedin = sanitizeUrl("linkedin", linkedin);
  const safeInstagram = sanitizeUrl("instagram", instagram);
  const safeGithub = sanitizeUrl("github", github);

  const hasLinks = safeLinkedin || safeGithub || safeInstagram;
  const optimizedPhoto = optimizePhotoUrl(photo);
  const showPhoto = optimizedPhoto && !imgFailed;

  const cleanQuote = quote && quote.trim() !== "" && quote !== "-" && quote.trim() !== "." ? quote.trim() : "";
  const hasTimeline = Boolean(timeline && timeline.length > 0);
  const canFlip = !disableFlip && (Boolean(cleanQuote) || hasTimeline);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) =>
  {
    const el = cardRef.current;
    if (!el) return;

    if (e.target && (e.target as HTMLElement).closest('[data-no-flip="true"]'))
    {
      if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
      el.style.transform = "rotateX(0deg) rotateY(0deg)";
      return;
    }

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
    tiltRafRef.current = requestAnimationFrame(() =>
    {
      const rect = el.getBoundingClientRect();
      const rx = (clientY - rect.top - rect.height / 2) / -20;
      const ry = (clientX - rect.left - rect.width / 2) / 20;
      el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
  };

  const handleMouseLeave = () =>
  {
    if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
    if (cardRef.current)
    {
      cardRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
  };

  const frontContent = (
    <div className="relative w-full h-full bg-neutral-950/70 flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 group-hover:border-orange-500/60 shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-300">
      <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/15 via-white/5 to-transparent pointer-events-none z-10" />

      <div className="absolute inset-0 w-full h-full">
        {showPhoto ? (
          <img
            src={optimizedPhoto}
            alt={name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-white/10 via-neutral-900/80 to-[#0a0a0f]">
            <div className="w-20 h-20 rounded-full bg-[#ff7900]/10 border border-[#ff7900]/30 flex items-center justify-center shadow-[0_0_24px_rgba(255,121,0,0.15)]">
              {(() => {
                const initials = name
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0].toUpperCase())
                  .join("");
                return initials ? (
                  <span className="font-mono text-2xl font-bold tracking-wider text-[#ff7900]">
                    {initials}
                  </span>
                ) : (
                  <User className="w-9 h-9 text-[#ff7900]/80" />
                );
              })()}
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

      <div className="relative z-20 p-5 space-y-1 text-left">
        <div className="text-base font-bold text-white group-hover:text-orange-400 transition-colors drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{name}</div>
        <div className="w-8 h-[2px] bg-gradient-to-r from-[#ff7900] to-amber-300 rounded-full" />
        <div className="text-[10px] uppercase tracking-widest text-slate-300 font-mono">{role}</div>

        {(hasLinks || memberSince) && (
          <div className="flex items-center justify-between gap-2 pt-2 relative z-30 pointer-events-auto">
            {hasLinks && (
              <div data-no-flip="true" className="flex gap-2">
                {safeLinkedin && (
                  <a
                    data-no-flip="true"
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} LinkedIn`}
                    onClick={(e) =>
                    {
                      e.stopPropagation();
                      trackSocialClick(
                      {
                        targetName: name,
                        targetRole: role,
                        platform: "linkedin",
                        targetUrl: safeLinkedin,
                        sourcePage: "/teams"
                      });
                    }}
                    className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10"
                  >
                    <LinkedInIcon />
                  </a>
                )}
                {safeGithub && (
                  <a
                    data-no-flip="true"
                    href={safeGithub}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} GitHub`}
                    onClick={(e) =>
                    {
                      e.stopPropagation();
                      trackSocialClick(
                      {
                        targetName: name,
                        targetRole: role,
                        platform: "github",
                        targetUrl: safeGithub,
                        sourcePage: "/teams"
                      });
                    }}
                    className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10"
                  >
                    <GitHubIcon />
                  </a>
                )}
                {safeInstagram && (
                  <a
                    data-no-flip="true"
                    href={safeInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} Instagram`}
                    onClick={(e) =>
                    {
                      e.stopPropagation();
                      trackSocialClick(
                      {
                        targetName: name,
                        targetRole: role,
                        platform: "instagram",
                        targetUrl: safeInstagram,
                        sourcePage: "/teams"
                      });
                    }}
                    className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10"
                  >
                    <InstagramIcon />
                  </a>
                )}
              </div>
            )}
            {memberSince && (
              <span className="ml-auto text-[9px] font-mono uppercase tracking-wider text-zinc-400/75 whitespace-nowrap">
                Since {memberSince}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (!canFlip)
  {
    return (
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="w-full h-full"
        style={
        {
          perspective: "1200px",
          transformStyle: "preserve-3d",
          transition: "transform 0.1s ease-out",
        }}
      >
        <div className="w-full h-full rounded-2xl border border-white/20 hover:border-orange-500/60 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-300 bg-neutral-950/70">
          {frontContent}
        </div>
      </div>
    );
  }

  const backContent = (
    <div className="w-full h-full bg-gradient-to-b from-[#13151f] via-[#0b0d14] to-[#07080c] p-3.5 flex flex-col justify-between select-none relative overflow-hidden">
      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider pb-1.5 border-b border-white/10 shrink-0">
        <span className="text-[#ff7900] font-semibold">Timeline</span>
        {memberSince && <span className="text-zinc-500">Since {memberSince}</span>}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto py-2 pr-0.5 flex flex-col [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="my-auto w-full space-y-2.5">
          {hasTimeline && (
            <div className="relative ml-1.5 pl-3 space-y-2 border-l border-white/15 text-left">
              {timeline?.map((step, index) => (
                <div key={`${step.period}-${index}`} className="relative">
                  <span className="absolute -left-[16.5px] top-[4px] h-2 w-2 rounded-full bg-[#ff7900] ring-2 ring-[#0b0d14]" />
                  <div className="text-[9px] font-mono leading-tight flex flex-wrap items-center gap-x-1.5">
                    <span className="font-bold text-[#ff7900]">{step.phase}</span>
                    <span className="text-zinc-500">&middot;</span>
                    <span className="text-zinc-400">{step.period}</span>
                  </div>
                  <div className="text-[11px] font-medium text-white leading-tight mt-0.5">
                    {step.detail || step.phase}
                  </div>
                </div>
              ))}
            </div>
          )}

          {cleanQuote && (
            <p className="text-[10.5px] text-zinc-300/90 leading-snug border-t border-white/10 pt-2 text-left">
              “{cleanQuote}”
            </p>
          )}
        </div>
      </div>

      <div className="pt-1.5 border-t border-white/10 text-left shrink-0">
        <div className="text-xs font-bold text-white leading-tight truncate">{name}</div>
        <div className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 leading-tight truncate mt-0.5">{role}</div>
      </div>
    </div>
  );

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="w-full h-full"
      style={
      {
        perspective: "1200px",
        transformStyle: "preserve-3d",
        transition: "transform 0.1s ease-out",
      }}
    >
      <PixelTransition
        firstContent={frontContent}
        secondContent={backContent}
        gridSize={8}
        pixelColor="#ff7900"
        animationStepDuration={0.4}
        aspectRatio="0"
        className="w-full h-full rounded-2xl border border-white/20 hover:border-orange-500/60 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] bg-neutral-950/70 transition-all duration-300"
      />
    </div>
  );
}

function classifyDbMemberSection(row: PublicRosterMember): "ec" | "cm" | "heads" | "joint" | "senior"
{
  if (row.position === "EC")
  {
    return "ec";
  }
  const lowerPost = row.post.toLowerCase();
  if (lowerPost.includes("community manager"))
  {
    return "cm";
  }
  if (lowerPost.startsWith("head"))
  {
    return "heads";
  }
  if (lowerPost.includes("joint head") || lowerPost.includes("team"))
  {
    return "joint";
  }
  return "senior";
}

function mergeStaticWithDb(
  staticList: PublicMember[],
  dbByName: Map<string, PublicRosterMember>
): PublicMember[]
{
  const result: PublicMember[] = [];
  for (const member of staticList)
  {
    const dbRow = dbByName.get(member.name.trim().toLowerCase());
    if (dbRow?.status === "resigned")
    {
      continue;
    }
    if (!dbRow)
    {
      result.push(member);
      continue;
    }
    result.push(
    {
      ...member,
      post: dbRow.post || member.post,
      photo: dbRow.photo ?? member.photo,
      quote: dbRow.quote ?? member.quote,
      linkedin: dbRow.linkedin ?? member.linkedin,
      instagram: dbRow.instagram ?? member.instagram,
      github: dbRow.github ?? member.github,
      memberSince: dbRow.member_since || member.memberSince,
      timeline: dbRow.timeline.length > 0 ? dbRow.timeline : member.timeline
    });
  }
  return result;
}

export default function TeamPage()
{
  const supabase = useMemo(() => createClient(), []);
  const [dbRoster, setDbRoster] = useState<PublicRosterMember[]>([]);

  useEffect(() =>
  {
    let active = true;
    getPublicTeamRoster(supabase).then(({ data }) =>
    {
      if (active && data.length > 0)
      {
        setDbRoster(data);
      }
    });
    return () =>
    {
      active = false;
    };
  }, [supabase]);

  const {
    activeExecBoard,
    activeCommunityManagers,
    activeHeads,
    activeJointHeads,
    activeSeniorCoordinators
  } = useMemo(() =>
  {
    if (dbRoster.length === 0)
    {
      return (
      {
        activeExecBoard: executiveBoard,
        activeCommunityManagers: communityManagers,
        activeHeads: heads,
        activeJointHeads: jointHeads,
        activeSeniorCoordinators: seniorCoordinators
      });
    }

    const dbByName = new Map<string, PublicRosterMember>();
    for (const row of dbRoster)
    {
      dbByName.set(row.name.trim().toLowerCase(), row);
    }

    const staticNames = new Set<string>(
    [
      ...executiveBoard,
      ...communityManagers,
      ...heads,
      ...jointHeads,
      ...seniorCoordinators
    ].map((m) => m.name.trim().toLowerCase()));

    const mergedExec = mergeStaticWithDb(executiveBoard, dbByName);
    const mergedCm = mergeStaticWithDb(communityManagers, dbByName);
    const mergedHeads = mergeStaticWithDb(heads, dbByName);
    const mergedJoint = mergeStaticWithDb(jointHeads, dbByName);
    const mergedSenior = mergeStaticWithDb(seniorCoordinators, dbByName);

    for (const row of dbRoster)
    {
      if (row.status === "resigned")
      {
        continue;
      }
      if (staticNames.has(row.name.trim().toLowerCase()))
      {
        continue;
      }
      const converted: PublicMember =
      {
        name: row.name,
        post: row.post,
        photo: row.photo ?? "",
        quote: row.quote ?? undefined,
        linkedin: row.linkedin ?? undefined,
        instagram: row.instagram ?? undefined,
        github: row.github ?? undefined,
        memberSince: row.member_since,
        timeline: row.timeline
      };
      const section = classifyDbMemberSection(row);
      if (section === "ec")
      {
        mergedExec.push(converted);
      }
      else if (section === "cm")
      {
        mergedCm.push(converted);
      }
      else if (section === "heads")
      {
        mergedHeads.push(converted);
      }
      else if (section === "joint")
      {
        mergedJoint.push(converted);
      }
      else
      {
        mergedSenior.push(converted);
      }
    }

    return (
    {
      activeExecBoard: mergedExec,
      activeCommunityManagers: mergedCm,
      activeHeads: mergedHeads,
      activeJointHeads: mergedJoint,
      activeSeniorCoordinators: mergedSenior
    });
  }, [dbRoster]);

  const execTopTwo = activeExecBoard.slice(0, 2);
  const execRest = activeExecBoard.slice(2);

  return (
    <div className="relative w-full pt-24 sm:pt-28 pb-16 text-[#eeeeee] overflow-x-clip bg-transparent selection:bg-orange-500/30 selection:text-orange-200">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-orange-500/20 via-amber-600/10 to-transparent rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[35%] left-[-250px] w-[650px] h-[650px] bg-orange-600/15 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[65%] right-[-250px] w-[650px] h-[650px] bg-orange-500/15 rounded-full blur-[160px] pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-14 md:gap-16 justify-center items-center max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex flex-col justify-center items-center w-full mt-2 mb-2 relative">
          <div className="absolute inset-0 bg-orange-500/15 blur-3xl rounded-full scale-75 pointer-events-none" />
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-black text-center tracking-tighter text-white drop-shadow-[0_0_35px_rgba(249,115,22,0.4)]">
            BEHIND THE <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">SCENES</span>
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base md:text-lg font-medium tracking-[0.2em] uppercase text-center">
            The minds powering Cyber Space Club
          </p>
        </div>

        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-neutral-950/40 border border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.15)]">
          <SectionHeader title="Faculty Coordinators" />
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[1024px] mx-auto">
            {facultyCoordinators.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} disableFlip priority />
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-neutral-950/40 border border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.15)]">
          <SectionHeader title="Directorate of Student's Welfare" />
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[780px] mx-auto">
            {dswMembers.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} disableFlip priority />
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-gradient-to-b from-orange-500/15 via-neutral-950/60 to-black/80 border border-orange-500/30 backdrop-blur-2xl shadow-[0_8px_40px_rgba(249,115,22,0.15),inset_0_1px_1px_rgba(255,255,255,0.2)]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent rounded-full" />
          <SectionHeader title="Executive Committee" />

          <div className="flex flex-col sm:flex-row justify-center items-center gap-6 sm:gap-8 mb-8 w-full">
            {execTopTwo.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} priority />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[1024px] mx-auto">
            {execRest.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} priority />
              </div>
            ))}
          </div>
        </div>

        {[
          { title: "ADVISORY BOARD", data: advisoryBoard, disableFlip: true, priority: true, maxW: "max-w-[1024px]" },
          { title: "COMMUNITY MANAGERS", data: activeCommunityManagers, maxW: "max-w-[1024px]" },
          { title: "HEADS", data: activeHeads, maxW: "max-w-[1024px]" },
          { title: "JOINT HEADS", data: activeJointHeads, maxW: "max-w-[1280px]" },
          { title: "SENIOR CO-ORDINATORS", data: activeSeniorCoordinators, maxW: "max-w-[1280px]" },
        ].map((section, idx) => (
          <div key={idx} className="flex flex-col justify-center items-center w-full px-2 sm:px-4">
            <SectionHeader title={section.title} />
            <div className={`flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full ${section.maxW} mx-auto`}>
              {section.data.map((member, i) => (
                <div className="w-[220px] h-[300px]" key={i}>
                  <FlipCard {...member} role={member.post} disableFlip={section.disableFlip} priority={section.priority} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
