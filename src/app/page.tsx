"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import SmoothScrollProvider from "@/components/providers/SmoothScrollProvider";
import DrawLineText from "@/components/ui/draw-line-text";
import NetworkLearnBuild from "@/components/home/NetworkLearnBuild";
import { BentoGrid } from "@/components/home/BentoGrid";
import LoginTransition from "@/components/auth/LoginTransition";
import WhatIsCyberSec from "@/components/home/WhatIsCyberSec";
import FadeUpOnScroll from "@/components/ui/FadeUpOnScroll";
import {
  Calendar,
  Lock,
} from "lucide-react";

// Dynamic imports for WebGL components to ensure clean hydration & performance
const TenbinScrollShield = dynamic(
  () => import("@/components/home/TenbinScrollShield"),
  { ssr: false }
);

const VantaFogBackground = dynamic(
  () => import("@/components/ui/VantaFogBackground"),
  { ssr: false }
);

// Color presets for Vanta Fog
const THEME_PRESETS = [
  {
    name: "Cyber Orange",
    highlightColor: 0xff7900,
    midtoneColor: 0x321200,
    lowlightColor: 0x0e0603,
    baseColor: 0x090a0f,
  },
  {
    name: "Warm Amber",
    highlightColor: 0xff8c32,
    midtoneColor: 0x421800,
    lowlightColor: 0x140803,
    baseColor: 0x090a0f,
  },
  {
    name: "Electric Red-Orange",
    highlightColor: 0xe82b00,
    midtoneColor: 0x2e0800,
    lowlightColor: 0x0a0301,
    baseColor: 0x090a0f,
  },
];

export default function HomePage() {
  // Change index (0: Cyber Orange, 1: Warm Amber, 2: Electric Red-Orange) to switch fog preset
  const activeTheme = THEME_PRESETS[0];


  return (
    <SmoothScrollProvider>
      <main className="relative min-h-screen w-full max-w-full overflow-x-clip bg-[#090a0f] text-white font-sans selection:bg-[#ff7900] selection:text-black">
        {/* 1. Atmospheric Vanta Fog Background (Warm cyber amber smoke, not pitch black) */}
        <div className="fixed inset-0 z-0 h-screen w-screen pointer-events-none overflow-hidden">
          <VantaFogBackground
            highlightColor={activeTheme.highlightColor}
            midtoneColor={activeTheme.midtoneColor}
            lowlightColor={activeTheme.lowlightColor}
            baseColor={activeTheme.baseColor}
            blurFactor={0.6}
            speed={1.0}
            zoom={1.0}
          />
          {/* Subtle cyber grid pattern with gentle vignette */}
          <div className="absolute inset-0 bg-cyber-grid opacity-15 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70 pointer-events-none" />
        </div>

        {/* 2. Pinned 3D Club Shield Centerpiece (Tenbin-style scroll choreography) */}
        <TenbinScrollShield />

        {/* ------------------------------------------------------------------------ */}
        {/* HERO SECTION: Centered Layout with 3D Shield positioned ABOVE the club name */}
        {/* ------------------------------------------------------------------------ */}
        <section className="relative z-30 min-h-[100svh] w-full max-w-full flex flex-col items-center justify-center text-center px-4 sm:px-10 lg:px-20 pt-20 sm:pt-32 pb-12 sm:pb-16 pointer-events-none">
          {/* 3D Shield Perch Spacer: The 3D logo sits right here at scroll = 0, below navbar */}
          <div className="w-full h-[clamp(6.5rem,26svh,13rem)] flex items-center justify-center pointer-events-none select-none" />

          {/* Centered Hero Typography & Information */}
          <FadeUpOnScroll className="w-full max-w-4xl min-w-0 mx-auto space-y-5 sm:space-y-6 pointer-events-auto">
            {/* Draw Line Text: CYBER SPACE CLUB (Centered) */}
            <div className="flex justify-center w-full min-w-0 overflow-hidden">
              <DrawLineText color="#ff7900" className="mx-auto" />
            </div>

            {/* Subheading */}
            <h2 className="font-sans text-[clamp(1.125rem,3vw,1.875rem)] font-medium tracking-wide text-[#E2E8F0] text-center break-words">
              Manipal University Jaipur
            </h2>

            {/* Description */}
            <p className="font-sans text-[clamp(0.875rem,1.5vw,1.05rem)] leading-relaxed text-zinc-300 max-w-2xl mx-auto text-center break-words">
              The student driven cybersecurity club — advancing offensive and defensive security,
              CTF warfare, vulnerability research, and hands-on technical workshops.
            </p>

            {/* Centered Action CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
              <Link
                href="/events"
                className="inline-flex items-center justify-center gap-2.5 min-h-[44px] rounded-full bg-[#ff7900] px-7 sm:px-8 py-3 font-sans text-sm font-bold text-black transition-all duration-200 hover:bg-white hover:shadow-[0_0_25px_rgba(255,121,0,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                <Calendar className="h-4 w-4 shrink-0" />
                <span>Explore Events</span>
              </Link>

              <LoginTransition>
                <div className="inline-flex items-center justify-center gap-2.5 min-h-[44px] rounded-full border border-zinc-700 bg-zinc-950/80 px-7 sm:px-8 py-3 font-sans text-sm font-semibold text-white transition-all duration-200 hover:border-[#ff7900] hover:text-[#ff7900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] backdrop-blur-md cursor-pointer">
                  <Lock className="h-4 w-4 text-[#ff7900] shrink-0" />
                  <span>Member Login</span>
                </div>
              </LoginTransition>
            </div>

            {/* Compact Network / Learn / Build 3-Item Row (Centered) */}
            <div className="pt-4 max-w-xl mx-auto w-full min-w-0">
              <NetworkLearnBuild />
            </div>
          </FadeUpOnScroll>
        </section>


        {/* --------------------------------------------------------------------------------- */}
        {/* STAGE 4: WHAT WE OFFER / BENTO ECOSYSTEM (Shield is CENTER-TOP, Bento Beneath)   */}
        {/* --------------------------------------------------------------------------------- */}
        <div className="relative z-30 w-full pointer-events-auto bg-transparent">
          <BentoGrid />
        </div>

        {/* --------------------------------------------------------------------------------- */}
        {/* STAGE 5: WHAT IS CYBER SECURITY? (Transparent wrapper)                           */}
        {/* --------------------------------------------------------------------------------- */}
        <div className="relative z-30 bg-transparent">
          <WhatIsCyberSec />
        </div>
      </main>
    </SmoothScrollProvider>
  );
}
