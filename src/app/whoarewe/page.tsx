"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { invalidateAdminSessionCache, verifyAdminSession, type AdminPageKey } from "@/lib/crud";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BadgeCheck,
  BarChart3,
  Calendar,
  FileClock,
  History,
  LogOut,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users
} from "lucide-react";

interface AdminTile
{
  href: string;
  title: string;
  hint: string;
  icon: React.ReactNode;
  key: AdminPageKey;
  superOnly?: boolean;
}

export default function AdminDashboard()
{
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [allowedPages, setAllowedPages] = useState<AdminPageKey[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() =>
  {
    const verifyAccess = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin, isSuperAdmin: superAdmin, allowedPages: pages } = await verifyAdminSession(supabase);
      setUserEmail(email);
      setIsAuthorized(isAdmin);
      setIsSuperAdmin(superAdmin);
      setAllowedPages(pages);
      setCheckingAuth(false);
    };

    verifyAccess();
  }, [supabase]);

  const canAccess = (pageKey: AdminPageKey) =>
    pageKey === "socials"
      ? allowedPages.includes("socials")
      : isSuperAdmin || allowedPages.includes(pageKey);

  const handleLogout = async () =>
  {
    invalidateAdminSessionCache();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const tiles: AdminTile[] =
  [
    {
      key: "events",
      href: "/whoarewe/events",
      title: "Events",
      hint: "Create events, posters, live status",
      icon: <Calendar className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "registrations",
      href: "/whoarewe/registeration",
      title: "Registrations",
      hint: "Teams, screenshots, UTR verification",
      icon: <Users className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "registrations",
      href: "/whoarewe/registeration?tab=directory",
      title: "Participant Directory",
      hint: "CSC IDs and joined events",
      icon: <BadgeCheck className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "checkin",
      href: "/whoarewe/checkin",
      title: "QR Check-In & Rooms",
      hint: "Scan passes and allot rooms",
      icon: <QrCode className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "certificates",
      href: "/whoarewe/certificates",
      title: "Certificates",
      hint: "Show or hide event certificates",
      icon: <Award className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "participant_logs",
      href: "/whoarewe/participant-logs",
      title: "Participant Logs",
      hint: "Directory edits and signup changes",
      icon: <History className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "audit",
      href: "/whoarewe/audit",
      title: "Audit Log",
      hint: "Admin changes and field diffs",
      icon: <FileClock className="w-4 h-4 text-[#ff7900]" />
    },
    {
      key: "team",
      href: "/whoarewe/team",
      title: "Team Roster",
      hint: "Edit cards, positions, crop photos",
      icon: <UserCog className="w-4 h-4 text-[#ff7900]" />,
      superOnly: true
    },
    {
      key: "access",
      href: "/whoarewe/access",
      title: "Admin Access",
      hint: "Manage admin & super admin access",
      icon: <ShieldCheck className="w-4 h-4 text-[#ff7900]" />,
      superOnly: true
    },
    {
      key: "socials",
      href: "/whoarewe/socials",
      title: "Social Analytics",
      hint: "Member link click log",
      icon: <BarChart3 className="w-4 h-4 text-[#ff7900]" />
    }
  ];

  const visibleTiles = tiles.filter((tile) =>
    tile.superOnly ? isSuperAdmin : canAccess(tile.key)
  );

  if (checkingAuth)
  {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-xs font-mono text-zinc-500">
        Loading workspace...
      </div>
    );
  }

  if (!userEmail)
  {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-4">
        <h2 className="text-lg font-semibold text-white mb-2">Sign in required</h2>
        <p className="text-zinc-400 text-sm mb-5">Log in with an authorized account to continue.</p>
        <Link
          href="/login"
          className="bg-[#ff7900] text-black px-5 py-2 rounded-lg text-sm font-semibold hover:bg-[#ff8f2b] transition-colors"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Admin</h1>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">{userEmail}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-zinc-800 bg-[#12141b] hover:border-rose-500/50 text-zinc-300 hover:text-rose-400 px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer transition-colors self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>

        {!isAuthorized ? (
          <div className="border border-rose-500/30 bg-rose-950/15 p-6 rounded-xl flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">No admin access</h2>
              <p className="text-xs text-zinc-400 mt-1">
                This account does not have admin permissions.
              </p>
            </div>
          </div>
        ) : visibleTiles.length === 0 ? (
          <div className="border border-zinc-800 bg-[#12141b] p-6 rounded-xl">
            <p className="text-sm text-zinc-400">
              No sections assigned yet. Ask a super admin for page access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleTiles.map((tile) => (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-[#12141b] p-4 hover:border-zinc-600 hover:bg-[#161922] transition-colors"
              >
                <div className="p-2 rounded-lg bg-black/50 border border-zinc-800/80 shrink-0">
                  {tile.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{tile.title}</div>
                  <div className="text-xs text-zinc-400 mt-0.5">{tile.hint}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
