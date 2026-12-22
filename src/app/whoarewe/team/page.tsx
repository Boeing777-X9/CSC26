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
  updateTeamMemberRecord,
  verifyAdminSession,
  type AdminMemberRecord
} from "@/lib/crud";
import {
  TEAM_DESIGNATION_GROUPS,
  TEAM_DOMAIN_OPTIONS,
  TEAM_POSITION_OPTIONS
} from "@/data/teamOptions";
import ImageCropperModal from "@/components/admin/ImageCropperModal";
import {
  Crop,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  UploadCloud,
  User,
  UserMinus,
  X
} from "lucide-react";

import type { TimelineEntry } from "@/data/publicTeam";

const CUSTOM_OPTION = "__CUSTOM__";

const PreviewLinkedInIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const PreviewGitHubIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const PreviewInstagramIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.07M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

function TeamCardLivePreview({
  name,
  post,
  photo,
  memberSince,
  linkedin,
  github,
  instagram,
  quote,
  timeline
}: {
  name: string;
  post: string;
  photo: string;
  memberSince: string;
  linkedin: string;
  github: string;
  instagram: string;
  quote: string;
  timeline?: TimelineEntry[];
})
{
  const [showBack, setShowBack] = useState(false);
  const hasLinks = Boolean(linkedin.trim() || github.trim() || instagram.trim());
  const cleanQuote = quote.trim();
  const hasTimeline = Boolean(timeline && timeline.length > 0);
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="w-[220px] h-[300px] rounded-2xl border border-white/20 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] bg-neutral-950 relative">
        {!showBack ? (
          <div className="relative w-full h-full flex flex-col justify-end overflow-hidden bg-black">
            <div className="absolute inset-0 z-0">
              {photo.trim() ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={photo.trim()}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-white/10 via-neutral-900/80 to-[#0a0a0f]">
                  <div className="w-20 h-20 rounded-full bg-[#ff7900]/10 border border-[#ff7900]/30 flex items-center justify-center">
                    {initials ? (
                      <span className="font-mono text-2xl font-bold tracking-wider text-[#ff7900]">
                        {initials}
                      </span>
                    ) : (
                      <User className="w-9 h-9 text-[#ff7900]/80" />
                    )}
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
            </div>

            <div className="relative z-20 p-5 space-y-1 text-left">
              <div className="text-base font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                {name.trim() || "Member Name"}
              </div>
              <div className="w-8 h-[2px] bg-gradient-to-r from-[#ff7900] to-amber-300 rounded-full" />
              <div className="text-[10px] uppercase tracking-widest text-slate-300 font-mono">
                {post.trim() || "DESIGNATION"}
              </div>

              {(hasLinks || memberSince.trim()) && (
                <div className="flex items-center justify-between gap-2 pt-2">
                  {hasLinks && (
                    <div className="flex gap-2">
                      {linkedin.trim() && (
                        <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                          <PreviewLinkedInIcon />
                        </span>
                      )}
                      {github.trim() && (
                        <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                          <PreviewGitHubIcon />
                        </span>
                      )}
                      {instagram.trim() && (
                        <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                          <PreviewInstagramIcon />
                        </span>
                      )}
                    </div>
                  )}
                  {memberSince.trim() && (
                    <span className="ml-auto text-[9px] font-mono uppercase tracking-wider text-zinc-400/75 whitespace-nowrap">
                      Since {memberSince.trim()}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#13151f] via-[#0b0d14] to-[#07080c] p-3.5 flex flex-col justify-between select-none relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider pb-1.5 border-b border-white/10 shrink-0">
              <span className="text-[#ff7900] font-semibold">Timeline</span>
              {memberSince.trim() && <span className="text-zinc-500">Since {memberSince.trim()}</span>}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto py-2 pr-0.5 flex flex-col [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="my-auto w-full space-y-2.5">
                {hasTimeline && (
                  <div className="relative ml-1.5 pl-3 space-y-2 border-l border-white/15 text-left">
                    {timeline?.map((step, index) => (
                      <div key={`${step.period}-${index}`} className="relative">
                        <span className="absolute -left-[16.5px] top-[4px] h-2 w-2 rounded-full bg-[#ff7900] ring-2 ring-[#0b0d14]" />
                        <div className="text-[9px] font-mono leading-tight flex flex-wrap items-center gap-x-1.5">
                          <span className="font-bold text-[#ff7900]">{step.phase}</span>
                          <span className="text-zinc-500">&middot;</span>
                          <span className="text-zinc-400">{step.period}</span>
                        </div>
                        <div className="text-[11px] font-medium text-white leading-tight mt-0.5">
                          {step.detail || step.phase}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {cleanQuote ? (
                  <p className="text-[10.5px] text-zinc-300/90 leading-snug border-t border-white/10 pt-2 text-left">
                    “{cleanQuote}”
                  </p>
                ) : !hasTimeline ? (
                  <p className="text-[11px] font-mono text-zinc-500 text-center">No quote or timeline yet.</p>
                ) : null}
              </div>
            </div>

            <div className="pt-1.5 border-t border-white/10 text-left shrink-0">
              <div className="text-xs font-bold text-white leading-tight truncate">{name.trim() || "Member Name"}</div>
              <div className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 leading-tight truncate mt-0.5">
                {post.trim() || "DESIGNATION"}
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowBack((prev) => !prev)}
        className="text-[11px] font-mono text-[#ff7900] hover:underline cursor-pointer"
      >
        {showBack ? "Show Front (/teams view)" : "Show Flipped Back (Quote & Timeline)"}
      </button>
    </div>
  );
}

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
  const [newName, setNewName] = useState("");
  const [newPosition, setNewPosition] = useState<"EC" | "CC">("CC");
  const [newTeam, setNewTeam] = useState("Tech");
  const [newCustomTeam, setNewCustomTeam] = useState("");
  const [newPost, setNewPost] = useState("Senior Coordinator Technical");
  const [newCustomPost, setNewCustomPost] = useState("");
  const [newDisplayOrder, setNewDisplayOrder] = useState("");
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

  const [editingMember, setEditingMember] = useState<AdminMemberRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editPosition, setEditPosition] = useState<"EC" | "CC">("CC");
  const [editTeam, setEditTeam] = useState("");
  const [editCustomTeam, setEditCustomTeam] = useState("");
  const [editPost, setEditPost] = useState("");
  const [editCustomPost, setEditCustomPost] = useState("");
  const [editDisplayOrder, setEditDisplayOrder] = useState("");
  const [editMemberSince, setEditMemberSince] = useState("");
  const [editPhoto, setEditPhoto] = useState("");
  const [editQuote, setEditQuote] = useState("");
  const [editLinkedin, setEditLinkedin] = useState("");
  const [editGithub, setEditGithub] = useState("");
  const [editInstagram, setEditInstagram] = useState("");
  const [editGmail, setEditGmail] = useState("");
  const [editOutlook, setEditOutlook] = useState("");
  const [editRegNo, setEditRegNo] = useState("");
  const [editCourse, setEditCourse] = useState("");
  const [editDob, setEditDob] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [cropperTarget, setCropperTarget] = useState<"new" | "edit" | null>(null);
  const [cropperFile, setCropperFile] = useState<File | null>(null);
  const [cropperImageUrl, setCropperImageUrl] = useState<string | null>(null);
  const [cropperMemberName, setCropperMemberName] = useState<string>("");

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

  const allKnownPosts = useMemo(() =>
  {
    const set = new Set<string>();
    for (const grp of TEAM_DESIGNATION_GROUPS)
    {
      for (const opt of grp.options)
      {
        set.add(opt);
      }
    }
    for (const m of members)
    {
      if (m.post)
      {
        set.add(m.post);
      }
    }
    return set;
  }, [members]);

  const extraDbPosts = useMemo(() =>
  {
    const presetSet = new Set<string>();
    for (const grp of TEAM_DESIGNATION_GROUPS)
    {
      for (const opt of grp.options)
      {
        presetSet.add(opt);
      }
    }
    return Array.from(allKnownPosts)
      .filter((p) => !presetSet.has(p))
      .sort((a, b) => a.localeCompare(b));
  }, [allKnownPosts]);

  const allDomains = useMemo(() =>
  {
    const set = new Set<string>(TEAM_DOMAIN_OPTIONS);
    for (const m of members)
    {
      if (m.team)
      {
        set.add(m.team);
      }
    }
    return Array.from(set);
  }, [members]);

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

  const openFileCropper = (target: "new" | "edit", file: File, label: string) =>
  {
    setCropperFile(file);
    setCropperImageUrl(null);
    setCropperMemberName(label);
    setCropperTarget(target);
  };

  const openExistingPhotoCropper = (target: "new" | "edit", url: string, label: string) =>
  {
    if (!url.trim())
    {
      setActionError("No photo URL set yet to crop.");
      return;
    }
    setCropperFile(null);
    setCropperImageUrl(url.trim());
    setCropperMemberName(label);
    setCropperTarget(target);
  };

  const handleOpenEditModal = (member: AdminMemberRecord) =>
  {
    setActionError(null);
    setActionMessage(null);
    setEditingMember(member);
    setEditName(member.name);
    setEditPosition(member.position);

    if (allDomains.includes(member.team))
    {
      setEditTeam(member.team);
      setEditCustomTeam("");
    }
    else
    {
      setEditTeam(CUSTOM_OPTION);
      setEditCustomTeam(member.team);
    }

    if (allKnownPosts.has(member.post))
    {
      setEditPost(member.post);
      setEditCustomPost("");
    }
    else
    {
      setEditPost(CUSTOM_OPTION);
      setEditCustomPost(member.post);
    }

    setEditDisplayOrder(
      member.displayOrder !== null && member.displayOrder !== undefined
        ? String(member.displayOrder)
        : ""
    );
    setEditMemberSince(member.memberSince || "");
    setEditPhoto(member.photo || "");
    setEditQuote(member.quote || "");
    setEditLinkedin(member.linkedin || "");
    setEditGithub(member.github || "");
    setEditInstagram(member.instagram || "");
    setEditGmail(member.gmail || "");
    setEditOutlook(member.outlookId || "");
    setEditRegNo(member.registrationNo || "");
    setEditCourse(member.branchCourse || "");
    setEditDob(member.dob || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    if (!editingMember)
    {
      return;
    }

    const finalTeam = editTeam === CUSTOM_OPTION ? editCustomTeam.trim() : editTeam.trim();
    const finalPost = editPost === CUSTOM_OPTION ? editCustomPost.trim() : editPost.trim();

    if (!editName.trim() || !finalTeam || !finalPost || !editMemberSince.trim())
    {
      setActionError("Name, position, designation, domain, and member since are required.");
      return;
    }

    const parsedOrder = editDisplayOrder.trim()
      ? Number.parseInt(editDisplayOrder.trim(), 10)
      : null;

    if (editDisplayOrder.trim() && Number.isNaN(parsedOrder))
    {
      setActionError("Display order must be a valid whole number.");
      return;
    }

    setSavingEdit(true);
    setActionError(null);
    setActionMessage(null);

    const { error } = await updateTeamMemberRecord(supabase, editingMember.id,
    {
      name: editName.trim(),
      position: editPosition,
      team: finalTeam,
      post: finalPost,
      memberSince: editMemberSince.trim(),
      displayOrder: parsedOrder,
      photo: editPhoto.trim() || null,
      quote: editQuote.trim() || null,
      linkedin: editLinkedin.trim() || null,
      github: editGithub.trim() || null,
      instagram: editInstagram.trim() || null,
      gmail: editGmail.trim() || null,
      outlookId: editOutlook.trim() || null,
      registrationNo: editRegNo.trim() || null,
      branchCourse: editCourse.trim() || null,
      dob: editDob.trim() || null
    });

    if (error)
    {
      setActionError(error);
      setSavingEdit(false);
      return;
    }

    await logAdminAuditEvent(supabase,
    {
      action: "UPDATE",
      tableName: "members",
      recordId: editingMember.id,
      summary: `Updated team card for ${editName.trim()} (${finalPost}, ${editPosition}, ${finalTeam})`,
      newData:
      {
        name: editName.trim(),
        position: editPosition,
        post: finalPost,
        team: finalTeam,
        display_order: parsedOrder
      }
    });

    setEditingMember(null);
    setActionMessage(`Saved card changes for ${editName.trim()}.`);
    await loadMembers();
    setSavingEdit(false);
  };

  const handleAddMember = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    setActionError(null);
    setActionMessage(null);

    const finalTeam = newTeam === CUSTOM_OPTION ? newCustomTeam.trim() : newTeam.trim();
    const finalPost = newPost === CUSTOM_OPTION ? newCustomPost.trim() : newPost.trim();

    if (!newName.trim() || !finalTeam || !finalPost)
    {
      setActionError("Name, designation, and domain are required.");
      return;
    }

    const parsedOrder = newDisplayOrder.trim()
      ? Number.parseInt(newDisplayOrder.trim(), 10)
      : null;

    if (newDisplayOrder.trim() && Number.isNaN(parsedOrder))
    {
      setActionError("Display order must be a valid whole number.");
      return;
    }

    setSavingNew(true);

    const memberSince = formatShortMonthYear(newSinceIso);
    const { error } = await createTeamMemberRecord(supabase,
    {
      name: newName,
      position: newPosition,
      team: finalTeam,
      post: finalPost,
      memberSince,
      displayOrder: parsedOrder,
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
      summary: `Added ${newName.trim()} (${finalPost}, ${newPosition}) to team`
    });

    setNewName("");
    setNewDisplayOrder("");
    setNewGmail("");
    setNewOutlook("");
    setNewRegNo("");
    setNewCourse("");
    setNewPhoto("");
    setNewLinkedin("");
    setNewGithub("");
    setNewInstagram("");
    setNewQuote("");
    setNewCustomPost("");
    setNewCustomTeam("");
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
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Team Cards &amp; Roster</h1>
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
          <div className="fixed bottom-4 right-4 z-[80] max-w-md rounded-xl border border-rose-500/60 bg-black/95 px-4 py-3 text-xs text-rose-200 shadow-2xl flex items-start justify-between gap-3">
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
          <div className="fixed bottom-4 right-4 z-[80] max-w-md rounded-xl border border-emerald-500/60 bg-black/95 px-4 py-3 text-xs font-mono text-emerald-300 shadow-2xl flex items-start justify-between gap-3">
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
                {TEAM_POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              <select
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              >
                {TEAM_DESIGNATION_GROUPS.map((grp) => (
                  <optgroup key={grp.label} label={grp.label}>
                    {grp.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </optgroup>
                ))}
                {extraDbPosts.length > 0 && (
                  <optgroup label="Existing Roster Designations">
                    {extraDbPosts.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </optgroup>
                )}
                <option value={CUSTOM_OPTION}>Other / Custom Designation...</option>
              </select>

              {newPost === CUSTOM_OPTION && (
                <input
                  required
                  type="text"
                  value={newCustomPost}
                  onChange={(e) => setNewCustomPost(e.target.value)}
                  placeholder="Enter Custom Designation"
                  className="min-h-[42px] rounded-lg border border-[#ff7900]/60 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                />
              )}

              <select
                value={newTeam}
                onChange={(e) => setNewTeam(e.target.value)}
                className="min-h-[42px] rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
              >
                {allDomains.map((dom) => (
                  <option key={dom} value={dom}>{dom}</option>
                ))}
                <option value={CUSTOM_OPTION}>Other / Custom Domain...</option>
              </select>

              {newTeam === CUSTOM_OPTION && (
                <input
                  required
                  type="text"
                  value={newCustomTeam}
                  onChange={(e) => setNewCustomTeam(e.target.value)}
                  placeholder="Enter Custom Domain"
                  className="min-h-[42px] rounded-lg border border-[#ff7900]/60 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                />
              )}

              <input
                type="number"
                value={newDisplayOrder}
                onChange={(e) => setNewDisplayOrder(e.target.value)}
                placeholder="Card Order / Position (optional, e.g. 1)"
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

            <div className="flex flex-col lg:flex-row gap-5 items-start">
              <div className="flex-1 w-full space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="url"
                      value={newPhoto}
                      onChange={(e) => setNewPhoto(e.target.value)}
                      placeholder="Photo URL or Upload & Crop"
                      className="min-h-[42px] flex-1 rounded-lg border border-zinc-700 bg-black px-3.5 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    />
                    <label className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer">
                      <UploadCloud className="w-4 h-4 text-[#ff7900]" />
                      <span>Upload &amp; Crop</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                        {
                          const file = e.target.files?.[0];
                          if (file)
                          {
                            openFileCropper("new", file, newName || "new-member");
                          }
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>
                    {newPhoto && (
                      <button
                        type="button"
                        onClick={() => openExistingPhotoCropper("new", newPhoto, newName || "new-member")}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5 text-[#ff7900]" />
                        <span>Crop</span>
                      </button>
                    )}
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
                    disabled={savingNew}
                    className="min-h-[42px] rounded-lg bg-[#ff7900] px-6 py-2 text-sm font-bold text-black hover:bg-[#ff8f2b] cursor-pointer disabled:opacity-50"
                  >
                    {savingNew ? "Saving..." : "Add to Team"}
                  </button>
                </div>
              </div>

              <div className="shrink-0 self-center lg:self-start">
                <TeamCardLivePreview
                  name={newName}
                  post={newPost === CUSTOM_OPTION ? newCustomPost : newPost}
                  photo={newPhoto}
                  memberSince={formatShortMonthYear(newSinceIso)}
                  linkedin={newLinkedin}
                  github={newGithub}
                  instagram={newInstagram}
                  quote={newQuote}
                  timeline={
                  [
                    {
                      period: `${formatShortMonthYear(newSinceIso)} - Present`,
                      title: newPosition === "EC" ? "Executive Committee (EC)" : "Core Committee (CC)",
                      detail: newPost === CUSTOM_OPTION ? newCustomPost : newPost,
                      phase: newPosition
                    }
                  ]}
                />
              </div>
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
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-14 rounded-lg overflow-hidden border border-zinc-800 bg-black shrink-0 flex items-center justify-center">
                        {member.photo ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={member.photo}
                            alt={member.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-5 h-5 text-zinc-600" />
                        )}
                      </div>

                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">{member.name}</span>
                          <span className="text-xs font-mono text-[#ff7900]">{member.position}</span>
                          {member.displayOrder !== null && member.displayOrder !== undefined && (
                            <span className="text-[11px] font-mono text-zinc-400 border border-zinc-800 rounded px-1.5 py-0.5">
                              #{member.displayOrder}
                            </span>
                          )}
                          {member.status === "resigned" && member.resignedAt && (
                            <span className="text-xs font-mono text-rose-400">
                              Resigned {member.resignedAt}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          {member.post} &middot; {member.team} &middot; Since {member.memberSince}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(member)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#ff7900]/40 bg-[#ff7900]/10 px-3 py-1.5 text-xs font-mono text-[#ff7900] hover:bg-[#ff7900]/20 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Card</span>
                      </button>

                      {member.status === "active" && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
                          className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
                        >
                          {expandedId === member.id ? "Hide" : "Details"}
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
                          <span>{busyId === member.id ? "Updating..." : "Resign"}</span>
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
                          <dt className="text-[11px] font-mono text-zinc-500">Quote</dt>
                          <dd className="italic text-zinc-300">{member.quote || "Not set"}</dd>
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

      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-3xl my-auto rounded-2xl border border-zinc-800 bg-[#12141c] p-5 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">Edit Team Card</h2>
                <p className="text-xs font-mono text-zinc-400">
                  Changes apply directly to the public /teams card and position order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-4 space-y-3 flex flex-col items-center">
                <TeamCardLivePreview
                  name={editName}
                  post={editPost === CUSTOM_OPTION ? editCustomPost : editPost}
                  photo={editPhoto}
                  memberSince={editMemberSince}
                  linkedin={editLinkedin}
                  github={editGithub}
                  instagram={editInstagram}
                  quote={editQuote}
                  timeline={editingMember.timeline}
                />

                <div className="w-full max-w-[220px] grid grid-cols-2 gap-2">
                  <label className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer">
                    <UploadCloud className="w-3.5 h-3.5 text-[#ff7900]" />
                    <span>Upload &amp; Crop</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                      {
                        const file = e.target.files?.[0];
                        if (file)
                        {
                          openFileCropper("edit", file, editName || editingMember.name);
                        }
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={!editPhoto.trim()}
                    onClick={() => openExistingPhotoCropper("edit", editPhoto, editName || editingMember.name)}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer disabled:opacity-40"
                  >
                    <Crop className="w-3.5 h-3.5 text-[#ff7900]" />
                    <span>Crop Current</span>
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-zinc-400">Photo URL</label>
                  <input
                    type="url"
                    value={editPhoto}
                    onChange={(e) => setEditPhoto(e.target.value)}
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-8 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Full Name</label>
                    <input
                      required
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Committee Tier</label>
                    <select
                      value={editPosition}
                      onChange={(e) => setEditPosition(e.target.value === "EC" ? "EC" : "CC")}
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    >
                      {TEAM_POSITION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Designation</label>
                    <select
                      value={editPost}
                      onChange={(e) => setEditPost(e.target.value)}
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    >
                      {TEAM_DESIGNATION_GROUPS.map((grp) => (
                        <optgroup key={grp.label} label={grp.label}>
                          {grp.options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </optgroup>
                      ))}
                      {extraDbPosts.length > 0 && (
                        <optgroup label="Existing Roster Designations">
                          {extraDbPosts.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </optgroup>
                      )}
                      <option value={CUSTOM_OPTION}>Other / Custom Designation...</option>
                    </select>
                    {editPost === CUSTOM_OPTION && (
                      <input
                        required
                        type="text"
                        value={editCustomPost}
                        onChange={(e) => setEditCustomPost(e.target.value)}
                        placeholder="Custom designation"
                        className="mt-1.5 w-full rounded-lg border border-[#ff7900]/60 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Domain</label>
                    <select
                      value={editTeam}
                      onChange={(e) => setEditTeam(e.target.value)}
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    >
                      {allDomains.map((dom) => (
                        <option key={dom} value={dom}>{dom}</option>
                      ))}
                      <option value={CUSTOM_OPTION}>Other / Custom Domain...</option>
                    </select>
                    {editTeam === CUSTOM_OPTION && (
                      <input
                        required
                        type="text"
                        value={editCustomTeam}
                        onChange={(e) => setEditCustomTeam(e.target.value)}
                        placeholder="Custom domain"
                        className="mt-1.5 w-full rounded-lg border border-[#ff7900]/60 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Card Order in Section</label>
                    <input
                      type="number"
                      value={editDisplayOrder}
                      onChange={(e) => setEditDisplayOrder(e.target.value)}
                      placeholder="Lower = shown first (blank = default)"
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Member Since</label>
                    <input
                      required
                      type="text"
                      value={editMemberSince}
                      onChange={(e) => setEditMemberSince(e.target.value)}
                      placeholder="e.g. May 2026"
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-zinc-400">Card Back Quote</label>
                  <textarea
                    rows={2}
                    value={editQuote}
                    onChange={(e) => setEditQuote(e.target.value)}
                    placeholder="Personal quote shown on flipped card"
                    className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">LinkedIn URL</label>
                    <input
                      type="text"
                      value={editLinkedin}
                      onChange={(e) => setEditLinkedin(e.target.value)}
                      placeholder="linkedin.com/in/..."
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">GitHub URL</label>
                    <input
                      type="text"
                      value={editGithub}
                      onChange={(e) => setEditGithub(e.target.value)}
                      placeholder="github.com/..."
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-zinc-400">Instagram URL</label>
                    <input
                      type="text"
                      value={editInstagram}
                      onChange={(e) => setEditInstagram(e.target.value)}
                      placeholder="instagram.com/..."
                      className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="email"
                    value={editGmail}
                    onChange={(e) => setEditGmail(e.target.value)}
                    placeholder="Personal Gmail (for login)"
                    className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={editOutlook}
                    onChange={(e) => setEditOutlook(e.target.value)}
                    placeholder="MUJ Outlook ID"
                    className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editRegNo}
                    onChange={(e) => setEditRegNo(e.target.value)}
                    placeholder="Registration No."
                    className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editCourse}
                    onChange={(e) => setEditCourse(e.target.value)}
                    placeholder="Branch & Course"
                    className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-[#ff7900] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-4">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                disabled={savingEdit}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-mono text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7900] px-5 py-2 text-xs font-bold text-black hover:bg-[#ff8f2b] cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingEdit ? "Saving..." : "Save Card Changes"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ImageCropperModal
        isOpen={cropperTarget !== null}
        initialFile={cropperFile}
        initialImageUrl={cropperImageUrl}
        memberName={cropperTarget === "edit" ? editName : cropperTarget === "new" ? newName : cropperMemberName}
        memberPost={
          cropperTarget === "edit"
            ? (editPost === CUSTOM_OPTION ? editCustomPost : editPost)
            : cropperTarget === "new"
              ? (newPost === CUSTOM_OPTION ? newCustomPost : newPost)
              : ""
        }
        memberSince={
          cropperTarget === "edit"
            ? editMemberSince
            : cropperTarget === "new"
              ? formatShortMonthYear(newSinceIso)
              : ""
        }
        linkedin={cropperTarget === "edit" ? editLinkedin : newLinkedin}
        github={cropperTarget === "edit" ? editGithub : newGithub}
        instagram={cropperTarget === "edit" ? editInstagram : newInstagram}
        onClose={() =>
        {
          setCropperTarget(null);
          setCropperFile(null);
          setCropperImageUrl(null);
        }}
        onCroppedUrl={(uploadedUrl) =>
        {
          if (cropperTarget === "edit")
          {
            setEditPhoto(uploadedUrl);
          }
          else if (cropperTarget === "new")
          {
            setNewPhoto(uploadedUrl);
          }
        }}
      />
    </div>
  );
}
