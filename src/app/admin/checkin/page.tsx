"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  findAdminScanTarget,
  listEventOptionsForAdmin,
  logAdminAuditEvent,
  updateRegistrationCheckinAndRoom,
  verifyAdminSession,
  type AdminScanResult,
  type EventOptionRow
} from "@/lib/crud";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
  Users
} from "lucide-react";

function playBeep()
{
  try
  {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx)
    {
      return;
    }
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }
  catch
  {
  }
}

export default function AdminCheckInPage()
{
  const supabase = useMemo(() => createClient(), []);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [events, setEvents] = useState<EventOptionRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("all");

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [scanResult, setScanResult] = useState<AdminScanResult | null>(null);
  const [roomInput, setRoomInput] = useState("");
  const [recentRooms, setRecentRooms] = useState<string[]>([]);
  const [applyToTeam, setApplyToTeam] = useState(true);
  const [markWholeTeam, setMarkWholeTeam] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() =>
  {
    const verify = async () =>
    {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "checkin");
      setAdminEmail(email);
      if (isAdmin)
      {
        setIsAuthorized(true);
        const list = await listEventOptionsForAdmin(supabase);
        setEvents(list);
      }
      else
      {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase]);

  const stopCamera = useCallback(async () =>
  {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setCameraActive(false);
    if (!scanner)
    {
      return;
    }
    try
    {
      await scanner.stop();
      scanner.clear();
    }
    catch
    {
    }
  }, []);

  useEffect(() =>
  {
    return () =>
    {
      const scanner = scannerRef.current;
      if (scanner)
      {
        scanner.stop().catch(() => {});
      }
    };
  }, []);

  const handleLookup = useCallback(async (rawCode: string) =>
  {
    const trimmed = rawCode.trim();
    if (!trimmed)
    {
      return;
    }
    setLookingUp(true);
    setLookupError(null);
    setSaveMessage(null);

    const { data, error } = await findAdminScanTarget(supabase, trimmed, selectedEventId);
    setLookingUp(false);

    if (error || !data)
    {
      setScanResult(null);
      setLookupError(error || "Pass not found.");
      return;
    }

    setScanResult(data);
    setRoomInput(data.primary.allotted_room || data.team?.allotted_room || "");
    setApplyToTeam(Boolean(data.team));
    setMarkWholeTeam(Boolean(data.team));
  }, [supabase, selectedEventId]);

  const startCamera = async () =>
  {
    setCameraError(null);
    setLookupError(null);

    try
    {
      const { Html5Qrcode } = await import("html5-qrcode");
      const qr = new Html5Qrcode("csc-qr-reader");
      scannerRef.current = qr;
      setCameraActive(true);

      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) =>
        {
          const now = Date.now();
          if (
            decodedText === lastScanRef.current.code &&
            now - lastScanRef.current.at < 2500
          )
          {
            return;
          }
          lastScanRef.current = { code: decodedText, at: now };
          playBeep();
          setManualCode(decodedText);
          handleLookup(decodedText);
        },
        () =>
        {
        }
      );
    }
    catch (err)
    {
      setCameraActive(false);
      scannerRef.current = null;
      const message = err instanceof Error ? err.message : "Could not access camera.";
      setCameraError(message);
    }
  };

  const handleConfirmCheckIn = async () =>
  {
    if (!scanResult || !adminEmail)
    {
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    setLookupError(null);

    const cleanRoom = roomInput.trim() || null;

    const { error } = await updateRegistrationCheckinAndRoom(supabase,
    {
      registrationId: scanResult.primary.id,
      teamId: scanResult.team?.id ?? null,
      checkedIn: true,
      allottedRoom: cleanRoom,
      applyRoomToTeam: Boolean(scanResult.team && applyToTeam),
      markWholeTeamCheckedIn: Boolean(scanResult.team && applyToTeam && markWholeTeam),
      adminEmail
    });

    if (error)
    {
      setLookupError(error);
      setSaving(false);
      return;
    }

    if (cleanRoom && !recentRooms.includes(cleanRoom))
    {
      setRecentRooms((prev) => [cleanRoom, ...prev].slice(0, 6));
    }

    await logAdminAuditEvent(supabase,
    {
      action: "CHECKIN",
      tableName: "event_registrations",
      recordId: scanResult.primary.id,
      summary: `Checked in ${scanResult.primary.name}${scanResult.team ? ` (${scanResult.team.team_name})` : ""}${cleanRoom ? ` -> Room ${cleanRoom}` : ""}`,
      newData:
      {
        event_title: scanResult.eventTitle,
        cyberspace_id: scanResult.primary.cyberspace_id,
        allotted_room: cleanRoom,
        team_applied: Boolean(scanResult.team && applyToTeam)
      }
    });

    const refreshed = await findAdminScanTarget(
      supabase,
      scanResult.primary.checkin_code || scanResult.primary.id,
      selectedEventId
    );
    if (refreshed.data)
    {
      setScanResult(refreshed.data);
    }

    setSaveMessage(
      cleanRoom
        ? `Attendance marked and Room ${cleanRoom} allotted.`
        : "Attendance marked."
    );
    setSaving(false);
  };

  const handleToggleSingleMember = async (memberId: string, nextValue: boolean) =>
  {
    if (!scanResult || !adminEmail)
    {
      return;
    }
    setSaving(true);
    const { error } = await updateRegistrationCheckinAndRoom(supabase,
    {
      registrationId: memberId,
      teamId: null,
      checkedIn: nextValue,
      allottedRoom: roomInput.trim() || scanResult.team?.allotted_room || null,
      applyRoomToTeam: false,
      markWholeTeamCheckedIn: false,
      adminEmail
    });
    if (!error)
    {
      const refreshed = await findAdminScanTarget(
        supabase,
        scanResult.primary.checkin_code || scanResult.primary.id,
        selectedEventId
      );
      if (refreshed.data)
      {
        setScanResult(refreshed.data);
      }
    }
    setSaving(false);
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
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-mono text-zinc-400 mb-1">
              <Link href="/admin" className="hover:text-[#ff7900]">Admin</Link> / QR Check-In &amp; Rooms
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Gate Check-In &amp; Room Allotment</h1>
          </div>
          <Link
            href="/admin/registeration"
            className="text-xs font-mono text-[#ff7900] hover:underline"
          >
            View All Registrations &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="min-h-[44px] bg-[#161922] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
          >
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer transition-colors ${
              cameraActive
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-[#ff7900] text-black hover:bg-[#ff8f2b]"
            }`}
          >
            {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            <span>{cameraActive ? "Stop Camera" : "Start Camera Scanner"}</span>
          </button>
        </div>

        {cameraError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {cameraError}
          </div>
        )}

        <div className={cameraActive ? "rounded-2xl overflow-hidden border border-[#ff7900]/50 bg-black p-2" : "hidden"}>
          <div id="csc-qr-reader" className="w-full max-w-md mx-auto" />
        </div>

        <form
          onSubmit={(e) =>
          {
            e.preventDefault();
            handleLookup(manualCode);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoCapitalize="characters"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Scan QR or enter Check-In Code, Cyberspace ID, Reg No., or Team Code..."
              className="min-h-[44px] w-full bg-[#161922] border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp}
            className="min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-mono text-white hover:border-[#ff7900] cursor-pointer disabled:opacity-50"
          >
            {lookingUp ? "Searching..." : "Lookup Pass"}
          </button>
        </form>

        {lookupError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {lookupError}
          </div>
        )}

        {scanResult && (
          <div className="rounded-2xl border border-zinc-800 bg-[#161922] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="text-[#ff7900] font-semibold">
                    {scanResult.primary.cyberspace_id || "No ID"}
                  </span>
                  <span className="text-zinc-600">/</span>
                  <span className="text-zinc-400">{scanResult.eventTitle}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  {scanResult.primary.name}
                </h2>
                <p className="text-xs font-mono text-zinc-400">
                  {scanResult.primary.registration_no} &middot; {scanResult.primary.course} &middot; {scanResult.primary.year_label}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                {scanResult.primary.checked_in ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Checked In
                  </span>
                ) : (
                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-zinc-300">
                    Not Checked In
                  </span>
                )}

                {scanResult.isPaid && (
                  <span
                    className={`rounded-full border px-3 py-1 ${
                      scanResult.team?.payment_verified
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {scanResult.team?.payment_verified ? "Payment Verified" : "Verify Payment"}
                  </span>
                )}
              </div>
            </div>

            {scanResult.primary.checked_in && scanResult.primary.checked_in_at && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 font-mono">
                Already checked in on {new Date(scanResult.primary.checked_in_at).toLocaleString("en-IN")}
                {scanResult.primary.checked_in_by ? ` by ${scanResult.primary.checked_in_by}` : ""}
                {scanResult.primary.allotted_room ? ` (Room ${scanResult.primary.allotted_room})` : ""}
              </div>
            )}

            {scanResult.team && (
              <div className="space-y-3 rounded-xl border border-zinc-800 bg-black/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Users className="w-4 h-4 text-[#ff7900]" />
                    Team: {scanResult.team.team_name} ({scanResult.team.invite_code})
                  </span>
                  <span className="font-mono text-zinc-400">
                    {scanResult.teamMembers.length} registered
                  </span>
                </div>

                <div className="divide-y divide-zinc-800/70">
                  {scanResult.teamMembers.map((member) => (
                    <div key={member.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-white">
                          {member.name}{" "}
                          <span className="font-mono text-[11px] text-zinc-400">
                            ({member.is_team_leader ? "Leader" : "Member"})
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          {member.registration_no}
                          {member.cyberspace_id ? ` · ${member.cyberspace_id}` : ""}
                          {member.allotted_room ? ` · Room ${member.allotted_room}` : ""}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleSingleMember(member.id, !member.checked_in)}
                        className={`min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                          member.checked_in
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-[#ff7900]"
                        }`}
                      >
                        {member.checked_in ? "Present" : "Mark Present"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-400">
                <MapPin className="w-3.5 h-3.5 text-[#ff7900]" />
                <span>Allot Room / Hall / Table</span>
              </label>
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="e.g. AB1-204, Sharda Pai, Lab 3"
                className="min-h-[44px] w-full bg-black border border-zinc-700 rounded-xl px-4 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
              />

              {recentRooms.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-zinc-500">Recent:</span>
                  {recentRooms.map((room) => (
                    <button
                      key={room}
                      type="button"
                      onClick={() => setRoomInput(room)}
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-mono text-zinc-300 hover:border-[#ff7900] cursor-pointer"
                    >
                      {room}
                    </button>
                  ))}
                </div>
              )}

              {scanResult.team && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <label className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-black/50 p-3 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyToTeam}
                      onChange={(e) => setApplyToTeam(e.target.checked)}
                      className="w-4 h-4 accent-[#ff7900]"
                    />
                    <span>Allot same room to entire team</span>
                  </label>

                  <label className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-black/50 p-3 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markWholeTeam}
                      disabled={!applyToTeam}
                      onChange={(e) => setMarkWholeTeam(e.target.checked)}
                      className="w-4 h-4 accent-[#ff7900]"
                    />
                    <span>Mark whole team checked in</span>
                  </label>
                </div>
              )}
            </div>

            {saveMessage && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-mono text-emerald-300">
                {saveMessage}
              </div>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmCheckIn}
              className="min-h-[48px] w-full rounded-xl bg-[#ff7900] px-5 py-3 text-sm font-bold text-black hover:bg-[#ff8f2b] transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Check-In &amp; Save Room</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
