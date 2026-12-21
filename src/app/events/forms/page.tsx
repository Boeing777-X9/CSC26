"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  getEventById,
  getEventTeamSummary,
  getMyParticipantProfile,
  getMyRegisteredEvents,
  listOpenRegistrationEvents,
  lookupCyberspaceId,
  saveParticipantDirectoryProfile,
  submitEventRegistration,
  type EventRecord,
  type ParticipantDirectoryProfile,
  type SubmitRegistrationResponse,
  type TeamSummary
} from "@/lib/crud";
import { getStoredParticipantToken, saveStoredParticipantIdentity } from "@/lib/participantProfile";
const EventPassCard = dynamic(() => import("@/components/events/EventPassCard"), { ssr: false });
import {
  MUJ_COURSE_GROUPS,
  calculateYearFromRegNo,
  extractUtrFromOcrText
} from "@/data/mujCourses";
import {
  PHONE_COUNTRY_OPTIONS,
  buildExpectedMujOutlookId,
  splitStoredPhone,
  validateMujOutlookId,
  validatePhoneByCountry
} from "@/data/phoneCountries";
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

function GoogleVerificationPanel({
  teamCodeParam,
  googleAuthError,
  signingInGoogle,
  onGoogleSignIn
}: {
  teamCodeParam: string;
  googleAuthError: string | null;
  signingInGoogle: boolean;
  onGoogleSignIn: () => void;
})
{
  return (
    <div className="py-4 space-y-5">
      <div className="space-y-2">
        <div className="text-xs font-mono uppercase tracking-wider text-[#ff7900]">
          Step 1 &middot; Google Verification
        </div>
        <h2 className="text-xl font-bold text-white">Sign in with Google</h2>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Sign in with Google first to save your details in the Cyber Space Club participant directory and get your CSC ID.
        </p>
      </div>

      {teamCodeParam && (
        <div className="rounded-lg border border-[#ff7900]/30 bg-[#ff7900]/10 px-3.5 py-2.5 text-xs font-mono text-zinc-200">
          Joining team invite code <span className="text-[#ff7900] font-bold">{teamCodeParam}</span> after Google sign-in.
        </div>
      )}

      {googleAuthError && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{googleAuthError}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onGoogleSignIn}
        disabled={signingInGoogle}
        className="min-h-[48px] w-full flex items-center justify-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-neutral-950 hover:bg-zinc-200 transition-colors disabled:opacity-60 cursor-pointer"
      >
        {signingInGoogle ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Redirecting to Google...</span>
          </>
        ) : (
          <>
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </button>
    </div>
  );
}

function EventFormsContent()
{
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const eventIdParam = searchParams.get("eventId") ?? "";
  const teamCodeParam = (searchParams.get("team") ?? "").trim().toUpperCase();

  const [loadingEvent, setLoadingEvent] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [checkingDirectory, setCheckingDirectory] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [directoryProfile, setDirectoryProfile] = useState<ParticipantDirectoryProfile | null>(null);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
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
  const [outlookId, setOutlookId] = useState("");
  const [course, setCourse] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileJustSavedCscId, setProfileJustSavedCscId] = useState<string | null>(null);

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

  const computedYear = useMemo(() => calculateYearFromRegNo(registrationNo), [registrationNo]);
  const expectedOutlookId = useMemo(
    () => buildExpectedMujOutlookId(name, registrationNo),
    [name, registrationNo]
  );
  const outlookCheck = useMemo(
    () => validateMujOutlookId(name, registrationNo, outlookId),
    [name, registrationNo, outlookId]
  );
  const phoneCheck = useMemo(
    () => validatePhoneByCountry(phoneCountryCode, phone),
    [phoneCountryCode, phone]
  );

  useEffect(() =>
  {
    let active = true;

    const loadAuthUser = async () =>
    {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active)
      {
        return;
      }

      if (!session?.user)
      {
        setAuthUser(null);
        setCheckingAuth(false);
        return;
      }

      setAuthUser(session.user);
      setCheckingAuth(false);

      const { data: { user } } = await supabase.auth.getUser();
      if (active)
      {
        setAuthUser(user ?? null);
      }
    };

    loadAuthUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) =>
    {
      if (!active)
      {
        return;
      }
      setAuthUser(session?.user ?? null);
      setCheckingAuth(false);
    });

    return () =>
    {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() =>
  {
    if (!authUser)
    {
      setDirectoryProfile(null);
      setCheckingDirectory(false);
      return;
    }

    let active = true;

    const hydrateParticipantDirectory = async () =>
    {
      setCheckingDirectory(true);
      const verifiedEmail = authUser.email?.trim().toLowerCase() ?? "";
      if (verifiedEmail)
      {
        setEmail(verifiedEmail);
      }

      const { data: profile } = await getMyParticipantProfile(supabase);
      if (!active)
      {
        return;
      }

      if (profile)
      {
        setDirectoryProfile(profile);
        saveStoredParticipantIdentity(profile.profile_token, profile.cyberspace_id);
        setName(profile.name);
        setRegistrationNo(profile.registration_no);
        setOutlookId(profile.outlook_id ?? "");
        setCourse(profile.course);
        const parsedPhone = splitStoredPhone(profile.phone);
        setPhoneCountryCode(profile.phone_country_code || parsedPhone.countryCode);
        setPhone(parsedPhone.nationalNumber);
        if (profile.email)
        {
          setEmail(profile.email);
        }
      }
      else
      {
        setDirectoryProfile(null);
        setOutlookId("");
        setPhoneCountryCode("+91");
        const googleName =
          (authUser.user_metadata?.full_name as string | undefined) ||
          (authUser.user_metadata?.name as string | undefined) ||
          "";
        if (googleName)
        {
          setName((prev) => prev || googleName);
        }
      }
      setCheckingDirectory(false);
    };

    hydrateParticipantDirectory();

    return () =>
    {
      active = false;
    };
  }, [authUser, supabase]);

  useEffect(() =>
  {
    let active = true;

    const loadEvents = async () =>
    {
      setLoadingEvent(true);
      setLoadError(null);

      const storedToken = getStoredParticipantToken();
      const shouldCheckMyEvents = Boolean(authUser?.id || storedToken);

      const myEventsPromise = shouldCheckMyEvents
        ? getMyRegisteredEvents(supabase, storedToken)
        : Promise.resolve({ data: [], error: null });

      if (eventIdParam)
      {
        const [eventRes, myEventsRes] = await Promise.all(
        [
          getEventById(supabase, eventIdParam),
          myEventsPromise
        ]);

        if (!active)
        {
          return;
        }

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

        if (eventRes.error || !eventRes.data)
        {
          setLoadError("Event not found.");
          setEvent(null);
        }
        else
        {
          setEvent(eventRes.data);
          if (regIds.has(eventRes.data.id))
          {
            setAlreadyRegisteredRedirect(true);
            router.replace(`/member/events?alreadyRegistered=${eventRes.data.id}`);
          }
        }
        setLoadingEvent(false);
        return;
      }

      const [eventsRes, myEventsRes] = await Promise.all(
      [
        listOpenRegistrationEvents(supabase),
        myEventsPromise
      ]);

      if (!active)
      {
        return;
      }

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

      if (eventsRes.error)
      {
        setLoadError("Unable to load open registration forms.");
      }
      else
      {
        setOpenEvents(eventsRes.data);
        if (eventsRes.data.length === 1)
        {
          setEvent(eventsRes.data[0]);
          if (regIds.has(eventsRes.data[0].id))
          {
            setAlreadyRegisteredRedirect(true);
            router.replace(`/member/events?alreadyRegistered=${eventsRes.data[0].id}`);
          }
        }
      }
      setLoadingEvent(false);
    };

    loadEvents();

    return () =>
    {
      active = false;
    };
  }, [supabase, eventIdParam, authUser?.id, router]);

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

  const handleGoogleSignIn = async () =>
  {
    setGoogleAuthError(null);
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
      setGoogleAuthError(error.message || "Unable to start Google sign-in.");
      setSigningInGoogle(false);
    }
  };

  const handleSwitchGoogleAccount = async () =>
  {
    setSubmitError(null);
    setProfileError(null);
    setProfileJustSavedCscId(null);
    setGoogleAuthError(null);
    await supabase.auth.signOut();
    setAuthUser(null);
    setDirectoryProfile(null);
    setEditingProfile(false);
    setName("");
    setRegistrationNo("");
    setOutlookId("");
    setCourse("");
    setEmail("");
    setPhoneCountryCode("+91");
    setPhone("");
  };

  const handleSaveDirectoryProfile = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    if (!authUser?.email)
    {
      setProfileError("Sign in with Google first.");
      return;
    }

    setProfileError(null);

    if (!name.trim())
    {
      setProfileError("Enter your full name.");
      return;
    }

    if (!computedYear)
    {
      setProfileError("Enter a valid MUJ Registration Number starting with the 2-digit admission year (for example 25...).");
      return;
    }

    if (!outlookCheck.valid)
    {
      setProfileError(outlookCheck.error || "MUJ Outlook ID must match firstname.regno@muj.manipal.edu.");
      return;
    }

    if (!course)
    {
      setProfileError("Select your branch / course offered at MUJ.");
      return;
    }

    if (!phoneCheck.valid)
    {
      setProfileError(phoneCheck.error || "Enter a valid mobile number.");
      return;
    }

    setSavingProfile(true);
    const { data, error } = await saveParticipantDirectoryProfile(supabase,
    {
      name: name.trim(),
      registrationNo: registrationNo.trim(),
      outlookId: outlookCheck.normalized,
      course,
      year: computedYear.year,
      yearLabel: computedYear.label,
      phoneCountryCode,
      phoneNumber: phoneCheck.digits
    });
    setSavingProfile(false);

    if (error || !data)
    {
      setProfileError(error || "Could not save participant profile.");
      return;
    }

    setDirectoryProfile(data);
    saveStoredParticipantIdentity(data.profile_token, data.cyberspace_id);
    setProfileJustSavedCscId(data.cyberspace_id);
    setEditingProfile(false);
    setName(data.name);
    setRegistrationNo(data.registration_no);
    setOutlookId(data.outlook_id ?? outlookCheck.normalized);
    setCourse(data.course);
    const parsedPhone = splitStoredPhone(data.phone);
    setPhoneCountryCode(data.phone_country_code || parsedPhone.countryCode);
    setPhone(parsedPhone.nationalNumber);
  };

  const handleSubmit = async (e: React.FormEvent) =>
  {
    e.preventDefault();
    if (!event)
    {
      return;
    }
    if (!authUser?.email)
    {
      setSubmitError("Sign in with Google first before submitting your registration.");
      return;
    }
    setSubmitError(null);

    if (!computedYear)
    {
      setSubmitError("Enter a valid MUJ Registration Number starting with the 2-digit admission year (for example 25...).");
      return;
    }

    if (!outlookCheck.valid)
    {
      setSubmitError(outlookCheck.error || "MUJ Outlook ID must match firstname.regno@muj.manipal.edu.");
      return;
    }

    if (!course)
    {
      setSubmitError("Select your MUJ branch / course.");
      return;
    }

    if (!phoneCheck.valid)
    {
      setSubmitError(phoneCheck.error || "Enter a valid mobile number.");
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
      outlookId: outlookCheck.normalized,
      course,
      year: computedYear.year,
      yearLabel: computedYear.label,
      email: authUser.email.trim(),
      phoneCountryCode,
      phone: phoneCheck.digits,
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

  if (checkingAuth || (Boolean(authUser) && checkingDirectory))
  {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center text-zinc-400 font-mono text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#ff7900] mr-2.5" />
        Loading registration form...
      </div>
    );
  }

  if (!authUser && (eventIdParam || Boolean(event)))
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-3.5 py-6 sm:px-8 sm:py-10 flex items-center justify-center">
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0b0d14]/90 p-6 sm:p-7 space-y-4">
          <GoogleVerificationPanel
            teamCodeParam={teamCodeParam}
            googleAuthError={googleAuthError}
            signingInGoogle={signingInGoogle}
            onGoogleSignIn={handleGoogleSignIn}
          />
          <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
          </Link>
        </div>
      </div>
    );
  }

  if (alreadyRegisteredRedirect && event)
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

  if (authUser && (!directoryProfile || !directoryProfile.outlook_id || editingProfile))
  {
    return (
      <div className="min-h-[calc(100vh-80px)] px-3.5 py-6 sm:px-8 sm:py-10 flex items-center justify-center">
        <div className="w-full max-w-lg space-y-4">
          <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
          </Link>

          <section className="rounded-xl border border-white/10 bg-[#0b0d14]/90 p-5 sm:p-7">
            <form onSubmit={handleSaveDirectoryProfile} className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#ff7900]">
                    {editingProfile ? "Update Participant Directory Profile" : "Step 2 \u00B7 Initial Participant Details"}
                  </div>
                  <div className="text-xs font-mono text-zinc-300 truncate">
                    Google: {authUser.email}
                    {directoryProfile?.cyberspace_id ? ` \u00B7 CSC ID ${directoryProfile.cyberspace_id}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3 self-start sm:self-auto">
                  {editingProfile && directoryProfile?.outlook_id && (
                    <button
                      type="button"
                      onClick={() =>
                      {
                        setEditingProfile(false);
                        setProfileError(null);
                      }}
                      className="text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSwitchGoogleAccount}
                    className="text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Switch account
                  </button>
                </div>
              </div>

              <div className="space-y-4">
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
                      readOnly={Boolean(directoryProfile?.registration_no)}
                      type="text"
                      autoCapitalize="characters"
                      value={registrationNo}
                      onChange={(e) => setRegistrationNo(e.target.value)}
                      placeholder="e.g. 2502050327"
                      className={`min-h-[44px] w-full rounded-lg border border-white/15 px-3.5 py-2.5 text-base sm:text-sm font-mono focus:border-[#ff7900] focus:outline-none ${
                        directoryProfile?.registration_no
                          ? "bg-white/[0.04] text-zinc-300 cursor-not-allowed"
                          : "bg-black/60 text-white"
                      }`}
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
                  <label className="text-xs font-mono text-zinc-400">MUJ Outlook ID</label>
                  <input
                    required
                    type="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={outlookId}
                    onChange={(e) => setOutlookId(e.target.value)}
                    placeholder={expectedOutlookId || "firstname.regno@muj.manipal.edu"}
                    className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                  />
                  {expectedOutlookId ? (
                    <p className={`text-[11px] font-mono ${outlookCheck.valid ? "text-emerald-400" : outlookId.trim() ? "text-rose-300" : "text-zinc-400"}`}>
                      {outlookCheck.valid
                        ? `Verified format: ${outlookCheck.expected}`
                        : `Format: ${expectedOutlookId}`}
                    </p>
                  ) : (
                    <p className="text-[11px] font-mono text-zinc-500">
                      Always firstname.regno@muj.manipal.edu
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">Branch / Course Offered at MUJ</label>
                  <select
                    required
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm text-white focus:border-[#ff7900] focus:outline-none"
                  >
                    <option value="" className="bg-[#0d0f17] text-zinc-400">
                      Select your branch / course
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

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-zinc-400">
                    Phone / WhatsApp Number
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={phoneCountryCode}
                      onChange={(e) => setPhoneCountryCode(e.target.value)}
                      aria-label="Country code"
                      className="min-h-[44px] sm:w-40 rounded-lg border border-white/15 bg-black/60 px-3 py-2.5 text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                    >
                      {PHONE_COUNTRY_OPTIONS.map((opt) => (
                        <option key={opt.iso} value={opt.dialCode} className="bg-[#0d0f17] text-white">
                          {opt.dialCode === "OTHER" ? opt.name : `${opt.iso} (${opt.dialCode}) ${opt.name}`}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={phoneCountryCode === "+91" ? 10 : 15}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder={phoneCountryCode === "+91" ? "10-digit mobile number" : "Enter country digits"}
                      className="min-h-[44px] flex-1 rounded-lg border border-white/15 bg-black/60 px-3.5 py-2.5 text-base sm:text-sm font-mono text-white focus:border-[#ff7900] focus:outline-none"
                    />
                  </div>
                  <p className={`text-[11px] font-mono ${phoneCheck.valid ? "text-emerald-400" : phone ? "text-rose-300" : "text-zinc-400"}`}>
                    {phoneCountryCode === "+91"
                      ? `India (+91): must be 10 digits (${phoneCheck.digits.length}/10)`
                      : `International (${phoneCountryCode === "OTHER" ? "with country code" : phoneCountryCode}): 6-15 digits (${phoneCheck.digits.length} entered)`}
                  </p>
                </div>
              </div>

              {profileError && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{profileError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[48px] w-full rounded-lg bg-[#ff7900] px-5 py-3 text-sm font-bold text-black hover:bg-[#ff8f2b] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingProfile
                  ? "Saving to Directory..."
                  : directoryProfile?.cyberspace_id
                    ? "Save Profile & Continue"
                    : "Save Profile & Get CSC ID"}
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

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
                  <span>Your CSC ID</span>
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
                Saved in the Cyber Space Club participant directory and linked to {authUser?.email || registrationNo.toUpperCase()} for all events.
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
            ) : !authUser || !directoryProfile ? (
              <GoogleVerificationPanel
                teamCodeParam={teamCodeParam}
                googleAuthError={googleAuthError}
                signingInGoogle={signingInGoogle}
                onGoogleSignIn={handleGoogleSignIn}
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                      <span>Signed in with Google</span>
                      <span className="text-[#ff7900]">
                        &middot; CSC ID {directoryProfile.cyberspace_id}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-zinc-300 truncate">
                      {authUser.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() =>
                      {
                        setEditingProfile(true);
                        setProfileError(null);
                      }}
                      className="text-xs font-mono text-[#ff7900] hover:underline cursor-pointer"
                    >
                      Edit details
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchGoogleAccount}
                      className="text-xs font-mono text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Switch account
                    </button>
                  </div>
                </div>

                {profileJustSavedCscId && (
                  <div className="rounded-lg border border-[#ff7900]/40 bg-[#ff7900]/10 px-3.5 py-2.5 text-xs font-mono text-zinc-200">
                    Profile saved in directory. Your CSC ID is <span className="text-[#ff7900] font-bold">{profileJustSavedCscId}</span>.
                  </div>
                )}

                <div className="rounded-lg border border-white/10 bg-black/40 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <span className="font-mono text-zinc-500 block">Name</span>
                    <span className="text-white font-medium">{name}</span>
                  </div>
                  <div>
                    <span className="font-mono text-zinc-500 block">Registration No &middot; Year</span>
                    <span className="font-mono text-white">{registrationNo} &middot; {computedYear?.label}</span>
                  </div>
                  <div>
                    <span className="font-mono text-zinc-500 block">MUJ Outlook ID</span>
                    <span className="font-mono text-zinc-200 break-all">{outlookId}</span>
                  </div>
                  <div>
                    <span className="font-mono text-zinc-500 block">Phone</span>
                    <span className="font-mono text-zinc-200">{phoneCheck.formatted || phone}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-mono text-zinc-500 block">Branch / Course</span>
                    <span className="text-zinc-200">{course}</span>
                  </div>
                </div>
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
