"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  getCurrentUser,
  getMyParticipantProfile,
  getMyRegisteredEvents,
  hasAccessibleMemberRow,
  isAdminEmail,
  lookupCyberspaceId,
  type MyRegisteredEventRow,
  type ParticipantDirectoryProfile
} from "@/lib/crud";
import {
  getStoredCyberspaceId,
  getStoredParticipantToken,
  saveStoredParticipantIdentity
} from "@/lib/participantProfile";
import MemberPortalShell from "@/components/member/MemberPortalShell";
import EventPassCard from "@/components/events/EventPassCard";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle
} from "lucide-react";

function MemberRegisteredEventsContent()
{
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const alreadyRegisteredEventId = searchParams.get("alreadyRegistered") ?? "";

  const [loading, setLoading] = useState(true);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isClubMember, setIsClubMember] = useState(true);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [directoryProfile, setDirectoryProfile] = useState<ParticipantDirectoryProfile | null>(null);
  const [registrations, setRegistrations] = useState<MyRegisteredEventRow[]>([]);
  const [storedCyberspaceId, setStoredCyberspaceId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [lookupRegNo, setLookupRegNo] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const fetchRegistrations = useCallback(async (overrideToken?: string | null) =>
  {
    setLoading(true);
    setLoadError(null);

    const user = await getCurrentUser(supabase);
    setSignedInEmail(user?.email ?? null);

    let effectiveToken = overrideToken ?? getStoredParticipantToken();

    if (user)
    {
      const [hasMember, isAdmin, profileRes] = await Promise.all(
      [
        hasAccessibleMemberRow(supabase),
        isAdminEmail(supabase, user.email),
        getMyParticipantProfile(supabase)
      ]);
      setIsClubMember(hasMember || isAdmin);
      if (profileRes.data)
      {
        setDirectoryProfile(profileRes.data);
        saveStoredParticipantIdentity(profileRes.data.profile_token, profileRes.data.cyberspace_id);
        setStoredCyberspaceId(profileRes.data.cyberspace_id);
        effectiveToken = profileRes.data.profile_token;
      }
      else
      {
        setDirectoryProfile(null);
      }
    }
    else
    {
      setIsClubMember(false);
      setDirectoryProfile(null);
      setStoredCyberspaceId(getStoredCyberspaceId());
    }

    const { data, error } = await getMyRegisteredEvents(supabase, effectiveToken);

    if (error)
    {
      setLoadError("Could not load registered events.");
      setRegistrations([]);
    }
    else
    {
      setRegistrations(data);
      const firstRow = data[0];
      if (firstRow)
      {
        saveStoredParticipantIdentity(firstRow.profile_token, firstRow.cyberspace_id);
        if (firstRow.cyberspace_id)
        {
          setStoredCyberspaceId(firstRow.cyberspace_id);
        }
      }
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() =>
  {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleCopy = async (key: string, value: string) =>
  {
    await navigator.clipboard.writeText(value);
    setCopiedValue(key);
    window.setTimeout(() => setCopiedValue(null), 2000);
  };

  const handleLookupSubmit = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    setLookupError(null);

    if (!lookupRegNo.trim() || lookupPhone.replace(/\D/g, "").length < 10)
    {
      setLookupError("Enter both your MUJ Registration Number and 10-digit Phone number.");
      return;
    }

    setLookingUp(true);
    const { data, error } = await lookupCyberspaceId(supabase, lookupRegNo, lookupPhone);
    setLookingUp(false);

    if (error)
    {
      setLookupError("Could not look up registrations right now.");
      return;
    }

    if (!data?.profile_token)
    {
      setLookupError("No registrations matched those details.");
      return;
    }

    saveStoredParticipantIdentity(data.profile_token, data.cyberspace_id);
    await fetchRegistrations(data.profile_token);
  };

  const handleGoogleSignIn = async () =>
  {
    setSigningInGoogle(true);
    const nextTarget = `${window.location.pathname}${window.location.search}`;
    document.cookie = `csc_auth_next=${encodeURIComponent(nextTarget)}; path=/; max-age=300; SameSite=Lax`;

    const { error } = await supabase.auth.signInWithOAuth(
    {
      provider: "google",
      options:
      {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });

    if (error)
    {
      setSigningInGoogle(false);
    }
  };

  const handleSignOut = async () =>
  {
    await supabase.auth.signOut();
    setSignedInEmail(null);
    setIsClubMember(false);
    setDirectoryProfile(null);
    await fetchRegistrations(null);
  };

  const primaryCyberspaceId = registrations[0]?.cyberspace_id || directoryProfile?.cyberspace_id || storedCyberspaceId;
  const primaryName = registrations[0]?.participant_name || directoryProfile?.name;
  const primaryRegNo = registrations[0]?.registration_no || directoryProfile?.registration_no;
  const highlightedEvent = registrations.find((r) => r.event_id === alreadyRegisteredEventId);

  return (
    <MemberPortalShell
      activeTab="events"
      isSignedIn={Boolean(signedInEmail)}
      isClubMember={isClubMember}
    >
      <div className="space-y-6">
        {alreadyRegisteredEventId && (
          <div className="border-l-2 border-[#ff7900] pl-3.5 py-1 text-sm text-zinc-200">
            {highlightedEvent
              ? `Already registered for ${highlightedEvent.event_title}.`
              : "You are already registered for this event."}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Registered Events</h1>
            <p className="text-xs sm:text-sm text-zinc-400 break-words">
              {primaryName
                ? `${primaryName} (${primaryRegNo})${directoryProfile?.outlook_id ? ` · ${directoryProfile.outlook_id}` : ""}`
                : signedInEmail || "Event registrations"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            {primaryCyberspaceId && (
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">CSC ID</div>
                  <div className="text-sm font-mono font-semibold text-[#ff7900]">{primaryCyberspaceId}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("csid", primaryCyberspaceId)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:border-white/30 hover:text-white cursor-pointer"
                  title="Copy CSC ID"
                >
                  {copiedValue === "csid" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}

            {signedInEmail && !isClubMember && (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[38px] rounded-lg border border-white/15 px-3 py-1.5 text-xs font-mono text-zinc-300 hover:border-white/30 hover:text-white cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex items-center text-sm font-mono text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin text-[#ff7900] mr-2.5" />
            Loading...
          </div>
        ) : loadError ? (
          <p className="text-sm text-rose-300">{loadError}</p>
        ) : registrations.length === 0 ? (
          <div className="space-y-5 py-2">
            {!signedInEmail ? (
              <div className="space-y-3 pb-4 border-b border-white/10">
                <p className="text-sm text-zinc-300">
                  Sign in with Google to load your CSC ID and registered events.
                </p>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={signingInGoogle}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-neutral-950 hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {signingInGoogle ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{signingInGoogle ? "Redirecting to Google..." : "Continue with Google"}</span>
                </button>
              </div>
            ) : null}

            <p className="text-sm text-zinc-400">
              {signedInEmail
                ? "No event registrations found for your account yet."
                : "Or look up legacy registrations with your MUJ Registration Number and Phone."}
            </p>

            <form onSubmit={handleLookupSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
              <input
                required
                type="text"
                autoCapitalize="characters"
                value={lookupRegNo}
                onChange={(e) => setLookupRegNo(e.target.value)}
                placeholder="MUJ Reg No."
                className="min-h-[44px] rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
              />
              <input
                required
                type="tel"
                inputMode="tel"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="Registered Phone"
                className="min-h-[44px] rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
              />
              <button
                type="submit"
                disabled={lookingUp}
                className="min-h-[44px] rounded-lg bg-[#ff7900] px-4 py-2.5 text-sm font-bold text-black hover:bg-[#ff8f2b] transition-colors cursor-pointer disabled:opacity-50"
              >
                {lookingUp ? "Checking..." : "Load Registrations"}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs text-rose-300">{lookupError}</p>
            )}

            <div className="pt-2">
              <Link href="/events" className="text-xs font-mono text-[#ff7900] hover:underline">
                Browse Events &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {registrations.map((reg) =>
            {
              const isHighlighted = reg.event_id === alreadyRegisteredEventId;
              const inviteUrl =
                reg.invite_code && typeof window !== "undefined"
                  ? `${window.location.origin}/events/forms?eventId=${reg.event_id}&team=${reg.invite_code}`
                  : "";
              const passCheckinCode =
                reg.checkin_code ||
                `CSC-${reg.registration_id.replace(/-/g, "").slice(0, 10).toUpperCase()}`;

              return (
                <article
                  key={reg.registration_id}
                  className={`py-6 first:pt-2 space-y-4 ${
                    isHighlighted ? "border-l-2 border-[#ff7900] pl-4" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {reg.event_image_url && (
                        <img
                          src={reg.event_image_url}
                          alt={reg.event_title}
                          className="h-16 w-14 rounded object-cover border border-white/10 shrink-0"
                        />
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-400">
                          <span className="text-[#ff7900]">
                            {reg.event_is_paid ? `${reg.event_ticket_price} INR` : "Free"}
                          </span>
                          <span>/</span>
                          <span>{reg.registration_no}</span>
                          {reg.event_is_paid && (
                            <>
                              <span>/</span>
                              <span className={reg.payment_verified ? "text-emerald-400" : "text-amber-300"}>
                                {reg.payment_verified ? "Payment Verified" : "Pending Verification"}
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="text-xl font-bold text-white break-words">{reg.event_title}</h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#ff7900]" />
                            {reg.event_date}
                          </span>
                          {reg.event_time && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#ff7900]" />
                              {reg.event_time}
                            </span>
                          )}
                          {reg.event_venue && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#ff7900]" />
                              {reg.event_venue}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!reg.event_is_paid && reg.whatsapp_group_link && (
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={reg.whatsapp_group_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Group</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(`wa-${reg.registration_id}`, reg.whatsapp_group_link!)}
                          className="min-h-[40px] rounded-lg border border-white/15 px-3 py-2 text-xs font-mono text-zinc-300 hover:border-white/30 cursor-pointer"
                        >
                          {copiedValue === `wa-${reg.registration_id}` ? "Copied" : "Copy"}
                        </button>
                      </div>
                    )}
                  </div>

                  {reg.event_is_team_event && reg.team_name && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-300 pt-1">
                      <div>
                        Team <span className="text-white font-semibold">{reg.team_name}</span>
                        {" "}({reg.is_team_leader ? "Leader" : "Member"} · Code{" "}
                        <span className="font-mono text-white">{reg.invite_code}</span>)
                      </div>

                      {reg.is_team_leader && inviteUrl && (
                        <button
                          type="button"
                          onClick={() => handleCopy(`team-${reg.registration_id}`, inviteUrl)}
                          className="self-start sm:self-auto font-mono text-[#ff7900] hover:underline cursor-pointer"
                        >
                          {copiedValue === `team-${reg.registration_id}` ? "Invite Link Copied" : "Copy Team Invite Link"}
                        </button>
                      )}
                    </div>
                  )}

                  <EventPassCard
                    registrationId={reg.registration_id}
                    profileToken={reg.profile_token ?? getStoredParticipantToken()}
                    checkinCode={passCheckinCode}
                    cyberspaceId={reg.cyberspace_id}
                    participantName={reg.participant_name}
                    registrationNo={reg.registration_no}
                    course={reg.course}
                    yearLabel={reg.year_label}
                    eventTitle={reg.event_title}
                    eventDate={reg.event_date}
                    eventTime={reg.event_time}
                    eventVenue={reg.event_venue}
                    isPaid={reg.event_is_paid}
                    teamName={reg.team_name}
                    inviteCode={reg.invite_code}
                    isTeamLeader={reg.is_team_leader}
                    checkedIn={reg.checked_in}
                    allottedRoom={reg.allotted_room}
                  />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </MemberPortalShell>
  );
}

export default function MemberRegisteredEventsPage()
{
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-sm font-mono text-zinc-400">
          Loading...
        </div>
      }
    >
      <MemberRegisteredEventsContent />
    </Suspense>
  );
}
