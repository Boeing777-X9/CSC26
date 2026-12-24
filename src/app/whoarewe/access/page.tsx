"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ASSIGNABLE_ADMIN_PAGES,
  isSocialsOwnerEmail,
  listAdminPermissions,
  logAdminAuditEvent,
  removeAdminPermission,
  upsertAdminPermission,
  verifyAdminSession,
  type AdminAccessRow,
  type AdminPageKey
} from "@/lib/crud";
import { Plus, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { HoldToConfirmButton } from "@/components/ui/microinteractions";

export default function AdminAccessPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [admins, setAdmins] = useState<AdminAccessRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newIsSuper, setNewIsSuper] = useState(false);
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

    const { error } = await upsertAdminPermission(supabase, newEmail, newPages, newIsSuper);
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
      newData: { is_super_admin: newIsSuper, allowed_pages: newPages }
    });

    setNewEmail("");
    setNewIsSuper(false);
    setNewPages(["checkin"]);
    setStatusMessage("Admin permissions saved.");
    await loadAdmins();
    setSaving(false);
  };

  const handleToggleSuperAdmin = async (row: AdminAccessRow) =>
  {
    if (isSocialsOwnerEmail(row.email))
    {
      return;
    }

    setStatusError(null);
    setStatusMessage(null);
    const nextSuper = !row.is_super_admin;

    setAdmins((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, is_super_admin: nextSuper } : item
      )
    );

    const { error } = await upsertAdminPermission(
      supabase,
      row.email,
      row.allowed_pages,
      nextSuper
    );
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
      summary: `${nextSuper ? "Promoted" : "Demoted"} super admin for ${row.email}`,
      newData: { is_super_admin: nextSuper }
    });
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

    const { error } = await upsertAdminPermission(supabase, row.email, nextPages, false);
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
    if (isSocialsOwnerEmail(row.email))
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
      <div className="min-h-[50vh] flex items-center justify-center text-xs font-mono text-zinc-500">
        Loading...
      </div>
    );
  }

  if (!isAuthorized)
  {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-4">
        <ShieldAlert className="w-10 h-10 text-rose-500 mb-3" />
        <h1 className="text-lg font-semibold text-white mb-1">Restricted</h1>
        <p className="text-zinc-400 text-center max-w-md text-xs font-mono">
          Super admin access required ({adminEmail ?? "unknown"}).
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 text-slate-200">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Access Control</h1>
          </div>
          <span className="text-xs font-mono text-zinc-500">{adminEmail}</span>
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

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-mono text-[#ff7900] cursor-pointer select-none border border-[#ff7900]/30 rounded-lg px-2.5 py-1 bg-[#ff7900]/10">
              <input
                type="checkbox"
                checked={newIsSuper}
                onChange={(e) => setNewIsSuper(e.target.checked)}
                className="w-4 h-4 accent-[#ff7900]"
              />
              <span>Super Admin (all except Social Analytics)</span>
            </label>

            {!newIsSuper && ASSIGNABLE_ADMIN_PAGES.map((page) => (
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
                    {isSocialsOwnerEmail(row.email) ? (
                      <span className="text-[11px] font-mono text-[#ff7900]">
                        Owner Super Admin (Full Access + Social Analytics)
                      </span>
                    ) : row.is_super_admin ? (
                      <span className="text-[11px] font-mono text-[#ff7900]">
                        Super Admin (No Social Analytics)
                      </span>
                    ) : null}
                  </div>

                  {!isSocialsOwnerEmail(row.email) && (
                    <div className="flex items-center gap-3 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={row.is_super_admin}
                          onChange={() => handleToggleSuperAdmin(row)}
                          className="w-3.5 h-3.5 accent-[#ff7900]"
                        />
                        <span>Super Admin</span>
                      </label>
                      <HoldToConfirmButton
                        onConfirm={() => handleRemove(row)}
                        holdLabel="Hold..."
                        title="Hold to remove admin access"
                        className="text-zinc-400 hover:text-rose-400 p-1.5 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </HoldToConfirmButton>
                    </div>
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
