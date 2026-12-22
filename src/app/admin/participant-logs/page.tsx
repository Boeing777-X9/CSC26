"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  listCyberspaceProfiles,
  listParticipantAuditLogs,
  verifyAdminSession,
  type AuditLogRow,
  type CyberspaceProfileRow
} from "@/lib/crud";
import { ChevronDown, ChevronUp, History, RefreshCw, Search, ShieldAlert } from "lucide-react";

function getActionBadge(action: string): string
{
  if (action === "INSERT")
  {
    return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
  }
  if (action === "UPDATE")
  {
    return "text-amber-300 border-amber-500/30 bg-amber-500/10";
  }
  if (action === "DELETE")
  {
    return "text-rose-400 border-rose-500/30 bg-rose-500/10";
  }
  return "text-sky-300 border-sky-500/30 bg-sky-500/10";
}

function formatDiffValue(val: unknown): string
{
  if (val === null || val === undefined)
  {
    return "null";
  }
  if (typeof val === "string")
  {
    return val;
  }
  return JSON.stringify(val);
}

export default function AdminParticipantLogsPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"changes" | "profiles">("changes");
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [profiles, setProfiles] = useState<CyberspaceProfileRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [tableFilter, setTableFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadData = useCallback(async () =>
  {
    setLoading(true);
    const [auditRows, directoryRows] = await Promise.all(
    [
      listParticipantAuditLogs(supabase, 500),
      listCyberspaceProfiles(supabase)
    ]);
    setLogs(auditRows);
    setProfiles(directoryRows);
    setLoading(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "participant_logs");
      setAdminEmail(email);

      if (isAdmin)
      {
        setIsAuthorized(true);
        await loadData();
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, loadData]);

  const filteredLogs = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((row) =>
    {
      if (tableFilter !== "all" && row.table_name !== tableFilter)
      {
        return false;
      }
      if (actionFilter !== "all" && row.action !== actionFilter)
      {
        return false;
      }
      if (!q)
      {
        return true;
      }
      const hay = [
        row.actor_email ?? "",
        row.actor_name ?? "",
        row.action,
        row.table_name,
        row.summary,
        row.record_id ?? "",
        ...(row.changed_fields ?? [])
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [logs, tableFilter, actionFilter, searchQuery]);

  const filteredProfiles = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    if (!q)
    {
      return profiles;
    }
    return profiles.filter((p) =>
    {
      const hay = [
        p.cyberspace_id,
        p.name,
        p.registration_no,
        p.outlook_id ?? "",
        p.email ?? "",
        p.phone_country_code ?? "",
        p.phone,
        p.course,
        p.year_label
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [profiles, searchQuery]);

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
          Your email address ({adminEmail ?? "unknown"}) does not have permission to view participant logs.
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
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Participant Profile Logs
            </div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <History className="w-7 h-7 text-[#ff7900]" />
              <span>Participant Profile &amp; Signup Logs</span>
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Tracks participant directory profile edits (CSC ID, Outlook ID, phone, branch) and registration/team updates separately from admin logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/audit"
              className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-zinc-200 hover:border-[#ff7900] hover:text-white"
            >
              Admin Audit Log
            </Link>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-white hover:border-[#ff7900] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-[#ff7900] ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("changes")}
              className={`rounded-xl border px-4 py-2 text-xs font-mono cursor-pointer ${
                activeTab === "changes"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Profile &amp; Signup Changes ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("profiles")}
              className={`rounded-xl border px-4 py-2 text-xs font-mono cursor-pointer ${
                activeTab === "profiles"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Participant Directory ({profiles.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {activeTab === "changes" && (
              <>
                <select
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                >
                  <option value="all">All Tables</option>
                  <option value="cyberspace_profiles">Directory Profiles</option>
                  <option value="event_registrations">Registrations</option>
                  <option value="event_teams">Event Teams</option>
                </select>
                <select
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                >
                  <option value="all">All Actions</option>
                  <option value="INSERT">INSERT</option>
                  <option value="UPDATE">UPDATE</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </>
            )}

            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search CSC ID, name, email, reg no..."
                className="w-full sm:w-72 bg-[#161922] border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {activeTab === "changes" ? (
          <div className="bg-[#161922] rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">Exact Time</th>
                    <th className="px-4 py-3.5">Participant / Actor</th>
                    <th className="px-4 py-3.5">Action &amp; Source</th>
                    <th className="px-4 py-3.5">Summary</th>
                    <th className="px-4 py-3.5 text-right">Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 font-mono">
                        Loading participant logs...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                        No participant profile or registration changes recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((row) =>
                    {
                      const isExpanded = expandedId === row.id;
                      const diffKeys =
                        row.changed_fields && row.changed_fields.length > 0
                          ? row.changed_fields
                          : Object.keys(row.new_data || row.old_data || {});

                      return (
                        <React.Fragment key={row.id}>
                          <tr className="hover:bg-zinc-800/20">
                            <td className="px-4 py-3.5 font-mono text-xs text-zinc-400 whitespace-nowrap">
                              <div>{new Date(row.created_at).toLocaleString()}</div>
                              <div className="text-[10px] text-zinc-500">{row.created_at}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-white">
                                {row.actor_name || row.actor_email || "Participant"}
                              </div>
                              <div className="font-mono text-[11px] text-zinc-400">
                                {row.actor_email || "unknown"}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${getActionBadge(row.action)}`}>
                                {row.action}
                              </span>
                              <div className="font-mono text-[11px] text-zinc-500 mt-1">{row.table_name}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="text-zinc-200">{row.summary}</div>
                              {row.record_id && (
                                <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                                  ID: {row.record_id}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setExpandedId(isExpanded ? null : row.id)}
                                className="inline-flex items-center gap-1 text-xs font-mono text-[#ff7900] hover:underline cursor-pointer"
                              >
                                <span>{isExpanded ? "Hide" : "Inspect"}</span>
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-black/40">
                              <td colSpan={5} className="px-4 py-4">
                                <div className="space-y-2">
                                  {diffKeys.map((key) => (
                                    <div
                                      key={key}
                                      className="grid grid-cols-1 md:grid-cols-12 gap-2 text-xs font-mono border-b border-zinc-800/60 pb-2"
                                    >
                                      <div className="md:col-span-3 text-[#ff7900] break-all">{key}</div>
                                      <div className="md:col-span-4 text-rose-300/90 break-all">
                                        Old: {formatDiffValue(row.old_data?.[key])}
                                      </div>
                                      <div className="md:col-span-5 text-emerald-300/90 break-all">
                                        New: {formatDiffValue(row.new_data?.[key])}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-[#161922] rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5">CSC ID</th>
                    <th className="px-4 py-3.5">Name &amp; Google</th>
                    <th className="px-4 py-3.5">Reg No &amp; Outlook</th>
                    <th className="px-4 py-3.5">Course &amp; Year</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-400 font-mono">
                        Loading participant directory...
                      </td>
                    </tr>
                  ) : filteredProfiles.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                        No matching participant profiles found.
                      </td>
                    </tr>
                  ) : (
                    filteredProfiles.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-800/20">
                        <td className="px-4 py-3.5 font-mono text-xs text-[#ff7900] whitespace-nowrap">
                          {p.cyberspace_id}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{p.name}</div>
                          <div className="font-mono text-[11px] text-zinc-400 break-all">{p.email || "—"}</div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs">
                          <div className="text-zinc-200">{p.registration_no}</div>
                          <div className="text-[11px] text-zinc-400 break-all">{p.outlook_id || "—"}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="text-zinc-200">{p.course}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{p.year_label}</div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-zinc-300 whitespace-nowrap">
                          {p.phone_country_code || "+91"} {p.phone}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                          {new Date(p.updated_at || p.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
