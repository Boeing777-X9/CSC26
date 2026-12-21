"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  deleteSocialClick,
  listSocialClicks,
  verifyAdminSession,
  type SocialClickRow
} from "@/lib/crud";
import { BarChart3, RefreshCw, Search, ShieldAlert, Trash2 } from "lucide-react";

interface TargetSummary
{
  targetName: string;
  targetRole: string;
  linkedin: number;
  github: number;
  instagram: number;
  total: number;
  uniqueViewers: number;
}

interface PairSummary
{
  key: string;
  viewerLabel: string;
  viewerSub: string;
  matchSource: string;
  ipAddress: string | null;
  targetName: string;
  platform: "linkedin" | "github" | "instagram";
  count: number;
  lastClicked: string;
}

function summarizeDevice(ua: string | null): string
{
  if (!ua)
  {
    return "Unknown device";
  }
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS X/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Device";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
      ? "Chrome"
      : /Safari/i.test(ua)
        ? "Safari"
        : /Firefox/i.test(ua)
          ? "Firefox"
          : "Browser";
  return `${os} · ${browser}`;
}

function getMatchLabel(source?: string): { text: string; tone: string }
{
  if (source === "session")
  {
    return { text: "Signed In", tone: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" };
  }
  if (source === "cookie")
  {
    return { text: "Cookie Match", tone: "text-amber-300 border-amber-500/30 bg-amber-500/10" };
  }
  if (source === "form_cookie")
  {
    return { text: "Form / Cert Cookie", tone: "text-purple-300 border-purple-500/30 bg-purple-500/10" };
  }
  if (source === "ip")
  {
    return { text: "IP Match", tone: "text-sky-300 border-sky-500/30 bg-sky-500/10" };
  }
  return { text: "Guest", tone: "text-zinc-400 border-zinc-700 bg-zinc-800/60" };
}

function getViewerIdentity(row: SocialClickRow): { label: string; sub: string; key: string }
{
  if (row.viewer_name || row.viewer_email || row.viewer_reg_no)
  {
    const subParts = [row.viewer_email, row.viewer_reg_no ? `Reg ${row.viewer_reg_no}` : null].filter(Boolean);
    return (
    {
      key: `user:${(row.viewer_email || row.viewer_reg_no || row.viewer_name || "").toLowerCase()}`,
      label: row.viewer_name || row.viewer_email || row.viewer_reg_no || "Visitor",
      sub: subParts.join(" · ") || summarizeDevice(row.user_agent)
    });
  }
  if (row.visitor_id)
  {
    return (
    {
      key: `guest:${row.visitor_id}`,
      label: `Guest (${row.visitor_id.slice(0, 6)})`,
      sub: summarizeDevice(row.user_agent)
    });
  }
  return (
  {
    key: `anon:${summarizeDevice(row.user_agent)}`,
    label: "Anonymous Visitor",
    sub: summarizeDevice(row.user_agent)
  });
}

export default function AdminSocialAnalyticsPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [clicks, setClicks] = useState<SocialClickRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"pairs" | "targets" | "logs">("pairs");

  const loadClicks = useCallback(async () =>
  {
    setLoadingData(true);
    const data = await listSocialClicks(supabase, 1000);
    setClicks(data);
    setLoadingData(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "socials");
      setAdminEmail(email);

      if (isAdmin)
      {
        setIsAuthorized(true);
        await loadClicks();
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, loadClicks]);

  const filteredClicks = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    return clicks.filter((row) =>
    {
      if (platformFilter !== "all" && row.platform !== platformFilter)
      {
        return false;
      }
      if (!q)
      {
        return true;
      }
      const viewer = getViewerIdentity(row);
      const hay = [
        row.target_name,
        row.target_role ?? "",
        row.platform,
        viewer.label,
        viewer.sub,
        row.ip_address ?? "",
        row.match_source ?? ""
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [clicks, searchQuery, platformFilter]);

  const targetSummaries = useMemo<TargetSummary[]>(() =>
  {
    const map = new Map<string, TargetSummary & { viewers: Set<string> }>();
    for (const row of filteredClicks)
    {
      const existing = map.get(row.target_name) ??
      {
        targetName: row.target_name,
        targetRole: row.target_role ?? "",
        linkedin: 0,
        github: 0,
        instagram: 0,
        total: 0,
        uniqueViewers: 0,
        viewers: new Set<string>()
      };
      existing[row.platform] += 1;
      existing.total += 1;
      existing.viewers.add(getViewerIdentity(row).key);
      existing.uniqueViewers = existing.viewers.size;
      if (!existing.targetRole && row.target_role)
      {
        existing.targetRole = row.target_role;
      }
      map.set(row.target_name, existing);
    }
    return Array.from(map.values())
      .map(({ viewers: _viewers, ...rest }) => rest)
      .sort((a, b) => b.total - a.total);
  }, [filteredClicks]);

  const pairSummaries = useMemo<PairSummary[]>(() =>
  {
    const map = new Map<string, PairSummary>();
    for (const row of filteredClicks)
    {
      const viewer = getViewerIdentity(row);
      const pairKey = `${viewer.key}::${row.target_name}::${row.platform}`;
      const existing = map.get(pairKey);
      if (!existing)
      {
        map.set(pairKey,
        {
          key: pairKey,
          viewerLabel: viewer.label,
          viewerSub: viewer.sub,
          matchSource: row.match_source,
          ipAddress: row.ip_address,
          targetName: row.target_name,
          platform: row.platform,
          count: 1,
          lastClicked: row.created_at
        });
      }
      else
      {
        existing.count += 1;
        if (row.created_at > existing.lastClicked)
        {
          existing.lastClicked = row.created_at;
          existing.matchSource = row.match_source;
          existing.ipAddress = row.ip_address ?? existing.ipAddress;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || b.lastClicked.localeCompare(a.lastClicked));
  }, [filteredClicks]);

  const signedInCount = useMemo(
    () => clicks.filter((row) => Boolean(row.viewer_email || row.viewer_name || row.viewer_reg_no)).length,
    [clicks]
  );

  const handleDeleteRow = async (id: string) =>
  {
    const { error } = await deleteSocialClick(supabase, id);
    if (!error)
    {
      setClicks((prev) => prev.filter((row) => row.id !== id));
    }
  };

  if (checkingAuth)
  {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-[#ff7900]">
        Verifying credentials...
      </div>
    );
  }

  if (!isAuthorized)
  {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-4">
        <ShieldAlert className="w-16 h-16 text-rose-500 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-zinc-400 text-center max-w-md">
          Your email address ({adminEmail ?? "unknown"}) is not authorized.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-6">
          <div>
            <div className="text-xs font-mono text-zinc-400 mb-1">
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Social Clicks
            </div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <BarChart3 className="w-7 h-7 text-[#ff7900]" />
              <span>Social Link Analytics</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={loadClicks}
            disabled={loadingData}
            className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-white hover:border-[#ff7900] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 text-[#ff7900] ${loadingData ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-[#161922] p-4">
            <div className="text-[11px] font-mono uppercase text-zinc-400">Total Clicks</div>
            <div className="text-2xl font-bold text-white mt-1">{clicks.length}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#161922] p-4">
            <div className="text-[11px] font-mono uppercase text-zinc-400">Members Clicked</div>
            <div className="text-2xl font-bold text-[#ff7900] mt-1">{targetSummaries.length}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#161922] p-4">
            <div className="text-[11px] font-mono uppercase text-zinc-400">Identified Clicks</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{signedInCount}</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#161922] p-4">
            <div className="text-[11px] font-mono uppercase text-zinc-400">Guest Clicks</div>
            <div className="text-2xl font-bold text-zinc-300 mt-1">{clicks.length - signedInCount}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("pairs")}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer border ${
                activeTab === "pairs"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-white"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Who Opened Whose ({pairSummaries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("targets")}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer border ${
                activeTab === "targets"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-white"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              By Member ({targetSummaries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("logs")}
              className={`px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer border ${
                activeTab === "logs"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-white"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Raw Click Log ({filteredClicks.length})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
            >
              <option value="all">All Platforms</option>
              <option value="linkedin">LinkedIn</option>
              <option value="instagram">Instagram</option>
              <option value="github">GitHub</option>
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter viewer or member..."
                className="w-full sm:w-64 bg-[#161922] border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#161922] rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            {activeTab === "pairs" && (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Viewer</th>
                    <th className="px-4 py-3.5">Opened Member</th>
                    <th className="px-4 py-3.5">Platform</th>
                    <th className="px-4 py-3.5">Times Opened</th>
                    <th className="px-4 py-3.5">Last Opened</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {pairSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                        No social link clicks recorded yet.
                      </td>
                    </tr>
                  ) : (
                    pairSummaries.map((pair) =>
                    {
                      const matchBadge = getMatchLabel(pair.matchSource);
                      return (
                        <tr key={pair.key} className="hover:bg-zinc-800/20">
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">{pair.viewerLabel}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${matchBadge.tone}`}>
                                {matchBadge.text}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-zinc-400">
                              {pair.viewerSub}{pair.ipAddress ? ` · IP ${pair.ipAddress}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-zinc-200">{pair.targetName}</td>
                          <td className="px-4 py-3.5 font-mono text-xs uppercase text-[#ff7900]">
                            {pair.platform}
                          </td>
                          <td className="px-4 py-3.5 font-mono font-bold text-white">{pair.count}x</td>
                          <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">
                            {new Date(pair.lastClicked).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "targets" && (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Member</th>
                    <th className="px-4 py-3.5">LinkedIn</th>
                    <th className="px-4 py-3.5">Instagram</th>
                    <th className="px-4 py-3.5">GitHub</th>
                    <th className="px-4 py-3.5">Unique Viewers</th>
                    <th className="px-4 py-3.5">Total Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {targetSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                        No social link clicks recorded yet.
                      </td>
                    </tr>
                  ) : (
                    targetSummaries.map((item) => (
                      <tr key={item.targetName} className="hover:bg-zinc-800/20">
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{item.targetName}</div>
                          {item.targetRole && (
                            <div className="text-[11px] font-mono text-zinc-400">{item.targetRole}</div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-zinc-300">{item.linkedin}</td>
                        <td className="px-4 py-3.5 font-mono text-zinc-300">{item.instagram}</td>
                        <td className="px-4 py-3.5 font-mono text-zinc-300">{item.github}</td>
                        <td className="px-4 py-3.5 font-mono text-zinc-300">{item.uniqueViewers}</td>
                        <td className="px-4 py-3.5 font-mono font-bold text-[#ff7900]">{item.total}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {activeTab === "logs" && (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Time</th>
                    <th className="px-4 py-3.5">Viewer</th>
                    <th className="px-4 py-3.5">Opened Member</th>
                    <th className="px-4 py-3.5">Platform</th>
                    <th className="px-4 py-3.5">Page</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {filteredClicks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                        No click logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredClicks.map((row) =>
                    {
                      const viewer = getViewerIdentity(row);
                      const matchBadge = getMatchLabel(row.match_source);
                      return (
                        <tr key={row.id} className="hover:bg-zinc-800/20">
                          <td className="px-4 py-3.5 font-mono text-xs text-zinc-400 whitespace-nowrap">
                            {new Date(row.created_at).toLocaleString()}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-white">{viewer.label}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${matchBadge.tone}`}>
                                {matchBadge.text}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-zinc-400">
                              {viewer.sub}{row.ip_address ? ` · IP ${row.ip_address}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-zinc-200">{row.target_name}</td>
                          <td className="px-4 py-3.5 font-mono text-xs uppercase text-[#ff7900]">
                            {row.platform}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">{row.source_page}</td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(row.id)}
                              className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
