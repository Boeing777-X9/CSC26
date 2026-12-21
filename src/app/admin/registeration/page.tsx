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
import { CheckCircle2, Download, ExternalLink, ShieldAlert, Search } from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<"registrations" | "profiles">("registrations");
  const [teamsById, setTeamsById] = useState<Record<string, TeamRow>>({});
  const [loadingData, setLoadingData] = useState(false);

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
        "Cyberspace ID",
        "Name",
        "Registration No",
        "Course",
        "Year",
        "Phone",
        "Email",
        "Issued At"
      ];

      const rows = filteredProfiles.map((profile) =>
      {
        const cells =
        [
          profile.cyberspace_id,
          profile.name,
          profile.registration_no,
          profile.course,
          profile.year_label,
          profile.phone,
          profile.email ?? "",
          profile.created_at
        ];
        return cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",");
      });

      const csv = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "csc-cyberspace-ids.csv";
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers =
    [
      "Cyberspace ID",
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
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / Registrations
            </div>
            <h1 className="text-3xl font-bold text-white">Event Registrations</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/checkin"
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
            Cyberspace IDs ({cyberspaceProfiles.length})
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
              placeholder="Search by Cyberspace ID, name, reg no, phone, course, team, or UTR..."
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
                  <th className="px-4 py-3.5">Cyberspace ID</th>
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
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-zinc-400 font-mono">
                      Loading registrations...
                    </td>
                  </tr>
                ) : filteredRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                      No registrations found.
                    </td>
                  </tr>
                ) : (
                  filteredRegistrations.map((reg) =>
                  {
                    const team = reg.team_id ? teamsById[reg.team_id] : undefined;
                    const utr = reg.utr_number || team?.utr_number;
                    const proof = reg.payment_proof_url || team?.payment_proof_url;
                    return (
                      <tr key={reg.id} className="hover:bg-zinc-800/20">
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
                  <th className="px-4 py-3.5">Cyberspace ID</th>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Registration No</th>
                  <th className="px-4 py-3.5">Course &amp; Year</th>
                  <th className="px-4 py-3.5">Phone &amp; Email</th>
                  <th className="px-4 py-3.5">Issued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {loadingData ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-400 font-mono">
                      Loading Cyberspace IDs...
                    </td>
                  </tr>
                ) : filteredProfiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                      No Cyberspace IDs issued yet.
                    </td>
                  </tr>
                ) : (
                  filteredProfiles.map((profile) => (
                    <tr key={profile.id} className="hover:bg-zinc-800/20">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#ff7900]">
                        {profile.cyberspace_id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-white">
                        {profile.name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">
                        {profile.registration_no}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-zinc-200">{profile.course}</div>
                        <div className="font-mono text-xs text-[#ff7900]">{profile.year_label}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-400">
                        <div className="font-mono text-zinc-200">{profile.phone}</div>
                        {profile.email && <div className="text-zinc-500">{profile.email}</div>}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-500">
                        {new Date(profile.created_at).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))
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
