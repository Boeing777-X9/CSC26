"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { useLenisScroll } from "@/components/providers/SmoothScrollProvider";
import FadeUpOnScroll from "@/components/ui/FadeUpOnScroll";
import {
  Trophy,
  Swords,
  Laptop,
  Mic,
  Briefcase,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";

interface OfferItem {
  id: string;
  slug: string;
  tabTitle: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  details: string[];
  footerNote: string;
  hasExploreLink?: boolean;
  prizeStats?: {
    headline: string;
    headlineLabel: string;
    breakdown: { label: string; amount: string }[];
  };
}

const OFFER_ITEMS: OfferItem[] = [
  {
    id: "prize-pools",
    slug: "prize-pools",
    tabTitle: "Prize Pools",
    icon: Trophy,
    eyebrow: "FLAGSHIP INCENTIVES",
    title: "Cash Prizes, Hackathons & Bounties",
    description:
      "Substantial cash prize pools, bug bounties, and tech rewards distributed across club-hosted hackathons, campus CTF tournaments, and vulnerability hunts throughout the year.",
    details: ["Open to all MUJ students & participants"],
    footerNote: "",
    prizeStats: {
      headline: "₹1,00,000+",
      headlineLabel: "Prize Pools",
      breakdown: [
        { label: "Flagship CTF", amount: "₹50,000+" },
        { label: "Hackathons", amount: "₹35,000+" },
        { label: "Bounties & Mini-CTF", amount: "₹15,000+" },
      ],
    },
  },
  {
    id: "ctfs",
    slug: "ctfs",
    tabTitle: "CTFs & Ethical Hacking",
    icon: Swords,
    eyebrow: "ARENA",
    title: "CTFs & Ethical Hacking",
    description:
      "High-intensity Jeopardy and Attack-Defense CTF battles, penetration testing challenges, and ethical hacking tournaments.",
    details: ["PWN / BINARY", "WEB EXPLOIT", "REVERSE ENG", "CRYPTO"],
    footerNote: "",
  },
  {
    id: "workshops",
    slug: "workshops",
    tabTitle: "Hackathons & Workshops",
    icon: Laptop,
    eyebrow: "PRACTICAL",
    title: "Hackathons & Workshops",
    description:
      "Intensive developer hackathons, zero-fluff live security labs, and hands-on skill development from beginner to advanced.",
    details: ["Burp Suite", "Wireshark", "Ghidra", "Docker"],
    footerNote: "",
  },
  {
    id: "talks",
    slug: "talks",
    tabTitle: "Industry & Alumni Talks",
    icon: Mic,
    eyebrow: "KEYNOTES & FIRESIDE CHATS",
    title: "Industry & Alumni Talks",
    description:
      "Gain direct insights, defense cyber briefings, and technical mentorship from senior security engineers and accomplished alumni at world-leading organizations.",
    details: ["Cisco", "Google", "Adobe", "DRDO", "& More"],
    footerNote: "",
  },
  {
    id: "careers",
    slug: "careers",
    tabTitle: "Career Launchpad",
    icon: Briefcase,
    eyebrow: "CAREER LAUNCHPAD",
    title: "Internship & Interview Opportunities",
    description:
      "Connect directly with cyber firms and tech companies through alumni referrals, mock technical interview sessions, resume reviews, and verified skill badges.",
    details: [
      "Mock Tech Rounds",
      "Alumni Fast-Track",
      "CV & Portfolio Roast",
    ],
    footerNote: "",
    hasExploreLink: true,
  },
];

// Dial geometry constants (angles in degrees around the left-side arc)
const DIAL_ANGLES = [-36, -18, 0, 18, 36];
const DIAL_HEIGHT = 340;
const DIAL_CX = -175;
const DIAL_CY = DIAL_HEIGHT / 2;
const DIAL_R = 220;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export const BentoGrid: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const lenis = useLenisScroll();
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (typeof window !== "undefined" && window.innerWidth < 768) return;
    const clamped = Math.max(0, Math.min(0.999, latest));
    const nextIndex = Math.floor(clamped * OFFER_ITEMS.length);
    setActiveIndex((prev) => (prev !== nextIndex ? nextIndex : prev));
  });

  const activeItem = OFFER_ITEMS[activeIndex] ?? OFFER_ITEMS[0];
  const activeAngle = DIAL_ANGLES[activeIndex] ?? 0;

  const handleSelectItem = (index: number, shouldScroll = true) => {
    setActiveIndex(index);

    if (
      shouldScroll &&
      sectionRef.current &&
      typeof window !== "undefined" &&
      window.innerWidth >= 768
    ) {
      const rect = sectionRef.current.getBoundingClientRect();
      const sectionTop = window.scrollY + rect.top;
      const scrollableDistance = Math.max(
        1,
        sectionRef.current.offsetHeight - window.innerHeight
      );
      const targetProgress = (index + 0.45) / OFFER_ITEMS.length;
      const targetY = sectionTop + targetProgress * scrollableDistance;

      if (lenis) {
        lenis.scrollTo(targetY, { duration: 0.6 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    }
  };

  // SVG Dial Arc coordinates
  const arcStart = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, -42);
  const arcEnd = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, 42);
  const activeArcStart = polarToCartesian(
    DIAL_CX,
    DIAL_CY,
    DIAL_R,
    Math.max(-42, activeAngle - 9)
  );
  const activeArcEnd = polarToCartesian(
    DIAL_CX,
    DIAL_CY,
    DIAL_R,
    Math.min(42, activeAngle + 9)
  );
  const indicatorPos = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, activeAngle);

  return (
    <section
      ref={sectionRef}
      className="relative py-16 md:py-0 md:h-[250vh]"
    >
      <FadeUpOnScroll className="md:sticky md:top-16 md:min-h-[calc(100vh-4rem)] flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:py-10 min-w-0">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 md:mb-12 space-y-2.5 min-w-0">
          <h2 className="text-[clamp(1.75rem,4.5vw,3rem)] font-black text-white tracking-tight break-words">
            Real Opportunities.{" "}
            <span className="text-[#ff7900]">Real Impact.</span>
          </h2>
          <p className="text-zinc-400 text-[clamp(0.875rem,1.5vw,1rem)] max-w-2xl mx-auto leading-relaxed break-words">
            From ₹1,00,000+ prize pools and high-stakes CTFs to hands-on
            workshops, keynotes with industry giants, and career-launching
            internships.
          </p>
        </div>

        {/* Mobile Horizontal Scrollable Tab Row (<768px with scroll snap) */}
        <div
          role="tablist"
          aria-label="What we offer"
          className="flex md:hidden flex-row overflow-x-auto snap-x snap-mandatory no-scrollbar gap-2 mb-6 pb-1 max-w-full"
        >
          {OFFER_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectItem(idx, false)}
                className={`snap-start flex items-center gap-2.5 min-h-[44px] px-4 py-2.5 text-left transition-colors duration-200 shrink-0 whitespace-nowrap border-b-[3px] rounded-t-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] cursor-pointer ${
                  isActive
                    ? "border-[#ff7900] bg-white/[0.04] text-[#ff7900]"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="w-4 h-4 text-[#ff7900] shrink-0" />
                <span className="text-sm font-semibold tracking-tight">
                  {item.tabTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Two-Column Desktop Dial + Terminal Panel */}
        <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-center">
          {/* LEFT (≈35%): Scroll-Driven Rotary Dial (Desktop) */}
          <div className="hidden md:block w-[35%] relative select-none">
            <div
              className="relative w-full"
              style={{ height: `${DIAL_HEIGHT}px` }}
            >
              {/* SVG Rotary Arc & Tick Marks */}
              <svg
                width="70"
                height={DIAL_HEIGHT}
                viewBox={`0 0 70 ${DIAL_HEIGHT}`}
                className="absolute left-0 top-0 overflow-visible pointer-events-none"
                aria-hidden="true"
              >
                {/* Base curved arc */}
                <path
                  d={`M ${arcStart.x} ${arcStart.y} A ${DIAL_R} ${DIAL_R} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.10)"
                  strokeWidth="1.5"
                />

                {/* Highlighted active arc segment */}
                <path
                  d={`M ${activeArcStart.x} ${activeArcStart.y} A ${DIAL_R} ${DIAL_R} 0 0 1 ${activeArcEnd.x} ${activeArcEnd.y}`}
                  fill="none"
                  stroke="#ff7900"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity={0.85}
                />

                {/* Radial tick marks pointing inward */}
                {Array.from({ length: 25 }).map((_, i) => {
                  const angle = -42 + (i / 24) * 84;
                  const isMajor = i % 6 === 0;
                  const inner = polarToCartesian(
                    DIAL_CX,
                    DIAL_CY,
                    DIAL_R - (isMajor ? 10 : 5),
                    angle
                  );
                  const outer = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, angle);
                  const isNearActive = Math.abs(angle - activeAngle) < 7;

                  return (
                    <line
                      key={i}
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={
                        isNearActive
                          ? "#ff7900"
                          : isMajor
                            ? "rgba(255,255,255,0.28)"
                            : "rgba(255,255,255,0.12)"
                      }
                      strokeWidth={isNearActive ? "1.75" : "1"}
                    />
                  );
                })}

                {/* Dial item node dots */}
                {DIAL_ANGLES.map((angle, idx) => {
                  const pos = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, angle);
                  const isActive = idx === activeIndex;
                  return (
                    <circle
                      key={idx}
                      cx={pos.x}
                      cy={pos.y}
                      r={isActive ? 4 : 2.5}
                      fill={isActive ? "#ff7900" : "rgba(255,255,255,0.28)"}
                    />
                  );
                })}

                {/* Animated active dial pointer ring */}
                <motion.circle
                  initial={{ cx: indicatorPos.x, cy: indicatorPos.y }}
                  animate={{ cx: indicatorPos.x, cy: indicatorPos.y }}
                  transition={{ type: "spring", stiffness: 300, damping: 28 }}
                  r={8}
                  fill="none"
                  stroke="#ff7900"
                  strokeWidth="1.5"
                  opacity={0.85}
                />
              </svg>

              {/* Dial Labels positioned at exact node Y & X along the arc */}
              <div role="tablist" aria-label="What we offer">
                {OFFER_ITEMS.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  const angle = DIAL_ANGLES[idx] ?? 0;
                  const pos = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_R, angle);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectItem(idx, true)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      style={{
                        top: `${pos.y}px`,
                        left: `${pos.x + 14}px`,
                        width: `calc(100% - ${pos.x + 14}px)`,
                      }}
                      className="group absolute -translate-y-1/2 flex items-center min-h-[44px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] rounded-r-lg cursor-pointer"
                    >
                      {/* Connector hairline from dial node to item */}
                      <span
                        aria-hidden="true"
                        className={`h-px transition-all duration-200 shrink-0 mr-3 ${
                          isActive
                            ? "w-5 bg-[#ff7900]"
                            : "w-2.5 bg-white/15 group-hover:w-4 group-hover:bg-white/35"
                        }`}
                      />

                      <span
                        className={`flex items-center gap-2.5 px-3.5 py-2 rounded-r-lg transition-all duration-200 w-full border-l-[3px] ${
                          isActive
                            ? "border-[#ff7900] bg-gradient-to-r from-[#ff7900]/[0.10] via-white/[0.03] to-transparent text-[#ff7900]"
                            : "border-transparent text-zinc-500 group-hover:text-zinc-200"
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#ff7900] shrink-0" />
                        <span className="text-sm lg:text-[15px] font-semibold tracking-tight truncate">
                          {item.tabTitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT (≈65%): Terminal Window Panel */}
          <div
            role="tabpanel"
            className="w-full min-w-0 md:w-[65%] bg-[#0d0d0d] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden flex flex-col md:min-h-[340px]"
          >
            {/* Terminal Top Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[rgba(255,255,255,0.08)] flex items-center gap-3 shrink-0 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              </div>
              <span className="font-mono text-xs text-zinc-400 tracking-wide truncate">
                $ csc --show {activeItem.slug}
              </span>
            </div>

            {/* Terminal Body */}
            <div className="p-5 sm:p-8 flex-1 flex flex-col justify-center min-w-0">
              <motion.div
                key={activeItem.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="space-y-5 min-w-0"
              >
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#ff7900]">
                  {activeItem.eyebrow}
                </p>

                {activeItem.prizeStats && (
                  <div className="space-y-4">
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span className="text-[clamp(2rem,5vw,3rem)] font-black tracking-tight text-[#ff7900]">
                        {activeItem.prizeStats.headline}
                      </span>
                      <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                        {activeItem.prizeStats.headlineLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 min-[480px]:flex min-[480px]:flex-wrap min-[480px]:items-center min-[480px]:gap-y-3">
                      {activeItem.prizeStats.breakdown.map((stat, idx) => (
                        <React.Fragment key={stat.label}>
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="h-8 w-px bg-white/10 mx-5 hidden sm:inline-block"
                            />
                          )}
                          <div className="min-[480px]:pr-5 sm:pr-0 min-w-0">
                            <div className="font-mono text-[11px] text-zinc-400">
                              {stat.label}
                            </div>
                            <div className="text-base sm:text-lg font-bold text-white mt-0.5">
                              {stat.amount}
                            </div>
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 min-w-0">
                  <h3 className="text-[clamp(1.25rem,3vw,1.875rem)] font-bold text-white tracking-tight break-words">
                    {activeItem.title}
                  </h3>

                  <p className="text-zinc-400 text-[clamp(0.875rem,1.4vw,1rem)] leading-relaxed max-w-2xl break-words">
                    {activeItem.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[rgba(255,255,255,0.08)] flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-xs sm:text-[13px] tracking-wide text-zinc-300 flex flex-wrap items-center gap-y-1">
                    {activeItem.details.map((detail, idx) => (
                      <React.Fragment key={detail}>
                        {idx > 0 && (
                          <span className="text-[#ff7900] mx-2.5" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>{detail}</span>
                      </React.Fragment>
                    ))}
                  </p>

                  {activeItem.hasExploreLink && (
                    <Link
                      href="/events"
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2 font-mono text-xs font-bold text-[#ff7900] hover:text-white transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] shrink-0"
                    >
                      <span>Explore Events</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </FadeUpOnScroll>
    </section>
  );
};
