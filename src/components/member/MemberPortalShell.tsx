"use client";

import React from "react";
import Link from "next/link";
import { Award, Calendar, CalendarCheck, User, Users } from "lucide-react";

export type MemberPortalTab = "profile" | "events" | "certificates";

interface MemberPortalShellProps
{
  activeTab: MemberPortalTab;
  isSignedIn?: boolean;
  isClubMember?: boolean;
  children: React.ReactNode;
}

export default function MemberPortalShell({
  activeTab,
  isSignedIn = true,
  isClubMember = true,
  children
}: MemberPortalShellProps)
{
  const navItems =
  [
    ...(isClubMember || !isSignedIn
      ? [
          {
            key: "profile" as const,
            label: isSignedIn ? "Profile" : "Member Login",
            href: isSignedIn ? "/member" : "/login?next=/member",
            icon: User
          }
        ]
      : []),
    {
      key: "events" as const,
      label: "Registered Events",
      href: "/member/events",
      icon: CalendarCheck
    },
    {
      key: "certificates" as const,
      label: "My Certificates",
      href: "/certificates",
      icon: Award
    },
    {
      key: "browse" as const,
      label: "Browse Events",
      href: "/events",
      icon: Calendar
    },
    {
      key: "teams" as const,
      label: "Teams",
      href: "/teams",
      icon: Users
    }
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] w-full px-4 py-4 sm:px-6 sm:py-8 lg:pl-8 lg:pr-12">
      <div className="max-w-7xl flex flex-col lg:flex-row lg:items-start gap-5 lg:gap-12">
        <aside className="w-full lg:w-48 shrink-0 lg:sticky lg:top-24">
          <nav
            aria-label="Member portal navigation"
            className="flex lg:flex-col gap-5 lg:gap-1 border-b border-white/10 lg:border-b-0 lg:border-l lg:border-white/10 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {navItems.map((item) =>
            {
              const Icon = item.icon;
              const isActive = item.key === activeTab;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-2.5 shrink-0 min-h-[44px] lg:min-h-[38px] pb-2.5 lg:pb-1.5 lg:pt-1.5 lg:pl-3.5 lg:-ml-px border-b-2 lg:border-b-0 lg:border-l-2 text-xs font-mono transition-colors whitespace-nowrap ${
                    isActive
                      ? "border-[#ff7900] text-[#ff7900] font-semibold"
                      : "border-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#ff7900]" : "text-zinc-500"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 min-w-0 max-w-4xl">
          {children}
        </main>
      </div>
    </div>
  );
}
