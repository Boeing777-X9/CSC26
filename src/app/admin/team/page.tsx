"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  createTeamMemberRecord,
  formatShortMonthYear,
  listAdminTeamMembers,
  logAdminAuditEvent,
  markTeamMemberResigned,
  restoreTeamMemberRecord,
  verifyAdminSession,
  type AdminMemberRecord
} from "@/lib/crud";
import { Plus, RotateCcw, Search, ShieldAlert, UploadCloud, UserMinus, X } from "lucide-react";

function getCurrentMonthInput(): string
{
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export default function AdminTeamManagementPage()
{
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [members, setMembers] = useState<AdminMemberRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"active" | "resigned">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [resignMonthIso, setResignMonthIso] = useState<string>(getCurrentMonthInput);
  const [restoreMonthIso, setRestoreMonthIso] = useState<string>(getCurrentMonthInput);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPosition, setNewPosition] = useState<"EC" | "CC">("CC");
  const [newTeam, setNewTeam] = useState("Tech");
  const [newPost, setNewPost] = useState("Senior Coordinator Technical");
  const [newSinceIso, setNewSinceIso] = useState<string>(getCurrentMonthInput);
  const [newGmail, setNewGmail] = useState("");
  const [newOutlook, setNewOutlook] = useState("");
  const [newRegNo, setNewRegNo] = useState("");
  const [newCourse, setNewCourse] = useState("");
  const [newPhoto, setNewPhoto] = useState("");
  const [newLinkedin, setNewLinkedin] = useState("");
  const [newGithub, setNewGithub] = useState("");
  const [newInstagram, setNewInstagram] = useState("");
  const [newQuote, setNewQuote] = useState("");
  const [savingNew, setSavingNew] = useState(false);

  const loadMembers = useCallback(async () =>
  {
    setLoading(true);
    const list = await listAdminTeamMembers(supabase);
    setMembers(list);
    setLoading(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "team");
      setAdminEmail(email);
      if (isAdmin)
      {
        setIsAuthorized(true);
        await loadMembers();
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, loadMembers]);

  const activeCount = useMemo(
    () => members.filter((m) => m.status === "active").length,
    [members]
  );
  const resignedCount = useMemo(
    () => members.filter((m) => m.status === "resigned").length,
    [members]
  );

  const filteredMembers = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) =>
    {
      if (m.status !== activeTab)
      {
        return false;
      }
      if (!q)
      {
        return true;
      }
      const hay = [m.name, m.post, m.team, m.position, m.resignedAt ?? "", m.registrationNo ?? ""]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [members, activeTab, searchQuery]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) =>
  {
    const file = e.target.files?.[0];
    if (!file)
    {
      return;
    }
    setUploadingPhoto(true);
    setActionError(null);
    const formData = new FormData();
    formData.append("file", file);

    try
    {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok || !json.url)
      {
        throw new Error(json.error || "Upload failed");
      }
      setNewPhoto(json.url);
    }
    catch (err)
    {
      setActionError(err instanceof Error ? err.message : "Failed to upload photo.");
    }
    finally
    {
      setUploadingPhoto(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    setActionError(null);
    setActionMessage(null);
    setSavingNew(true);

    const memberSince = formatShortMonthYear(newSinceIso);
    const { error } = await createTeamMemberRecord(supabase,
    {
      name: newName,
      position: newPosition,
      team: newTeam,
      post: newPost,
      memberSince,
      gmail: newGmail || null,
      outlookId: newOutlook || null,
      registrationNo: newRegNo || null,
      branchCourse: newCourse || null,
      photo: newPhoto || null,
      linkedin: newLinkedin || null,
      github: newGithub || null,
      instagram: newInstagram || null,
      quote: newQuote || null
    });

    if (error)
    {
      setActionError(error);
      setSavingNew(false);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "INSERT",
      tableName: "members",
      recordId: newName.trim(),
      summary: `Added ${newName.trim()} (${newPost}, ${newPosition}) to team`
    });

    setNewName("");
    setNewGmail("");
    setNewOutlook("");
    setNewRegNo("");
    setNewCourse("");
    setNewPhoto("");
    setNewLinkedin("");
    setNewGithub("");
    setNewInstagram("");
    setNewQuote("");
    setShowAddForm(false);
    setActionMessage("Member added to team.");
    await loadMembers();
    setSavingNew(false);
  };

  const handleRemoveToResigned = async (member: AdminMemberRecord) =>
  {
    if (!confirm(`Mark ${member.name} as resigned (${resignMonthIso}) and remove from active /teams?`))
    {
      return;
    }

    setBusyId(member.id);
    setActionError(null);
    setActionMessage(null);

    const { error, resignedAt } = await markTeamMemberResigned(supabase, member, resignMonthIso);
    if (error)
    {
      setActionError(error);
      setBusyId(null);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "UPDATE",
      tableName: "members",
      recordId: member.id,
      summary: `Marked ${member.name} as resigned (${resignedAt})`
    });

    setActionMessage(`${member.name} marked as resigned (${resignedAt}) and removed from /teams.`);
    await loadMembers();
    setBusyId(null);
  };

  const handleRestore = async (member: AdminMemberRecord) =>
  {
    if (!confirm(`Bring ${member.name} back to active team?`))
    {
      return;
    }

    setBusyId(member.id);
    setActionError(null);
    setActionMessage(null);

    const { error } = await restoreTeamMemberRecord(supabase, member, restoreMonthIso);
    if (error)
    {
      setActionError(error);
      setBusyId(null);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "UPDATE",
      tableName: "members",
      recordId: member.id,
      summary: `Restored ${member.name} to active team`
    });

    setActionMessage(`${member.name} restored to active team.`);
    await loadMembers();
    setBusyId(null);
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
          Only Mohammed and Rudra can manage team roster ({adminEmail ?? "unknown"}).
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-mono text-zinc-400 mb-1">
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Team Management
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Team Roster &amp; Resignations</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/teams"
              className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-mono text-zinc-300 hover:border-[#ff7900] hover:text-white"
            >
              View /teams
            </Link>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7900] px-4 py-2 text-xs font-bold text-black hover:bg-[#ff8f2b] cursor-pointer"
            >
              {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showAddForm ? "Close" : "Add Member"}</span>
            </button>
          </div>
        </div>

        {actionError && (
          <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-xl border border-rose-500/60 bg-black/95 px-4 py-3 text-xs text-rose-200 shadow-2xl flex items-start justify-between gap-3">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-zinc-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {actionMessage && (
          <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-xl border border-emerald-500/60 bg-black/95 px-4 py-3 text-xs font-mono text-emerald-300 shadow-2xl flex items-start justify-between gap-3">
            <span>{actionMessage}</span>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="text-zinc-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {showAddForm && (
          <form onSubmit={handleAddMember} className="rounded-xl border border-zinc-800 bg-[#161922] p-5 space-y-4">
            <div className="text-sm font-bold text-white">Add Member to Team</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <select
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value === "EC" ? "EC" : "CC")}
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              >
                <option value="CC">CC (Core Committee)</option>
                <option value="EC">EC (Executive Committee)</option>
              </select>
              <input
                required
                type="text"
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="Post (e.g. Head of Tech, Joint Head...)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                required
                type="text"
                value={newTeam}
                onChange={(e) => setNewTeam(e.target.value)}
                placeholder="Team (e.g. Tech, Media, Events)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                required
                type="month"
                value={newSinceIso}
                onChange={(e) => setNewSinceIso(e.target.value)}
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="text"
                value={newRegNo}
                onChange={(e) => setNewRegNo(e.target.value)}
                placeholder="Registration No. (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="email"
                value={newGmail}
                onChange={(e) => setNewGmail(e.target.value)}
                placeholder="Personal Gmail (for /login)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="email"
                value={newOutlook}
                onChange={(e) => setNewOutlook(e.target.value)}
                placeholder="MUJ Outlook ID (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="text"
                value={newCourse}
                onChange={(e) => setNewCourse(e.target.value)}
                placeholder="Branch & Course (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="url"
                value={newLinkedin}
                onChange={(e) => setNewLinkedin(e.target.value)}
                placeholder="LinkedIn URL (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="url"
                value={newGithub}
                onChange={(e) => setNewGithub(e.target.value)}
                placeholder="GitHub URL (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                type="url"
                value={newInstagram}
                onChange={(e) => setNewInstagram(e.target.value)}
                placeholder="Instagram URL (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newPhoto}
                  onChange={(e) => setNewPhoto(e.target.value)}
                  placeholder="Photo URL or upload"
                  className="min-h-[42px] flex-1 rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                />
                <label className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer">
                  <UploadCloud className="w-4 h-4 text-[#ff7900]" />
                  <span>{uploadingPhoto ? "..." : "Upload"}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <input
                type="text"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
                placeholder="Quote (optional)"
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingNew || uploadingPhoto}
                className="min-h-[42px] rounded-lg bg-[#ff7900] px-6 py-2 text-sm font-bold text-black hover:bg-[#ff8f2b] cursor-pointer disabled:opacity-50"
              >
                {savingNew ? "Saving..." : "Add to Team"}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("active")}
              className={`rounded-lg border px-3.5 py-2 text-xs font-mono cursor-pointer ${
                activeTab === "active"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("resigned")}
              className={`rounded-lg border px-3.5 py-2 text-xs font-mono cursor-pointer ${
                activeTab === "resigned"
                  ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                  : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
              }`}
            >
              Left / Resigned ({resignedCount})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            {activeTab === "active" ? (
              <label className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>Resign Month:</span>
                <input
                  type="month"
                  value={resignMonthIso}
                  onChange={(e) => setResignMonthIso(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-[#161922] px-3 py-1.5 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                />
              </label>
            ) : (
              <label className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                <span>Rejoin Month:</span>
                <input
                  type="month"
                  value={restoreMonthIso}
                  onChange={(e) => setRestoreMonthIso(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-[#161922] px-3 py-1.5 text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                />
              </label>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search member, post, team..."
                className="w-full sm:w-64 bg-[#161922] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-[#161922] divide-y divide-zinc-800/70">
          {loading ? (
            <div className="p-8 text-center text-xs font-mono text-zinc-400">Loading team members...</div>
          ) : filteredMembers.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">No members found.</div>
          ) : (
            filteredMembers.map((member) =>
            {
              const isExpanded = expandedId === member.id || member.status === "resigned";
              return (
              <div key={member.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{member.name}</span>
                      <span className="text-xs font-mono text-[#ff7900]">{member.position}</span>
                      {member.status === "resigned" && member.resignedAt && (
                        <span className="text-xs font-mono text-rose-400">
                          Resigned {member.resignedAt}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {member.post} &middot; {member.team} &middot; Since {member.memberSince}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {member.status === "active" && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
                        className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
                      >
                        {expandedId === member.id ? "Hide Details" : "Details"}
                      </button>
                    )}

                    {member.status === "active" ? (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() => handleRemoveToResigned(member)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-mono text-rose-300 hover:bg-rose-500/20 cursor-pointer disabled:opacity-50"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>{busyId === member.id ? "Updating..." : "Remove / Mark Resigned"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() => handleRestore(member)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-mono text-zinc-200 hover:border-[#ff7900] hover:text-white cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{busyId === member.id ? "Updating..." : "Bring Back"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-zinc-800/70 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                    <dl className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-zinc-300">
                      <div>
                        <dt className="text-[11px] font-mono text-zinc-500">Registration No.</dt>
                        <dd className="font-mono">{member.registrationNo || "Not on file"}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-mono text-zinc-500">Branch &amp; Course</dt>
                        <dd>{member.branchCourse || "Not on file"}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-mono text-zinc-500">Gmail</dt>
                        <dd className="font-mono break-all">{member.gmail || "Not on file"}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-mono text-zinc-500">MUJ Outlook ID</dt>
                        <dd className="font-mono break-all">{member.outlookId || "Not on file"}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-mono text-zinc-500">Date of Birth</dt>
                        <dd className="font-mono">{member.dob || "Not on file"}</dd>
                      </div>
                      {(member.previousJwt || member.previousCc) && (
                        <div>
                          <dt className="text-[11px] font-mono text-zinc-500">Previous Roles</dt>
                          <dd>{[member.previousJwt, member.previousCc].filter(Boolean).join(" / ")}</dd>
                        </div>
                      )}
                    </dl>

                    {member.timeline.length > 0 && (
                      <div className="lg:col-span-5 pl-3 border-l border-zinc-800 space-y-1.5">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                          Timeline
                        </div>
                        {member.timeline.map((step, idx) => (
                          <div key={`${step.period}-${idx}`}>
                            <span className={`font-mono text-[11px] ${step.phase === "RESIGNED" ? "text-rose-400" : "text-[#ff7900]"}`}>
                              {step.period}
                            </span>
                            {" — "}
                            <span className="text-zinc-200">{step.title}</span>
                            {step.detail && (
                              <span className="text-zinc-500"> ({step.detail})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
