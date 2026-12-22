"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { listAdminChangeAuditLogs, verifyAdminSession, type AuditLogRow } from "@/lib/crud";
import { FileClock, RefreshCw, Search, ShieldAlert, ChevronDown, ChevronUp } from "lucide-react";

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

export default function AdminAuditLogPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [actorFilter, setActorFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [tableFilter, setTableFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadLogs = useCallback(async () =>
  {
    setLoadingLogs(true);
    const data = await listAdminChangeAuditLogs(supabase, 500);
    setLogs(data);
    setLoadingLogs(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "audit");
      setAdminEmail(email);

      if (isAdmin)
      {
        setIsAuthorized(true);
        await loadLogs();
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, loadLogs]);

  const actorOptions = useMemo(() =>
  {
    const set = new Set<string>();
    for (const row of logs)
    {
      if (row.actor_email)
      {
        set.add(row.actor_email);
      }
    }
    return Array.from(set).sort();
  }, [logs]);

  const tableOptions = useMemo(() =>
  {
    const set = new Set<string>();
    for (const row of logs)
    {
      set.add(row.table_name);
    }
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((row) =>
    {
      if (actorFilter !== "all" && row.actor_email !== actorFilter)
      {
        return false;
      }
      if (actionFilter !== "all" && row.action !== actionFilter)
      {
        return false;
      }
      if (tableFilter !== "all" && row.table_name !== tableFilter)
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
  }, [logs, actorFilter, actionFilter, tableFilter, searchQuery]);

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
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Audit Log
            </div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FileClock className="w-7 h-7 text-[#ff7900]" />
              <span>Admin Audit Log</span>
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Admin &amp; club management changes (events, team roster, access, check-in updates, media uploads).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/participant-logs"
              className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-zinc-200 hover:border-[#ff7900] hover:text-white"
            >
              Participant Profile Logs
            </Link>
            <button
              type="button"
              onClick={loadLogs}
              disabled={loadingLogs}
              className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-white hover:border-[#ff7900] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-[#ff7900] ${loadingLogs ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
          >
            <option value="all">All Actors ({actorOptions.length})</option>
            {actorOptions.map((email) => (
              <option key={email} value={email}>{email}</option>
            ))}
          </select>

          <select
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
          >
            <option value="all">All Tables / Resources</option>
            {tableOptions.map((tbl) => (
              <option key={tbl} value={tbl}>{tbl}</option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
          >
            <option value="all">All Actions</option>
            <option value="INSERT">INSERT</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="UPLOAD">UPLOAD</option>
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search summary, email, field..."
              className="w-full bg-[#161922] border border-zinc-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:border-[#ff7900] focus:outline-none"
            />
          </div>
        </div>

        <div className="bg-[#161922] rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5">Exact Time</th>
                  <th className="px-4 py-3.5">Actor (Email)</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Target &amp; Summary</th>
                  <th className="px-4 py-3.5 text-right">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {loadingLogs ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 font-mono">
                      Loading audit trail...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                      No audit entries recorded yet.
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
                              {row.actor_name || row.actor_email || "System"}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-400">
                              {row.actor_email || "system"}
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
      </div>
    </div>
  );
}
