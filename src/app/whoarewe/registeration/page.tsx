"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  listAllEventTeams,
  listAllRegistrations,
  listCyberspaceProfiles,
  listEventOptionsForAdmin,
  setTeamPaymentVerified,
  verifyAdminSession,
  type CyberspaceProfileRow,
  type EventOptionRow,
  type RegistrationRow,
  type TeamRow
} from "@/lib/crud";
import { CheckCircle2, Copy, Download, ExternalLink, ShieldAlert, Search } from "lucide-react";
import {
  EmptyStateTransition,
  FloatingSelectionToolbar,
  TableSkeletonRows,
} from "@/components/ui/microinteractions";

function AdminRegistrationsContent()
{
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [events, setEvents] = useState<EventOptionRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(() => searchParams.get("eventId") ?? "all");
  const [searchQuery, setSearchQuery] = useState("");
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [cyberspaceProfiles, setCyberspaceProfiles] = useState<CyberspaceProfileRow[]>([]);
  const [activeTab, setActiveTab] = useState<"registrations" | "profiles">(() =>
  {
    const tab = searchParams.get("tab")?.toLowerCase();
    return tab === "directory" || tab === "profiles" ? "profiles" : "registrations";
  });
  const [teamsById, setTeamsById] = useState<Record<string, TeamRow>>({});
  const [loadingData, setLoadingData] = useState(false);
  const [selectedRegIds, setSelectedRegIds] = useState<Set<string>>(new Set());
  const [copiedSelectedEmails, setCopiedSelectedEmails] = useState(false);

  const loadData = useCallback(async () =>
  {
    setLoadingData(true);
    const [eventList, regList, teamList, profileList] = await Promise.all(
    [
      listEventOptionsForAdmin(supabase),
      listAllRegistrations(supabase),
      listAllEventTeams(supabase),
      listCyberspaceProfiles(supabase)
    ]);

    setEvents(eventList);
    setRegistrations(regList);
    setCyberspaceProfiles(profileList);

    const map: Record<string, TeamRow> = {};
    for (const team of teamList)
    {
      map[team.id] = team;
    }
    setTeamsById(map);
    setLoadingData(false);
  }, [supabase]);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "registrations");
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

  const eventTitleMap = useMemo(() =>
  {
    const map: Record<string, string> = {};
    for (const ev of events)
    {
      map[ev.id] = ev.title;
    }
    return map;
  }, [events]);

  const eventsByParticipant = useMemo(() =>
  {
    const map: Record<string, string[]> = {};
    for (const reg of registrations)
    {
      const title = eventTitleMap[reg.event_id] ?? "Event";
      const keys = [
        reg.cyberspace_id ? `id:${reg.cyberspace_id}` : "",
        reg.registration_no ? `reg:${reg.registration_no.trim().toLowerCase()}` : ""
      ].filter(Boolean);
      for (const key of keys)
      {
        if (!map[key])
        {
          map[key] = [];
        }
        if (!map[key].includes(title))
        {
          map[key].push(title);
        }
      }
    }
    return map;
  }, [registrations, eventTitleMap]);

  const filteredRegistrations = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) =>
    {
      if (selectedEventId !== "all" && reg.event_id !== selectedEventId)
      {
        return false;
      }
      if (!q)
      {
        return true;
      }
      const team = reg.team_id ? teamsById[reg.team_id] : undefined;
      const hay = [
        reg.cyberspace_id ?? "",
        reg.name,
        reg.registration_no,
        reg.outlook_id ?? "",
        reg.course,
        reg.phone ?? "",
        reg.utr_number ?? "",
        team?.team_name ?? "",
        team?.utr_number ?? ""
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [registrations, selectedEventId, searchQuery, teamsById]);

  const filteredProfiles = useMemo(() =>
  {
    const q = searchQuery.trim().toLowerCase();
    if (!q)
    {
      return cyberspaceProfiles;
    }
    return cyberspaceProfiles.filter((profile) =>
    {
      const hay = [
        profile.cyberspace_id,
        profile.name,
        profile.registration_no,
        profile.outlook_id ?? "",
        profile.course,
        profile.phone,
        profile.email ?? ""
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cyberspaceProfiles, searchQuery]);

  const toggleTeamVerified = async (team: TeamRow) =>
  {
    const nextValue = !team.payment_verified;
    const { error } = await setTeamPaymentVerified(supabase, team.id, nextValue);

    if (!error)
    {
      setTeamsById((prev) => (
      {
        ...prev,
        [team.id]: { ...team, payment_verified: nextValue }
      }));
    }
  };

  const handleExportCsv = () =>
  {
    if (activeTab === "profiles")
    {
      const headers =
      [
        "CSC ID",
        "Name",
        "Registration No",
        "MUJ Outlook ID",
        "Course",
        "Year",
        "Phone",
        "Google Email",
        "Google Verified",
        "Events Count",
        "Events Joined",
        "Joined At"
      ];

      const rows = filteredProfiles.map((profile) =>
      {
        const joinedEvents =
          eventsByParticipant[`id:${profile.cyberspace_id}`] ??
          eventsByParticipant[`reg:${profile.registration_no.trim().toLowerCase()}`] ??
          [];
        const cells =
        [
          profile.cyberspace_id,
          profile.name,
          profile.registration_no,
          profile.outlook_id ?? "",
          profile.course,
          profile.year_label,
          profile.phone,
          profile.email ?? "",
          profile.user_id ? "Yes" : "No",
          joinedEvents.length,
          joinedEvents.join(" | "),
          profile.created_at
        ];
        return cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",");
      });

      const csv = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "csc-participant-directory.csv";
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers =
    [
      "CSC ID",
      "Event",
      "Name",
      "Registration No",
      "Course",
      "Year",
      "Email",
      "Phone",
      "Team",
      "Role",
      "Allotted Room",
      "Checked In",
      "UTR",
      "Payment Proof",
      "Submitted At"
    ];

    const rows = filteredRegistrations.map((reg) =>
    {
      const team = reg.team_id ? teamsById[reg.team_id] : undefined;
      const effectiveUtr = reg.utr_number || team?.utr_number || "";
      const effectiveProof = reg.payment_proof_url || team?.payment_proof_url || "";
      const effectiveRoom = reg.allotted_room || team?.allotted_room || "";
      const cells =
      [
        reg.cyberspace_id ?? "",
        eventTitleMap[reg.event_id] ?? reg.event_id,
        reg.name,
        reg.registration_no,
        reg.course,
        reg.year_label,
        reg.email ?? "",
        reg.phone ?? "",
        team?.team_name ?? "",
        reg.team_id ? (reg.is_team_leader ? "Leader" : "Member") : "Individual",
        effectiveRoom,
        reg.checked_in ? "Yes" : "No",
        effectiveUtr,
        effectiveProof,
        reg.created_at
      ];
      return cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "csc-event-registrations.csv";
    link.click();
    URL.revokeObjectURL(url);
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
        <h1 className="text-lg font-semibold text-white mb-1">Access Denied</h1>
        <p className="text-zinc-400 text-center max-w-md text-xs font-mono">
          {adminEmail ?? "unknown"} is not authorized.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 text-slate-200">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Event Registrations</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/whoarewe/checkin"
              className="flex items-center gap-2 bg-[#ff7900] text-black px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#ff8f2b]"
            >
              QR Check-In Scanner
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-2 border border-zinc-700 bg-zinc-900 px-4 py-2 rounded-xl text-xs font-mono text-white hover:border-[#ff7900] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#ff7900]" /> Export CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("registrations")}
            className={`rounded-xl border px-4 py-2 text-xs font-mono cursor-pointer transition-colors ${
              activeTab === "registrations"
                ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
            }`}
          >
            Registrations ({registrations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profiles")}
            className={`rounded-xl border px-4 py-2 text-xs font-mono cursor-pointer transition-colors ${
              activeTab === "profiles"
                ? "border-[#ff7900] bg-[#ff7900]/15 text-[#ff7900]"
                : "border-zinc-800 bg-[#161922] text-zinc-400 hover:text-white"
            }`}
          >
            Participant Directory &middot; CSC IDs ({cyberspaceProfiles.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          {activeTab === "registrations" && (
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="bg-[#161922] border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#ff7900] focus:outline-none sm:w-72"
            >
              <option value="all">All Events ({registrations.length})</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.date})
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by CSC ID, name, reg no, phone, email, course, team, or UTR..."
              className="w-full bg-[#161922] border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#ff7900] focus:outline-none"
            />
          </div>
        </div>

        <div className="bg-[#161922] rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            {activeTab === "registrations" ? (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all registrations"
                      checked={
                        filteredRegistrations.length > 0 &&
                        filteredRegistrations.every((r) => selectedRegIds.has(r.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedRegIds(new Set(filteredRegistrations.map((r) => r.id)));
                        } else {
                          setSelectedRegIds(new Set());
                        }
                      }}
                      className="w-4 h-4 accent-[#ff7900] cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3.5">CSC ID</th>
                  <th className="px-4 py-3.5">Participant</th>
                  <th className="px-4 py-3.5">Course &amp; Year</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Team</th>
                  <th className="px-4 py-3.5">Check-In / Room</th>
                  <th className="px-4 py-3.5">UTR / Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {loadingData ? (
                  <TableSkeletonRows rows={6} cols={8} />
                ) : filteredRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-4">
                      <EmptyStateTransition
                        icon={<Search className="w-6 h-6 text-[#ff7900]" />}
                        title="No Registrations Found"
                        description="No registrations matched your current filter or search query."
                        onReset={
                          searchQuery || selectedEventId !== "all"
                            ? () => {
                                setSearchQuery("");
                                setSelectedEventId("all");
                              }
                            : undefined
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filteredRegistrations.map((reg) =>
                  {
                    const team = reg.team_id ? teamsById[reg.team_id] : undefined;
                    const utr = reg.utr_number || team?.utr_number;
                    const proof = reg.payment_proof_url || team?.payment_proof_url;
                    const isSelected = selectedRegIds.has(reg.id);
                    return (
                      <tr
                        key={reg.id}
                        className={`transition-colors ${
                          isSelected ? "bg-[#ff7900]/10" : "hover:bg-zinc-800/20"
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            aria-label={`Select ${reg.name}`}
                            checked={isSelected}
                            onChange={() => {
                              setSelectedRegIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(reg.id)) next.delete(reg.id);
                                else next.add(reg.id);
                                return next;
                              });
                            }}
                            className="w-4 h-4 accent-[#ff7900] cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#ff7900]">
                          {reg.cyberspace_id || "Pending"}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{reg.name}</div>
                          <div className="font-mono text-xs text-zinc-400">{reg.registration_no}</div>
                          {(reg.email || reg.phone) && (
                            <div className="text-[11px] text-zinc-500">
                              {[reg.email, reg.phone].filter(Boolean).join(" / ")}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-zinc-200">{reg.course}</div>
                          <div className="font-mono text-xs text-[#ff7900]">{reg.year_label}</div>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-300">
                          {eventTitleMap[reg.event_id] ?? "Event"}
                        </td>
                        <td className="px-4 py-3.5">
                          {team ? (
                            <div>
                              <div className="font-medium text-white">{team.team_name}</div>
                              <div className="text-[11px] font-mono text-zinc-400">
                                {reg.is_team_leader ? "Leader" : "Member"} ({team.invite_code})
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-mono text-zinc-500">Solo</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-mono">
                          <div className={reg.checked_in ? "text-emerald-400" : "text-zinc-500"}>
                            {reg.checked_in ? "Checked In" : "Pending"}
                          </div>
                          {(reg.allotted_room || team?.allotted_room) && (
                            <div className="text-[#ff7900]">
                              Room: {reg.allotted_room || team?.allotted_room}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {utr ? (
                            <div className="space-y-1">
                              <div className="font-mono text-xs text-emerald-400">{utr}</div>
                              <div className="flex items-center gap-3">
                                {proof && (
                                  <a
                                    href={proof}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-[#ff7900]"
                                  >
                                    Screenshot <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                {team && reg.is_team_leader && (
                                  <button
                                    type="button"
                                    onClick={() => toggleTeamVerified(team)}
                                    className={`inline-flex items-center gap-1 text-[11px] font-mono cursor-pointer ${
                                      team.payment_verified ? "text-emerald-400" : "text-zinc-400 hover:text-white"
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    {team.payment_verified ? "Verified" : "Mark Verified"}
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-mono text-zinc-500">Free / None</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-zinc-900 text-zinc-400 font-mono text-[11px] uppercase border-b border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5">CSC ID</th>
                  <th className="px-4 py-3.5">Participant</th>
                  <th className="px-4 py-3.5">Course &amp; Year</th>
                  <th className="px-4 py-3.5">Google Email &amp; Phone</th>
                  <th className="px-4 py-3.5">Events Joined</th>
                  <th className="px-4 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {loadingData ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-400 font-mono">
                      Loading participant directory...
                    </td>
                  </tr>
                ) : filteredProfiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                      No participants in directory yet.
                    </td>
                  </tr>
                ) : (
                  filteredProfiles.map((profile) =>
                  {
                    const joinedEvents =
                      eventsByParticipant[`id:${profile.cyberspace_id}`] ??
                      eventsByParticipant[`reg:${profile.registration_no.trim().toLowerCase()}`] ??
                      [];
                    return (
                      <tr key={profile.id} className="hover:bg-zinc-800/20">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#ff7900]">
                          <div>{profile.cyberspace_id}</div>
                          <div className={`text-[10px] font-normal ${profile.user_id ? "text-emerald-400" : "text-zinc-500"}`}>
                            {profile.user_id ? "Google Linked" : "Unlinked"}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {profile.avatar_url && (
                              <img
                                src={profile.avatar_url}
                                alt={profile.name}
                                className="h-7 w-7 rounded-full object-cover border border-white/15 shrink-0"
                              />
                            )}
                            <div>
                              <div className="font-semibold text-white">{profile.name}</div>
                              <div className="font-mono text-xs text-zinc-400">{profile.registration_no}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-zinc-200">{profile.course}</div>
                          <div className="font-mono text-xs text-[#ff7900]">{profile.year_label}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-zinc-400">
                          {profile.outlook_id && (
                            <div className="font-mono text-zinc-200">{profile.outlook_id}</div>
                          )}
                          {profile.email && <div className="text-zinc-300">{profile.email}</div>}
                          <div className="font-mono text-zinc-400">{profile.phone}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="font-mono text-white">{joinedEvents.length} event{joinedEvents.length === 1 ? "" : "s"}</div>
                          {joinedEvents.length > 0 && (
                            <div className="text-[11px] text-zinc-400 max-w-xs truncate">
                              {joinedEvents.join(", ")}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-zinc-500">
                          {new Date(profile.created_at).toLocaleDateString("en-IN")}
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

      <FloatingSelectionToolbar
        selectedLabels={filteredRegistrations
          .filter((r) => selectedRegIds.has(r.id))
          .map((r) => r.name)}
        onClear={() => setSelectedRegIds(new Set())}
        actions={
          <>
            <button
              type="button"
              onClick={async () => {
                const emails = filteredRegistrations
                  .filter((r) => selectedRegIds.has(r.id) && r.email)
                  .map((r) => r.email)
                  .join(", ");
                if (emails) {
                  await navigator.clipboard.writeText(emails);
                  setCopiedSelectedEmails(true);
                  setTimeout(() => setCopiedSelectedEmails(false), 1800);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-mono text-white hover:border-[#ff7900]/50 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#ff7900]" />
              {copiedSelectedEmails ? "Copied Emails" : "Copy Emails"}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7900] px-3 py-1.5 text-xs font-mono font-bold text-black hover:bg-[#ff8f2b] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </>
        }
      />
    </div>
  );
}

export default function AdminRegistrationsPage()
{
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-[#ff7900]">
          Loading registrations...
        </div>
      }
    >
      <AdminRegistrationsContent />
    </Suspense>
  );
}
