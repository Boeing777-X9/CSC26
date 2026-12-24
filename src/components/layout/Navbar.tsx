"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { CscLogo } from "@/components/ui/CscLogo";
import LoginTransition from "@/components/auth/LoginTransition";
import mujLogo from "@/components/home/manipal logo without bg2 only logo.png";
import { cn } from "@/lib/utils";
import { hasAccessibleMemberRow, isAdminEmail } from "@/lib/crud";
import { syncVisitorIdentity } from "@/lib/trackSocialClick";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
  { label: "Teams", href: "/teams" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberUser, setMemberUser] = useState<User | null>(null);
  const [isClubMember, setIsClubMember] = useState(false);
  const supabase = useMemo(() => createClient(), []);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const prefetchCoreRoutes = () => {
      for (const link of navLinks) {
        if (link.href !== pathname) {
          router.prefetch(link.href);
        }
      }
    };

    const win = typeof window !== "undefined" ? (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }) : null;

    if (win?.requestIdleCallback) {
      const idleId = win.requestIdleCallback(prefetchCoreRoutes, { timeout: 400 });
      return () => {
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = globalThis.setTimeout(prefetchCoreRoutes, 150);
    return () => globalThis.clearTimeout(timerId);
  }, [router, pathname]);

  useEffect(() =>
  {
    syncVisitorIdentity(memberUser?.id);
  }, [memberUser?.id]);

  useEffect(() =>
  {
    let active = true;

    const resolveRole = async () =>
    {
      if (!memberUser)
      {
        if (active)
        {
          setIsClubMember(false);
        }
        return;
      }

      const [hasMember, isAdmin] = await Promise.all(
      [
        hasAccessibleMemberRow(supabase),
        isAdminEmail(supabase, memberUser.email)
      ]);

      if (active)
      {
        setIsClubMember(hasMember || isAdmin);
      }
    };

    resolveRole();

    return () =>
    {
      active = false;
    };
  }, [memberUser, supabase]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    let active = true;

    const syncUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;
      if (!session?.user) {
        setMemberUser(null);
        return;
      }
      setMemberUser(session.user);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (active) {
        setMemberUser(user ?? null);
      }
    };

    syncUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setMemberUser(session?.user ?? null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const memberLabel = (
    (memberUser?.user_metadata?.full_name as string | undefined) ||
    (memberUser?.user_metadata?.name as string | undefined) ||
    memberUser?.email?.split("@")[0] ||
    "Member"
  ).split(" ")[0];

  if (pathname.startsWith("/docs")) {
    return null;
  }

  const isLinkActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-2.5 sm:top-3.5 z-50 w-full px-3 sm:px-6 pointer-events-none select-none">
      <div className="mx-auto max-w-[920px] pointer-events-auto">
        <div className="flex items-center justify-between gap-2.5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center rounded-2xl lg:rounded-full bg-black/60 backdrop-blur-xl border border-white/10 px-3.5 sm:px-5 py-2 min-w-0">
          {/* Logo */}
          <div className="flex items-center lg:justify-self-start min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 sm:gap-2.5 group rounded-full pr-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] shrink-0"
            >
              <CscLogo size={32} showText={false} />
              <span className="font-mono font-semibold text-[11px] sm:text-xs lg:text-[13.5px] tracking-wide uppercase text-white whitespace-nowrap truncate">
                CYBER SPACE CLUB
              </span>
            </Link>
          </div>

          {/* Desktop Links (>= 1024px) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center justify-center lg:justify-self-center gap-5 xl:gap-7"
          >
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative inline-flex items-center justify-center py-1 px-2 text-xs sm:text-[13px] lg:text-[13.5px] font-medium rounded-md transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900]",
                    active ? "text-white" : "text-white/85 hover:text-white"
                  )}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-1/2 -translate-x-1/2 -bottom-0.5 h-[2px] w-4 rounded-full bg-[#ff7900]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: Always keep Member Login visible + MUJ logo on desktop + Hamburger below 1024px */}
          <div className="flex items-center justify-end lg:justify-self-end gap-2.5 sm:gap-3.5 shrink-0">
            {memberUser ? (
              <Link
                href={isClubMember ? "/member" : "/member/events"}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#ff7900]/40 bg-[#ff7900]/15 hover:bg-[#ff7900]/25 px-3.5 sm:px-[18px] py-1.5 text-[11px] sm:text-[13px] font-semibold text-white transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900]"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="max-w-[80px] sm:max-w-none truncate">{memberLabel}</span>
              </Link>
            ) : (
              <LoginTransition href="/login">
                <span className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#ff7900] to-[#ff9533] px-3.5 sm:px-[18px] py-1.5 text-[11px] sm:text-[13px] font-bold text-neutral-950 shadow-[0_0_18px_rgba(255,121,0,0.45)] hover:shadow-[0_0_24px_rgba(255,121,0,0.75)] hover:brightness-110 transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  Member Login
                </span>
              </LoginTransition>
            )}

            <div className="hidden lg:flex border-l border-white/10 pl-3 xl:pl-3.5 items-center">
              <Image
                src={mujLogo}
                alt="Manipal University Jaipur"
                width={36}
                height={36}
                sizes="36px"
                className="h-9 w-9 object-contain shrink-0 opacity-90"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] cursor-pointer"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-panel"
            >
              <div className="w-4 h-3 flex flex-col justify-between items-center">
                <span
                  className={cn(
                    "h-0.5 w-full bg-current rounded-full transition-all duration-200 origin-center",
                    mobileMenuOpen && "translate-y-[5px] rotate-45 bg-[#ff7900]"
                  )}
                />
                <span
                  className={cn(
                    "h-0.5 w-full bg-current rounded-full transition-all duration-200 origin-center",
                    mobileMenuOpen && "-translate-y-[5px] -rotate-45 bg-[#ff7900]"
                  )}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Slide-down Drawer (< 1024px) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-panel"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="lg:hidden mt-2 rounded-2xl border border-white/10 bg-black/85 backdrop-blur-xl p-3 sm:p-4 shadow-2xl"
            >
              <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
                {navLinks.map((link) => {
                  const active = isLinkActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "min-h-[44px] px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors duration-200 flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900]",
                        active
                          ? "text-white bg-white/10"
                          : "text-white/85 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <span className="relative flex items-center gap-2">
                        {link.label}
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#ff7900]" />
                        )}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
