"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  getEventById,
  getEventTeamSummary,
  getMyRegisteredEvents,
  listOpenRegistrationEvents,
  lookupCyberspaceId,
  submitEventRegistration,
  type CyberspaceIdLookupResult,
  type EventRecord,
  type SubmitRegistrationResponse,
  type TeamSummary
} from "@/lib/crud";
import { getStoredParticipantToken, saveStoredParticipantIdentity } from "@/lib/participantProfile";
import EventPassCard from "@/components/events/EventPassCard";
import {
  MUJ_COURSE_GROUPS,
  calculateYearFromRegNo,
  extractUtrFromOcrText
} from "@/data/mujCourses";
import { syncVisitorProfile } from "@/lib/trackSocialClick";
import {
  Calendar,
  MapPin,
  Clock,
  ExternalLink,
  UploadCloud,
  ScanLine,
  Copy,
  Check,
  Users,
  AlertCircle,
  Loader2,
  ArrowLeft,
  BadgeCheck,
  MessageCircle
} from "lucide-react";

function EventFormsContent()
{
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const eventIdParam = searchParams.get("eventId") ?? "";
  const teamCodeParam = (searchParams.get("team") ?? "").trim().toUpperCase();

  const [loadingEvent, setLoadingEvent] = useState(true);
  const [openEvents, setOpenEvents] = useState<EventRecord[]>([]);
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [teamMode, setTeamMode] = useState<"create" | "join">(teamCodeParam ? "join" : "create");
  const [teamName, setTeamName] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState(teamCodeParam);
  const [teamSummary, setTeamSummary] = useState<TeamSummary | null>(null);
  const [teamLookupError, setTeamLookupError] = useState<string | null>(null);
  const [lookingUpTeam, setLookingUpTeam] = useState(false);

  const [name, setName] = useState("");
  const [registrationNo, setRegistrationNo] = useState("");
  const [course, setCourse] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [paymentPreview, setPaymentPreview] = useState<string>("");
  const [paymentProofUrl, setPaymentProofUrl] = useState<string>("");
  const [utrNumber, setUtrNumber] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [scanningOcr, setScanningOcr] = useState(false);
  const [ocrStatusText, setOcrStatusText] = useState<string | null>(null);

  const [registeredEventIds, setRegisteredEventIds] = useState<Set<string>>(new Set());
  const [alreadyRegisteredRedirect, setAlreadyRegisteredRedirect] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmitRegistrationResponse | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCyberspaceId, setCopiedCyberspaceId] = useState(false);
  const [copiedWaLink, setCopiedWaLink] = useState(false);

  const [showIdLookup, setShowIdLookup] = useState(false);
  const [lookupRegNo, setLookupRegNo] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookingUpId, setLookingUpId] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<CyberspaceIdLookupResult | null>(null);

  const computedYear = useMemo(() => calculateYearFromRegNo(registrationNo), [registrationNo]);

  useEffect(() =>
  {
    const loadEvents = async () =>
    {
      setLoadingEvent(true);
      setLoadError(null);

      const myEventsRes = await getMyRegisteredEvents(supabase, getStoredParticipantToken());
      const regIds = new Set<string>();
      if (!myEventsRes.error && myEventsRes.data.length > 0)
      {
        for (const row of myEventsRes.data)
        {
          regIds.add(row.event_id);
        }
        const firstRow = myEventsRes.data[0];
        saveStoredParticipantIdentity(firstRow.profile_token, firstRow.cyberspace_id);
      }
      setRegisteredEventIds(regIds);

      if (eventIdParam)
      {
        const { data, error } = await getEventById(supabase, eventIdParam);

        if (error || !data)
        {
          setLoadError("Event not found.");
          setEvent(null);
        }
        else
        {
          setEvent(data);
          if (regIds.has(data.id))
          {
            setAlreadyRegisteredRedirect(true);
            router.replace(`/member/events?alreadyRegistered=${data.id}`);
          }
        }
        setLoadingEvent(false);
        return;
      }

      const { data, error } = await listOpenRegistrationEvents(supabase);

      if (error)
      {
        setLoadError("Unable to load open registration forms.");
      }
      else
      {
        setOpenEvents(data);
        if (data.length === 1)
        {
          setEvent(data[0]);
          if (regIds.has(data[0].id))
          {
            setAlreadyRegisteredRedirect(true);
            router.replace(`/member/events?alreadyRegistered=${data[0].id}`);
          }
        }
      }
      setLoadingEvent(false);
    };

    loadEvents();
  }, [supabase, eventIdParam, router]);

  useEffect(() =>
  {
    if (!alreadyRegisteredRedirect || !event?.id)
    {
      return;
    }
    router.replace(`/member/events?alreadyRegistered=${event.id}`);
  }, [alreadyRegisteredRedirect, event?.id, router]);

  const lookupTeam = useCallback(async (targetEventId: string, code: string) =>
  {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode)
    {
      setTeamSummary(null);
      setTeamLookupError(null);
      return;
    }

    setLookingUpTeam(true);
    setTeamLookupError(null);

    const { data: row, error } = await getEventTeamSummary(supabase, targetEventId, cleanCode);

    if (error)
    {
      setTeamSummary(null);
      setTeamLookupError("Could not look up team code.");
      setLookingUpTeam(false);
      return;
    }

    if (!row)
    {
      setTeamSummary(null);
      setTeamLookupError("No team found with that invite code for this event.");
    }
    else
    {
      setTeamSummary(row);
    }
    setLookingUpTeam(false);
  }, [supabase]);

  useEffect(() =>
  {
    if (event?.id && event.is_team_event && teamMode === "join" && inviteCodeInput.trim().length >= 4)
    {
      lookupTeam(event.id, inviteCodeInput);
    }
  }, [event?.id, event?.is_team_event, teamMode, inviteCodeInput, lookupTeam]);

  const isTeamJoin = Boolean(event?.is_team_event && teamMode === "join");
  const requiresPayment = Boolean(event?.is_paid) && !isTeamJoin;
  const teamIsFull = Boolean(teamSummary && teamSummary.member_count >= teamSummary.max_size);

  const handlePaymentImageChange = async (e: React.ChangeEvent<HTMLInputElement>) =>
  {
    const file = e.target.files?.[0];
    if (!file || !event)
    {
      return;
    }

    setSubmitError(null);
    setOcrStatusText("Uploading screenshot and scanning UTR...");
    setPaymentProofUrl("");

    const localPreviewUrl = URL.createObjectURL(file);
    setPaymentPreview(localPreviewUrl);

    setUploadingProof(true);
    setScanningOcr(true);

    const uploadPromise = (async () =>
    {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("eventId", event.id);

      const res = await fetch("/api/events/upload-payment",
      {
        method: "POST",
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.url)
      {
        throw new Error(json.error || "Failed to upload payment screenshot.");
      }
      return json.url as string;
    })();

    const ocrPromise = (async () =>
    {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", undefined,
      {
        logger: (msg) =>
        {
          if (msg.status === "recognizing text")
          {
            const pct = Math.round((msg.progress || 0) * 100);
            setOcrStatusText(`Scanning payment screenshot (${pct}%)...`);
          }
        }
      });

      try
      {
        const { data: { text } } = await worker.recognize(file);
        return extractUtrFromOcrText(text);
      }
      finally
      {
        await worker.terminate();
      }
    })();

    try
    {
      const [uploadedUrl, detectedUtr] = await Promise.all([uploadPromise, ocrPromise]);
      setPaymentProofUrl(uploadedUrl);
      if (detectedUtr)
      {
        setUtrNumber(detectedUtr);
        setOcrStatusText(`Detected UTR / Transaction ID: ${detectedUtr}`);
      }
      else
      {
        setOcrStatusText("Screenshot uploaded. UTR could not be auto-detected; enter it manually below.");
      }
    }
    catch (err)
    {
      const message = err instanceof Error ? err.message : "Failed to process payment screenshot.";
      setSubmitError(message);
      setOcrStatusText(null);
    }
    finally
    {
      setUploadingProof(false);
      setScanningOcr(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    if (!event)
    {
      return;
    }
    setSubmitError(null);

    if (!computedYear)
    {
      setSubmitError("Enter a valid MUJ Registration Number starting with the 2-digit admission year (for example 25...).");
      return;
    }

    if (!course)
    {
      setSubmitError("Select your MUJ course.");
      return;
    }

    const cleanPhoneDigits = phone.replace(/\D/g, "");
    if (cleanPhoneDigits.length < 10 || cleanPhoneDigits.length > 15)
    {
      setSubmitError("Enter a valid 10-digit Phone / WhatsApp number.");
      return;
    }

    if (event.is_team_event)
    {
      if (teamMode === "join")
      {
        if (!teamSummary || teamIsFull)
        {
          setSubmitError(teamIsFull ? "This team is already full." : "Enter a valid team invite code.");
          return;
        }
      }
      else if (!teamName.trim())
      {
        setSubmitError("Enter a team name.");
        return;
      }
    }

    if (requiresPayment)
    {
      if (!paymentProofUrl)
      {
        setSubmitError("Upload your Razorpay payment screenshot first.");
        return;
      }
      if (!utrNumber.trim())
      {
        setSubmitError("Enter the UTR / Transaction ID from your payment.");
        return;
      }
    }

    setSubmitting(true);

    const { data, error } = await submitEventRegistration(supabase,
    {
      eventId: event.id,
      name: name.trim(),
      registrationNo: registrationNo.trim(),
      course,
      year: computedYear.year,
      yearLabel: computedYear.label,
      email: email.trim() || null,
      phone: phone.trim(),
      teamInviteCode: isTeamJoin ? inviteCodeInput.trim().toUpperCase() : null,
      teamName: event.is_team_event && teamMode === "create" ? teamName.trim() : null,
      paymentProofUrl: requiresPayment ? paymentProofUrl : null,
      utrNumber: requiresPayment ? utrNumber.trim() : null
    });

    if (error || !data)
    {
      const msg = error || "Registration failed. Please verify your details.";
      if (msg.toLowerCase().includes("already registered"))
      {
        const { data: lookupData } = await lookupCyberspaceId(supabase, registrationNo, phone);
        if (lookupData?.profile_token)
        {
          saveStoredParticipantIdentity(lookupData.profile_token, lookupData.cyberspace_id);
        }
        setAlreadyRegisteredRedirect(true);
        setSubmitting(false);
        return;
      }
      setSubmitError(msg);
      setSubmitting(false);
      return;
    }

    saveStoredParticipantIdentity(data.profile_token, data.cyberspace_id);
    setRegisteredEventIds((prev) =>
    {
      const next = new Set(prev);
      next.add(event.id);
      return next;
    });

    syncVisitorProfile(
    {
      name: name.trim(),
      registrationNo: registrationNo.trim(),
      email: email.trim() || undefined,
      sourceHint: "form"
    });
    setSubmitted(data);
    setSubmitting(false);
  };

  const shareInviteUrl =
    submitted?.invite_code && event && typeof window !== "undefined"
      ? `${window.location.origin}/events/forms?eventId=${event.id}&team=${submitted.invite_code}`
      : "";

  const freeWaGroupLink =
    event && !event.is_paid
      ? (submitted?.whatsapp_group_link || event.whatsapp_group_link || "").trim()
      : "";

  const handleCopyInvite = async () =>
  {
    if (!shareInviteUrl)
    {
      return;
    }
    await navigator.clipboard.writeText(shareInviteUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCyberspaceId = async () =>
  {
    const idValue = submitted?.cyberspace_id?.trim();
    if (!idValue)
    {
      return;
    }
    await navigator.clipboard.writeText(idValue);
    setCopiedCyberspaceId(true);
    window.setTimeout(() => setCopiedCyberspaceId(false), 2000);
  };

  const handleCopyWaLink = async () =>
  {
    if (!freeWaGroupLink)
    {
      return;
    }
    await navigator.clipboard.writeText(freeWaGroupLink);
    setCopiedWaLink(true);
    window.setTimeout(() => setCopiedWaLink(false), 2000);
  };

  const handleLookupCyberspaceId = async () =>
  {
    setLookupError(null);
    setLookupResult(null);

    if (!lookupRegNo.trim() || lookupPhone.replace(/\D/g, "").length < 10)
    {
      setLookupError("Enter both your MUJ Registration Number and 10-digit Phone number.");
      return;
    }

    setLookingUpId(true);
    const { data, error } = await lookupCyberspaceId(supabase, lookupRegNo, lookupPhone);
    setLookingUpId(false);

    if (error)
    {
      setLookupError("Could not verify Cyberspace ID right now.");
      return;
    }

    if (!data)
    {
      setLookupError("No existing Cyberspace ID matched those details. Submitting this form will issue one.");
      return;
    }

    if (data)
    {
      saveStoredParticipantIdentity(data.profile_token, data.cyberspace_id);
    }

    setLookupResult(data);
    setName(data.name);
    setRegistrationNo(data.registration_no);
    setCourse(data.course);
    setPhone(data.phone);
    if (data.email)
    {
      setEmail(data.email);
    }
  };

  if (loadingEvent)
  {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-zinc-400 font-mono text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#ff7900] mr-2.5" />
        Loading registration form...
      </div>
    );
  }

  if (loadError)
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-4 py-12 flex items-center justify-center">
        <div className="max-w-md w-full rounded-xl border border-white/10 bg-[#0b0d14]/90 p-7 space-y-4">
          <p className="text-sm text-rose-300">{loadError}</p>
          <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#ff7900] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
          </Link>
        </div>
      </div>
    );
  }

  if (!event)
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="border-b border-white/10 pb-4 flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Event Registration</h1>
              <p className="text-sm text-zinc-400 mt-1">Select an active event to continue.</p>
            </div>
            <Link href="/events" className="text-xs font-mono text-zinc-400 hover:text-white">
              &larr; Events
            </Link>
          </div>

          {openEvents.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0b0d14]/90 p-6 text-sm text-zinc-400">
              No events currently have open registrations.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {openEvents.map((ev) =>
              {
                const isAlreadyReg = registeredEventIds.has(ev.id);
                return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() =>
                    router.push(
                      isAlreadyReg
                        ? `/member/events?alreadyRegistered=${ev.id}`
                        : `/events/forms?eventId=${ev.id}`
                    )
                  }
                  className="text-left rounded-xl border border-white/10 bg-[#0b0d14]/90 p-5 hover:border-[#ff7900]/60 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-[#ff7900]">
                    <span>{ev.date}</span>
                    <span>{ev.is_paid ? `${ev.ticket_price ?? 0} INR` : "Free"}</span>
                  </div>
                  <div className="text-lg font-bold text-white">{ev.title}</div>
                  <div className="text-xs text-zinc-400 line-clamp-2">{ev.description}</div>
                </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const posterUrl = event.image_url || event.image || "";

  if (alreadyRegisteredRedirect)
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-4 py-12 flex items-center justify-center">
        <div className="max-w-md w-full rounded-xl border border-[#ff7900]/40 bg-[#0b0d14]/90 p-7 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#ff7900]">
            <AlertCircle className="w-4 h-4" />
            <span>Already Registered</span>
          </div>
          <h1 className="text-xl font-bold text-white">{event.title}</h1>
          <p className="text-sm text-zinc-300">
            You have already registered for this event. Only one registration per person is allowed. Redirecting to your registered events...
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href={`/member/events?alreadyRegistered=${event.id}`}
              className="rounded-lg bg-[#ff7900] px-4 py-2 text-xs font-bold text-black hover:bg-[#ff8f2b] transition-colors"
            >
              View Registered Events
            </Link>
            <Link href="/events" className="text-xs font-mono text-zinc-400 hover:text-white">
              &larr; Back to Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submitted)
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-xl rounded-xl border border-white/10 bg-[#0b0d14]/90 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 border-b border-white/10 pb-5">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Registration Confirmed
            </span>
            <h1 className="text-2xl font-bold text-white">{event.title}</h1>
            <p className="text-sm text-zinc-400">
              {name} ({registrationNo.toUpperCase()}) &middot; {course} &middot; {computedYear?.label}
            </p>
          </div>

          {submitted.cyberspace_id && (
            <div className="rounded-xl border border-[#ff7900]/40 bg-[#ff7900]/10 p-4 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#ff7900]">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Your Cyberspace ID</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCyberspaceId}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#ff7900]/40 bg-black/50 px-2.5 py-1 text-xs font-mono text-white hover:border-[#ff7900] cursor-pointer"
                >
                  {copiedCyberspaceId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCyberspaceId ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="text-xl sm:text-2xl font-mono font-bold tracking-wider text-white">
                {submitted.cyberspace_id}
              </div>
              <p className="text-xs text-zinc-300">
                Save this ID. It stays linked to {registrationNo.toUpperCase()} for all Cyber Space Club events.
              </p>
            </div>
          )}

          <EventPassCard
            registrationId={submitted.registration_id}
            profileToken={submitted.profile_token ?? getStoredParticipantToken()}
            checkinCode={
              submitted.checkin_code ||
              `CSC-${submitted.registration_id.replace(/-/g, "").slice(0, 10).toUpperCase()}`
            }
            cyberspaceId={submitted.cyberspace_id}
            participantName={name}
            registrationNo={registrationNo.toUpperCase()}
            course={course}
            yearLabel={computedYear?.label ?? ""}
            eventTitle={event.title}
            eventDate={event.date}
            eventTime={event.time}
            eventVenue={event.venue}
            isPaid={Boolean(event.is_paid)}
            teamName={submitted.team_name}
            inviteCode={submitted.invite_code}
            isTeamLeader={submitted.is_team_leader}
          />

          {freeWaGroupLink && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
                  <MessageCircle className="w-4 h-4" />
                  <span>Event WhatsApp Group</span>
                </div>
                <p className="text-xs text-zinc-300">
                  Join the official WhatsApp group for updates, venue announcements, and coordination.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <a
                  href={freeWaGroupLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-emerald-400 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Join WhatsApp Group</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyWaLink}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-mono text-zinc-200 hover:border-emerald-400 cursor-pointer"
                >
                  {copiedWaLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedWaLink ? "Copied Link" : "Copy Link"}</span>
                </button>
              </div>
            </div>
          )}

          {submitted.invite_code && (
            <div className="space-y-4">
              {submitted.is_team_leader ? (
                <>
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-white">
                      Share Team Invite Link ({submitted.team_name})
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Send this link to your teammates (up to {submitted.max_team_size} total members). They can join this team without paying again.
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/15 bg-black/60 p-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-zinc-200 truncate">
                      {shareInviteUrl}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-[#ff7900] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#ff8f2b] cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? "Copied" : "Copy"}</span>
                    </button>
                  </div>

                  <div className="text-xs font-mono text-zinc-400">
                    Team Code: <span className="text-white font-semibold">{submitted.invite_code}</span>
                  </div>
                </>
              ) : (
                <div className="text-sm text-zinc-300">
                  Joined team <span className="text-white font-semibold">{submitted.team_name}</span> ({submitted.invite_code}).
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <Link href="/events" className="text-zinc-400 hover:text-white">
              &larr; Back to Events
            </Link>
            <Link
              href="/member/events"
              className="text-[#ff7900] hover:underline"
            >
              View Registered Events &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] px-3.5 py-4 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-5 sm:space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 sm:pb-4">
          <Link href="/events" className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-mono text-zinc-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
          </Link>
          <span className="text-xs font-mono text-zinc-400">
            {event.is_paid ? `Fee: ${event.ticket_price ?? 0} INR` : "Free Entry"}
          </span>
        </div>

        <div className="lg:hidden rounded-xl border border-white/10 bg-[#0b0d14]/90 p-4 space-y-3">
          <div className="flex items-start gap-3.5">
            {posterUrl && (
              <img
                src={posterUrl}
                alt={event.title}
                className="h-20 w-16 rounded-lg object-cover border border-white/10 shrink-0"
              />
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                {event.category && <span className="text-[#ff7900]">{event.category}</span>}
                {event.is_team_event && (
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Users className="w-3 h-3 text-[#ff7900]" />
                    Team (up to {event.max_team_size ?? 4})
                  </span>
                )}
              </div>
              <h1 className="text-xl font-bold text-white leading-tight break-words">
                {event.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#ff7900]" />
                  {event.date}
                </span>
                {event.venue && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#ff7900]" />
                    {event.venue}
                  </span>
                )}
              </div>
            </div>
          </div>
          {event.description && (
            <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-5 space-y-4">
            {posterUrl && (
              <div className="rounded-xl overflow-hidden border border-white/10 bg-black">
                <img src={posterUrl} alt={event.title} className="w-full h-auto object-cover" />
              </div>
            )}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                {event.category && <span className="text-[#ff7900]">{event.category}</span>}
                {event.is_team_event && (
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Users className="w-3.5 h-3.5 text-[#ff7900]" />
                    Team (up to {event.max_team_size ?? 4})
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                {event.title}
              </h1>

              <p className="text-sm text-zinc-400 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>

              <dl className="pt-3 border-t border-white/10 space-y-2 text-xs text-zinc-300">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#ff7900] shrink-0" />
                  <span>{event.date}</span>
                </div>
                {event.time && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#ff7900] shrink-0" />
                    <span>{event.time}</span>
                  </div>
                )}
                {event.venue && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#ff7900] shrink-0" />
                    <span>{event.venue}</span>
                  </div>
                )}
              </dl>
            </div>
          </aside>

          <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0b0d14]/90 p-5 sm:p-7">
            {!event.registration_live ? (
              <div className="py-6 space-y-2">
                <h2 className="text-lg font-bold text-white">Registrations Closed</h2>
                <p className="text-sm text-zinc-400">
                  Registrations for this event are currently closed.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {event.is_team_event && (
                  <div className="space-y-3 pb-4 border-b border-white/10">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTeamMode("create")}
                        className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-mono cursor-pointer transition-colors ${
                          teamMode === "create"
                            ? "border-[#ff7900] bg-[#ff7900]/15 text-white"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:text-white"
                        }`}
                      >
                        Create New Team
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeamMode("join")}
                        className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-mono cursor-pointer transition-colors ${
                          teamMode === "join"
                            ? "border-[#ff7900] bg-[#ff7900]/15 text-white"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:text-white"
                        }`}
                      >
                        Join via Invite Code
                      </button>
                    </div>

                    {teamMode === "create" ? (
                      <div className="space-y-1.5">
                        <label className="text-xs font-mono text-zinc-400">Team Name</label>
                        <input
                          required
                          type="text"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="e.g. ZeroDay Crew"
                          className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <label className="text-xs font-mono text-zinc-400">Team Invite Code</label>
                        <div className="flex gap-2">
                          <input
                            required
                            type="text"
                            autoCapitalize="characters"
                            value={inviteCodeInput}
                            onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                            placeholder="e.g. A1B2C3D4"
                            className="min-h-[44px] flex-1 rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white uppercase focus:border-[#ff7900] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => lookupTeam(event.id, inviteCodeInput)}
                            className="min-h-[44px] rounded-lg border border-white/15 px-4 py-2 text-xs font-mono text-zinc-200 hover:border-[#ff7900] cursor-pointer"
                          >
                            Verify
                          </button>
                        </div>

                        {lookingUpTeam && (
                          <p className="text-xs font-mono text-zinc-400">Checking team code...</p>
                        )}
                        {teamLookupError && (
                          <p className="text-xs text-rose-300">{teamLookupError}</p>
                        )}
                        {teamSummary && (
                          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs space-y-0.5">
                            <div className="text-white font-semibold">
                              Team: {teamSummary.team_name}
                            </div>
                            <div className="text-zinc-300">
                              Leader: {teamSummary.leader_name} &middot; Members: {teamSummary.member_count}/{teamSummary.max_size}
                            </div>
                            {teamIsFull ? (
                              <div className="text-rose-300 font-semibold">This team is already full.</div>
                            ) : (
                              <div className="text-emerald-300">No payment needed for teammates.</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="rounded-lg border border-white/10 bg-black/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-zinc-400">
                        Already have a Cyberspace ID?
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowIdLookup((prev) => !prev)}
                        className="text-xs font-mono text-[#ff7900] hover:underline cursor-pointer"
                      >
                        {showIdLookup ? "Hide Lookup" : "Check & Autofill"}
                      </button>
                    </div>

                    {showIdLookup && (
                      <div className="space-y-2.5 pt-2 border-t border-white/10">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            autoCapitalize="characters"
                            value={lookupRegNo}
                            onChange={(e) => setLookupRegNo(e.target.value)}
                            placeholder="MUJ Reg No."
                            className="min-h-[44px] rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-base sm:text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                          />
                          <input
                            type="tel"
                            inputMode="tel"
                            value={lookupPhone}
                            onChange={(e) => setLookupPhone(e.target.value)}
                            placeholder="Registered Phone"
                            className="min-h-[44px] rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-base sm:text-xs font-mono text-white focus:border-[#ff7900] focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={handleLookupCyberspaceId}
                            disabled={lookingUpId}
                            className="min-h-[40px] rounded-lg border border-[#ff7900]/40 bg-[#ff7900]/15 px-3.5 py-2 text-xs font-mono text-[#ff7900] hover:bg-[#ff7900]/25 cursor-pointer disabled:opacity-50"
                          >
                            {lookingUpId ? "Checking..." : "Find My Cyberspace ID"}
                          </button>
                          {lookupResult && (
                            <span className="text-xs font-mono text-emerald-400">
                              ID: {lookupResult.cyberspace_id} (Details autofilled)
                            </span>
                          )}
                        </div>
                        {lookupError && (
                          <p className="text-xs text-zinc-400">{lookupError}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Full Name</label>
                    <input
                      required
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-400">MUJ Registration Number</label>
                      <input
                        required
                        type="text"
                        autoCapitalize="characters"
                        value={registrationNo}
                        onChange={(e) => setRegistrationNo(e.target.value)}
                        placeholder="e.g. 2502050327"
                        className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-400">Year (Auto-Calculated)</label>
                      <div className="min-h-[44px] w-full rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm font-mono flex items-center justify-between">
                        {computedYear ? (
                          <>
                            <span className="text-white font-semibold">{computedYear.label}</span>
                            <span className="text-xs text-zinc-400">Batch {computedYear.batchYear}</span>
                          </>
                        ) : (
                          <span className="text-zinc-500 text-xs">
                            Derived from first 2 digits
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-zinc-400">Course Offered at MUJ</label>
                    <select
                      required
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
                    >
                      <option value="" className="bg-[#0d0f17] text-zinc-400">
                        Select your course
                      </option>
                      {MUJ_COURSE_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label} className="bg-[#0d0f17] text-zinc-300">
                          {group.courses.map((courseName) => (
                            <option key={courseName} value={courseName} className="bg-[#0d0f17] text-white">
                              {courseName}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-400">Email (Optional)</label>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name.regno@muj.manipal.edu"
                        className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-400">Phone / WhatsApp</label>
                      <input
                        required
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit WhatsApp number"
                        className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {requiresPayment && (
                  <div className="pt-4 border-t border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-white">
                          Payment ({event.ticket_price ?? 0} INR)
                        </h2>
                        <p className="text-xs text-zinc-400">
                          {event.is_team_event
                            ? "Team leader pays once for the whole team, then shares the invite link."
                            : "Complete payment on Razorpay and upload your receipt screenshot."}
                        </p>
                      </div>

                      {event.razorpay_link && (
                        <a
                          href={event.razorpay_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7900] px-4 py-2 text-xs font-semibold text-black hover:bg-[#ff8f2b] transition-colors"
                        >
                          <span>Pay via Razorpay</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="block rounded-lg border border-dashed border-white/20 bg-black/40 p-4 text-center cursor-pointer hover:border-[#ff7900]/60 transition-colors">
                        <div className="flex flex-col items-center gap-1.5">
                          {uploadingProof || scanningOcr ? (
                            <ScanLine className="w-5 h-5 text-[#ff7900] animate-pulse" />
                          ) : (
                            <UploadCloud className="w-5 h-5 text-zinc-400" />
                          )}
                          <span className="text-xs font-medium text-white">
                            {paymentProofUrl ? "Replace Payment Screenshot" : "Upload Payment Screenshot (Auto-scans UTR)"}
                          </span>
                          <span className="text-[11px] text-zinc-500">PNG, JPG, or WEBP up to 5 MB</span>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePaymentImageChange}
                          className="hidden"
                        />
                      </label>

                      {ocrStatusText && (
                        <p className="text-xs font-mono text-[#ff7900]">{ocrStatusText}</p>
                      )}

                      {paymentPreview && (
                        <div className="rounded-lg border border-white/10 bg-black p-2">
                          <img
                            src={paymentPreview}
                            alt="Payment screenshot preview"
                            className="max-h-48 mx-auto object-contain rounded"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono text-zinc-400">
                        UTR / Transaction ID
                      </label>
                      <input
                        required
                        type="text"
                        autoCapitalize="characters"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="Auto-filled by OCR or enter 12-digit UTR / pay_..."
                        className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {submitError && (
                  <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || uploadingProof || scanningOcr || teamIsFull}
                  className="min-h-[48px] w-full rounded-lg bg-[#ff7900] px-5 py-3 text-sm font-bold text-black hover:bg-[#ff8f2b] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? "Submitting Registration..."
                    : isTeamJoin
                      ? "Join Team"
                      : event.is_team_event
                        ? "Register Team & Get Invite Link"
                        : "Complete Registration"}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function EventFormsPage()
{
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-zinc-400 font-mono text-sm">
          Loading registration form...
        </div>
      }
    >
      <EventFormsContent />
    </Suspense>
  );
}
