"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { CscLogo } from "@/components/ui/CscLogo";
import LoginTransition from "@/components/auth/LoginTransition";
import mujLogo from "@/components/home/manipal logo without bg2 only logo.png";
import { cn } from "@/lib/utils";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
  { label: "Membership", href: "/membership" },
  { label: "Teams", href: "/teams" },
];

export default function Navbar()
{
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberUser, setMemberUser] = useState<User | null>(null);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() =>
  {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() =>
  {
    let active = true;

    const syncUser = async () =>
    {
      const { data: { user } } = await supabase.auth.getUser();
      if (active)
      {
        setMemberUser(user ?? null);
      }
    };

    syncUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) =>
    {
      if (active)
      {
        setMemberUser(session?.user ?? null);
      }
    });

    return () =>
    {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const memberLabel =
    ((memberUser?.user_metadata?.full_name as string | undefined) ||
      (memberUser?.user_metadata?.name as string | undefined) ||
      memberUser?.email?.split("@")[0] ||
      "Member").split(" ")[0];

  if (pathname.startsWith("/docs"))
  {
    return null;
  }

  const isLinkActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-3 sm:top-4 z-50 w-full px-3 sm:px-6 pointer-events-none select-none">
      <div className="mx-auto max-w-6xl pointer-events-auto">
        <div className="flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:items-center rounded-2xl md:rounded-full bg-black/50 backdrop-blur-xl border border-white/10 px-4 sm:px-5 py-2">
          <div className="flex items-center md:justify-self-start">
            <Link
              href="/"
              className="flex items-center gap-2.5 group focus:outline-none shrink-0"
            >
              <CscLogo size={34} showText={false} />
              <span className="font-mono font-semibold text-xs lg:text-sm tracking-wide uppercase text-white whitespace-nowrap">
                CYBER SPACE CLUB
              </span>
            </Link>
          </div>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center justify-center md:justify-self-center gap-6 lg:gap-8"
          >
            {navLinks.map((link) =>
            {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative py-1 text-xs lg:text-sm font-medium transition-colors duration-200 whitespace-nowrap",
                    active ? "text-white" : "text-white/70 hover:text-white"
                  )}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-1/2 -translate-x-1/2 -bottom-0.5 h-[2px] w-5 rounded-full bg-[#ff7900]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center justify-end md:justify-self-end gap-3 lg:gap-4">
            {memberUser ? (
              <Link
                href="/member"
                className="inline-flex items-center gap-2 rounded-full border border-[#ff7900]/40 bg-[#ff7900]/15 hover:bg-[#ff7900]/25 px-4 py-1.5 text-xs font-semibold text-white transition-colors duration-200 whitespace-nowrap"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>{memberLabel}</span>
              </Link>
            ) : (
              <LoginTransition href="/login">
                <span className="inline-flex items-center justify-center rounded-full bg-[#ff7900] hover:bg-[#ff8c32] px-4 py-1.5 text-xs font-semibold text-neutral-950 transition-colors duration-200 cursor-pointer whitespace-nowrap">
                  Member Login
                </span>
              </LoginTransition>
            )}

            <div className="border-l border-white/10 pl-3 lg:pl-4 flex items-center">
              <Image
                src={mujLogo}
                alt="Manipal University Jaipur"
                className="h-9 w-9 object-contain shrink-0 opacity-90"
                priority
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden flex items-center justify-center w-9 h-9 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition-colors duration-200 focus:outline-none"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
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

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="md:hidden mt-2 rounded-2xl border border-white/10 bg-black/80 backdrop-blur-xl p-4"
            >
              <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
                {navLinks.map((link) =>
                {
                  const active = isLinkActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "px-3 py-2.5 text-sm font-medium rounded-xl transition-colors duration-200 flex items-center justify-between",
                        active
                          ? "text-white bg-white/5"
                          : "text-white/70 hover:text-white hover:bg-white/5"
                      )}
                    >
                      <span className="relative">
                        {link.label}
                        {active && (
                          <span className="block mt-0.5 h-[2px] w-5 rounded-full bg-[#ff7900]" />
                        )}
                      </span>
                    </Link>
                  );
                })}

                <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-center">
                  {memberUser ? (
                    <Link
                      href="/member"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#ff7900]/40 bg-[#ff7900]/15 hover:bg-[#ff7900]/25 px-5 py-2.5 text-xs font-semibold text-white transition-colors duration-200"
                    >
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span>{memberLabel}</span>
                    </Link>
                  ) : (
                    <LoginTransition
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full"
                    >
                      <span className="w-full inline-flex items-center justify-center rounded-full bg-[#ff7900] hover:bg-[#ff8c32] px-5 py-2.5 text-xs font-semibold text-neutral-950 transition-colors duration-200 cursor-pointer">
                        Member Login
                      </span>
                    </LoginTransition>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
