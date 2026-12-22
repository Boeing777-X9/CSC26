"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  invalidateAdminSessionCache,
  verifyAdminSession,
  type AdminPageKey
} from "@/lib/crud";

interface AdminNavItem
{
  href: string;
  label: string;
  key?: AdminPageKey;
  superOnly?: boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] =
[
  { href: "/whoarewe", label: "Overview" },
  { href: "/whoarewe/events", label: "Events", key: "events" },
  { href: "/whoarewe/registeration", label: "Registrations", key: "registrations" },
  { href: "/whoarewe/checkin", label: "Check-In", key: "checkin" },
  { href: "/whoarewe/certificates", label: "Certificates", key: "certificates" },
  { href: "/whoarewe/participant-logs", label: "Participant Logs", key: "participant_logs" },
  { href: "/whoarewe/audit", label: "Audit Log", key: "audit" },
  { href: "/whoarewe/team", label: "Team", key: "team", superOnly: true },
  { href: "/whoarewe/access", label: "Access", key: "access", superOnly: true },
  { href: "/whoarewe/socials", label: "Socials", key: "socials" }
];

export default function AdminLayout({ children }: { children: React.ReactNode })
{
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [allowedPages, setAllowedPages] = useState<AdminPageKey[]>([]);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  useEffect(() =>
  {
    let active = true;

    const loadSession = async () =>
    {
      const session = await verifyAdminSession(supabase);
      if (!active)
      {
        return;
      }
      setIsAuthorized(session.isAdmin);
      setIsSuperAdmin(session.isSuperAdmin);
      setAllowedPages(session.allowedPages);
      setAdminEmail(session.email);
    };

    loadSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(() =>
    {
      invalidateAdminSessionCache();
      loadSession();
    });

    return () =>
    {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const visibleItems = useMemo(() =>
  {
    if (!isAuthorized)
    {
      return [];
    }
    return ADMIN_NAV_ITEMS.filter((item) =>
    {
      if (!item.key)
      {
        return true;
      }
      if (item.key === "socials")
      {
        return allowedPages.includes("socials");
      }
      if (item.superOnly)
      {
        return isSuperAdmin;
      }
      return isSuperAdmin || allowedPages.includes(item.key);
    });
  }, [isAuthorized, isSuperAdmin, allowedPages]);

  useEffect(() =>
  {
    if (visibleItems.length === 0)
    {
      return;
    }

    const prefetchRoutes = () =>
    {
      for (const item of visibleItems)
      {
        if (item.href !== pathname)
        {
          router.prefetch(item.href);
        }
      }
    };

    const win = typeof window !== "undefined" ? (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }) : null;

    if (win?.requestIdleCallback)
    {
      const id = win.requestIdleCallback(prefetchRoutes, { timeout: 300 });
      return () =>
      {
        win.cancelIdleCallback?.(id);
      };
    }

    const timer = globalThis.setTimeout(prefetchRoutes, 120);
    return () => globalThis.clearTimeout(timer);
  }, [visibleItems, pathname, router]);

  if (pathname === "/whoarewe/login")
  {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200">
      {isAuthorized && visibleItems.length > 0 && (
        <div className="border-b border-zinc-800/80 bg-[#0d0e13]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
            <nav
              aria-label="Admin sections"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2"
            >
              {visibleItems.map((item) =>
              {
                const active = item.href === "/whoarewe"
                  ? pathname === "/whoarewe"
                  : pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#ff7900]/15 text-[#ff7900] border border-[#ff7900]/30"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {adminEmail && (
              <span className="hidden lg:inline text-[11px] font-mono text-zinc-500 shrink-0">
                {adminEmail}
              </span>
            )}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
