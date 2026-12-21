"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ASSIGNABLE_ADMIN_PAGES,
  listAdminPermissions,
  logAdminAuditEvent,
  removeAdminPermission,
  upsertAdminPermission,
  verifyAdminSession,
  type AdminAccessRow,
  type AdminPageKey
} from "@/lib/crud";
import { Plus, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";

export default function AdminAccessPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [admins, setAdmins] = useState<AdminAccessRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPages, setNewPages] = useState<AdminPageKey[]>(["checkin"]);
  const [saving, setSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadAdmins = useCallback(async () =>
  {
    setLoadingList(true);
    const list = await listAdminPermissions(supabase);
    setAdmins(list);
    setLoadingList(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "access");
      setAdminEmail(email);
      if (isAdmin)
      {
        setIsAuthorized(true);
        await loadAdmins();
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, loadAdmins]);

  const toggleNewPage = (key: AdminPageKey) =>
  {
    setNewPages((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleAddAdmin = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    setStatusError(null);
    setStatusMessage(null);
    setSaving(true);

    const { error } = await upsertAdminPermission(supabase, newEmail, newPages);
    if (error)
    {
      setStatusError(error);
      setSaving(false);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "ADMIN_ACCESS_UPDATE",
      tableName: "admins",
      recordId: newEmail.trim().toLowerCase(),
      summary: `Updated admin access for ${newEmail.trim().toLowerCase()}`,
      newData: { allowed_pages: newPages }
    });

    setNewEmail("");
    setNewPages(["checkin"]);
    setStatusMessage("Admin permissions saved.");
    await loadAdmins();
    setSaving(false);
  };

  const handleToggleExistingPage = async (row: AdminAccessRow, key: AdminPageKey) =>
  {
    if (row.is_super_admin)
    {
      return;
    }

    setStatusError(null);
    setStatusMessage(null);
    const nextPages = row.allowed_pages.includes(key)
      ? row.allowed_pages.filter((p) => p !== key)
      : [...row.allowed_pages, key];

    setAdmins((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, allowed_pages: nextPages } : item
      )
    );

    const { error } = await upsertAdminPermission(supabase, row.email, nextPages);
    if (error)
    {
      setStatusError(error);
      await loadAdmins();
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "ADMIN_ACCESS_UPDATE",
      tableName: "admins",
      recordId: row.id,
      summary: `Updated pages for ${row.email}`,
      newData: { allowed_pages: nextPages }
    });
  };

  const handleRemove = async (row: AdminAccessRow) =>
  {
    if (row.is_super_admin)
    {
      return;
    }
    if (!confirm(`Remove admin access for ${row.email}?`))
    {
      return;
    }
    setStatusError(null);
    const { error } = await removeAdminPermission(supabase, row.id, row.email);
    if (error)
    {
      setStatusError(error);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "ADMIN_ACCESS_REMOVE",
      tableName: "admins",
      recordId: row.id,
      summary: `Removed admin ${row.email}`
    });

    await loadAdmins();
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
        <h1 className="text-2xl font-bold text-white mb-2">Restricted</h1>
        <p className="text-zinc-400 text-center max-w-md text-sm">
          Only Mohammed and Rudra can manage admin access ({adminEmail ?? "unknown"}).
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-mono text-zinc-400 mb-1">
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Access Control
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Admin Access Control</h1>
          </div>
          <span className="text-xs font-mono text-zinc-400">{adminEmail}</span>
        </div>

        <form onSubmit={handleAddAdmin} className="rounded-xl border border-zinc-800 bg-[#161922] p-5 space-y-4">
          <div className="text-sm font-semibold text-white">Grant or Update Admin Access</div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="member@gmail.com"
              className="min-h-[44px] flex-1 rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#ff7900] px-5 py-2 text-sm font-bold text-black hover:bg-[#ff8f2b] cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Access"}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {ASSIGNABLE_ADMIN_PAGES.map((page) => (
              <label
                key={page.key}
                className="inline-flex items-center gap-2 text-xs font-mono text-zinc-300 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={newPages.includes(page.key)}
                  onChange={() => toggleNewPage(page.key)}
                  className="w-4 h-4 accent-[#ff7900]"
                />
                <span>{page.label}</span>
              </label>
            ))}
          </div>

          {statusError && (
            <p className="text-xs text-rose-400">{statusError}</p>
          )}
          {statusMessage && (
            <p className="text-xs text-emerald-400">{statusMessage}</p>
          )}
        </form>

        <div className="rounded-xl border border-zinc-800 bg-[#161922] divide-y divide-zinc-800">
          {loadingList ? (
            <div className="p-6 text-center text-xs font-mono text-zinc-400">
              Loading admins...
            </div>
          ) : (
            admins.map((row) => (
              <div key={row.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheck className={`w-4 h-4 shrink-0 ${row.is_super_admin ? "text-[#ff7900]" : "text-zinc-500"}`} />
                    <span className="font-mono text-sm text-white truncate">{row.email}</span>
                    {row.is_super_admin && (
                      <span className="text-[11px] font-mono text-[#ff7900]">
                        Super Admin (Full Access)
                      </span>
                    )}
                  </div>

                  {!row.is_super_admin && (
                    <button
                      type="button"
                      onClick={() => handleRemove(row)}
                      className="text-zinc-400 hover:text-rose-400 p-1.5 cursor-pointer"
                      title="Remove admin"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {!row.is_super_admin && (
                  <div className="flex flex-wrap gap-4 pl-6">
                    {ASSIGNABLE_ADMIN_PAGES.map((page) => (
                      <label
                        key={page.key}
                        className="inline-flex items-center gap-2 text-xs font-mono text-zinc-300 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={row.allowed_pages.includes(page.key)}
                          onChange={() => handleToggleExistingPage(row, page.key)}
                          className="w-4 h-4 accent-[#ff7900]"
                        />
                        <span>{page.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
