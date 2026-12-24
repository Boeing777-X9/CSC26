"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { getMyRegisteredEvents, listVisibleEvents } from "@/lib/crud";
import { getStoredParticipantToken, saveStoredParticipantIdentity } from "@/lib/participantProfile";
import { lookupCertificate, VerifiedCertificate } from "@/lib/data/certificates";
import { syncVisitorProfile } from "@/lib/trackSocialClick";
import DrawLineText from "@/components/ui/draw-line-text";
import CurvedTextLoop from "@/components/ui/curved-text-loop";
import SpotlightCard from "@/components/ui/spotlight-card";
import {
  EmptyStateTransition,
  EventCardSkeletonGrid,
  ParticleBurst,
  SkeletonTransition,
} from "@/components/ui/microinteractions";
import { 
  Calendar, Award, Download, Search, CheckCircle2, X, 
  MapPin, Clock, AlertCircle, ExternalLink, ArrowRight,
  Info, ChevronDown, ChevronUp, Trophy, Users, Gift, Mic, Tag, Shield
} from "lucide-react";

export interface EventItem {
  id: string;
  title: string;
  year?: string;
  category?: string;
  date: string;
  time?: string;
  venue?: string;
  teamSize?: string;
  description: string;
  status: "Upcoming" | "Ongoing" | "Completed";
  certificateAvailable?: boolean;
  poster: string;
  tags?: string[];
  prizePool?: string;
  rules?: string;
  rounds?: string;
  schedule?: string;
  winners?: { position: number; name: string; prize?: string }[];
  judges?: string[];
  speaker?: string;
  extraDetails?: string;
}

const hasText = (v?: string | null): v is string =>
  Boolean(v && v.trim() !== "" && v.trim() !== "-");

const getEventYear = (event: Pick<EventItem, "year" | "date">): string =>
  event.year || event.date?.match(/\b(20\d{2})\b/)?.[0] || "";

const matchesEventSearch = (event: EventItem, query: string): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return Boolean(
    (event.title && event.title.toLowerCase().includes(q)) ||
      (event.description && event.description.toLowerCase().includes(q)) ||
      (event.category && event.category.toLowerCase().includes(q)) ||
      (event.venue && event.venue.toLowerCase().includes(q)) ||
      (event.tags && event.tags.some((t) => t.toLowerCase().includes(q)))
  );
};

const getStatusBadgeClass = (status: EventItem["status"]): string => {
  if (status === "Ongoing") {
    return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
  }
  if (status === "Upcoming") {
    return "bg-[#ff7900]/20 text-[#ff7900] border-[#ff7900]/40";
  }
  return "bg-black/75 text-slate-300 border-zinc-700";
};

function EventPoster({
  src,
  alt,
  className,
  fallbackClassName = "",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackClassName?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} — Poster Coming Soon`}
        className={`w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-950 via-[#120d08] to-black p-6 text-center select-none ${fallbackClassName}`}
      >
        <div className="w-14 h-14 rounded-2xl bg-[#ff7900]/10 border border-[#ff7900]/25 flex items-center justify-center shadow-[0_0_24px_rgba(255,121,0,0.12)]">
          <Shield className="w-7 h-7 text-[#ff7900]/80" />
        </div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#ff7900]/85 font-semibold">
          Poster Coming Soon
        </span>
      </div>
    );
  }

  return (
    <img
      src={getOptimizedImage(src)}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

const parseEventDate = (dateStr: string): number => {
  if (!dateStr) return 0;
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  
  const yearMatch = dateStr.match(/\b(20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1]) : new Date().getFullYear();

  const monthMatch = dateStr.match(/[a-zA-Z]+/);
  let monthIndex = 0;
  if (monthMatch) {
    const m = monthMatch[0].toLowerCase().substring(0, 3);
    monthIndex = months.indexOf(m);
    if (monthIndex === -1) monthIndex = 0; 
  }

  const dayMatch = dateStr.match(/\b(\d{1,2})\b/);
  const day = dayMatch ? parseInt(dayMatch[1]) : 1;

  return new Date(year, monthIndex, day).getTime();
};

const getOptimizedImage = (url: string) => {
  if (!url || !url.includes('cloudinary.com')) return url;
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
};

export default function EventsPage() {
  const router = useRouter();
  const [selectedYear, setSelectedYear] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventForCertificate, setSelectedEventForCertificate] = useState<EventItem | null>(null);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [registeredEventIds, setRegisteredEventIds] = useState<Set<string>>(new Set());
  const [openingEventId, setOpeningEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchRegNo, setSearchRegNo] = useState("");
  const [verifiedCert, setVerifiedCert] = useState<VerifiedCertificate | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [certDownloaded, setCertDownloaded] = useState(false);
  const [showCertInput, setShowCertInput] = useState(false);

  useEffect(() => {
    if (!selectedEventForCertificate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedEventForCertificate(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedEventForCertificate]);

  useEffect(() => {
    router.prefetch("/events/forms");

    const fetchEvents = async () => {
      setLoading(true);
      try {
        const supabase = createClient();
        const storedToken = getStoredParticipantToken();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const [data, myEventsRes] = await Promise.all([
          listVisibleEvents(supabase),
          session?.user || storedToken
            ? getMyRegisteredEvents(supabase, storedToken)
            : Promise.resolve({ data: [], error: null })
        ]);

        if (!myEventsRes.error && myEventsRes.data.length > 0) {
          setRegisteredEventIds(new Set(myEventsRes.data.map((r) => r.event_id)));
          const firstRow = myEventsRes.data[0];
          saveStoredParticipantIdentity(firstRow.profile_token, firstRow.cyberspace_id);
        }

        if (data.length > 0) {
          const mappedEvents: EventItem[] = data.map((item: any) => {
            const eventTime = parseEventDate(item.date);
            const isFuture = eventTime > Date.now();
            
            let status: "Upcoming" | "Ongoing" | "Completed" = "Completed";
            if (item.status === "Completed") {
              status = "Completed";
            } else if (item.status === "Ongoing" || item.registration_live) {
              status = "Ongoing";
            } else if (item.status === "Upcoming" || isFuture) {
              status = "Upcoming";
            } else {
              status = "Completed";
            }

            return {
              id: item.id,
              year: item.date?.match(/\b(20\d{2})\b/)?.[0] || new Date(eventTime).getFullYear().toString(),
              title: item.title,
              category: item.type === 'competition' ? 'Competition' : (item.category || "General"),
              date: item.date,
              time: item.time || "TBA",
              venue: item.venue || "MUJ Campus",
              teamSize: item.team_size || item.teamSize || (item.is_team_event ? `Team (up to ${item.max_team_size ?? 4})` : undefined),
              prizePool: item.prize_pool || item.prizePool || undefined,
              description: item.description,
              status: status,
              certificateAvailable: item.certificate_available ?? true,
              poster: item.image || item.image_url || null,
              tags: item.type ? [item.type] : [],
              rules: item.rules || undefined,
              rounds: item.rounds || undefined,
              schedule: item.schedule || undefined,
              winners: item.show_winners ? item.winners : [],
              extraDetails: undefined
            };
          });

          mappedEvents.sort((a, b) => parseEventDate(b.date) - parseEventDate(a.date));

          // Deduplicate events with the same title (preferring non-"normal" / richer entries)
          const dedupedMap = new Map<string, EventItem>();
          for (const ev of mappedEvents) {
            const key = (ev.title || "").trim().toLowerCase();
            if (!key) continue;
            const existing = dedupedMap.get(key);
            if (!existing) {
              dedupedMap.set(key, ev);
            } else {
              const existingIsNormal = existing.tags?.includes("normal");
              const currentIsNormal = ev.tags?.includes("normal");
              if (existingIsNormal && !currentIsNormal) {
                dedupedMap.set(key, ev);
              }
            }
          }

          setEvents(Array.from(dedupedMap.values()));
        }
      } catch (err) {
        console.error("Error fetching Supabase events:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const pastEvents = useMemo(
    () => events.filter((e) => e.status !== "Upcoming" && e.status !== "Ongoing"),
    [events]
  );

  const filteredEvents = useMemo(() => {
    return pastEvents.filter((event) => {
      const eventYearMatch = getEventYear(event);
      const matchesYear = selectedYear === "All" || eventYearMatch === selectedYear;
      return matchesYear && matchesEventSearch(event, searchQuery);
    });
  }, [pastEvents, selectedYear, searchQuery]);

  const upcomingEvents = useMemo(() => {
    return events.filter((e) => {
      const isUpcomingOrOngoing = e.status === "Upcoming" || e.status === "Ongoing";
      return isUpcomingOrOngoing && matchesEventSearch(e, searchQuery);
    });
  }, [events, searchQuery]);

  const upcomingMarqueeText = useMemo(() => {
    const years = Array.from(new Set(upcomingEvents.map(getEventYear).filter(Boolean)));
    return years.length === 1
      ? `UPCOMING EVENTS ${years[0]} • CYBER SPACE CLUB MUJ • `
      : "UPCOMING EVENTS • CYBER SPACE CLUB MUJ • ";
  }, [upcomingEvents]);

  const availableYears = useMemo(() => {
    const ySet = new Set<string>();
    pastEvents.forEach((e) => {
      const y = getEventYear(e);
      if (y) ySet.add(y);
    });
    const sorted = Array.from(ySet).sort((a, b) => Number(b) - Number(a));
    return [...sorted, "All"];
  }, [pastEvents]);

  useEffect(() => {
    if (selectedYear !== "All" && !availableYears.includes(selectedYear)) {
      setSelectedYear("All");
    }
  }, [availableYears, selectedYear]);

  const handleOpenEventModal = (event: EventItem) => {
    const isUpcomingOrOngoing = event.status === "Upcoming" || event.status === "Ongoing";
    if (isUpcomingOrOngoing && registeredEventIds.has(event.id)) {
      router.push(`/member/events?alreadyRegistered=${event.id}`);
      return;
    }
    setSelectedEventForCertificate(event);
    setCertDownloaded(false);
    setHasSearched(false);
    setVerifiedCert(null);
    setShowCertInput(false);
  };

  const handleSearchRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventForCertificate) return;
    setHasSearched(true);
    setCertDownloaded(false);
    const result = lookupCertificate(selectedEventForCertificate.id, searchRegNo);
    if (result)
    {
      syncVisitorProfile(
      {
        name: result.participantName,
        registrationNo: result.registrationNo,
        sourceHint: "certificate"
      });
    }
    setVerifiedCert(result);
  };

  const handleDownloadCertificateAction = () => {
    if (!verifiedCert || !selectedEventForCertificate) return;
    setCertDownloaded(true);

    const svgElement = document.getElementById("certificate-svg-canvas");
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const SVGURL = window.URL.createObjectURL(svgBlob);

    const downloadLink = document.createElement("a");
    downloadLink.href = SVGURL;
    downloadLink.download = `${verifiedCert.participantName.replace(/\s+/g, "_")}_CSC_MUJ_Certificate_${selectedEventForCertificate.year || "2025"}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(SVGURL);
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-100 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-4">
        
        <div className="text-center max-w-4xl mx-auto flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-center min-h-[90px] sm:min-h-[120px]">
            <DrawLineText 
              text="Events & Certificates"
              color="#ff7900"
              className="mx-auto"
            />
          </div>
        </div>

        <div className="flex items-center justify-center my-4">
          <div className="relative w-full max-w-xl bg-gradient-to-r from-white/[0.08] via-white/[0.04] to-white/[0.08] p-2 rounded-full border border-white/15 hover:border-white/25 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.6),inset_0_1px_1px_0_rgba(255,255,255,0.25)] transition-all duration-500">
            <Search className="w-4 h-4 absolute left-5 top-1/2 -translate-y-1/2 text-[#ff7900] drop-shadow-[0_0_8px_rgba(255,121,0,0.7)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search events by title, tag, venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-[40px] w-full pl-10 pr-10 py-2 bg-black/50 border border-white/15 focus:border-[#ff7900] rounded-full text-base sm:text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff7900]/40 backdrop-blur-xl shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)] transition-all font-sans"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <SkeletonTransition
          loading={loading}
          skeleton={<EventCardSkeletonGrid count={6} />}
        >
          <div className="space-y-10">
            {upcomingEvents.length > 0 && (
              <div className="space-y-4 pt-1 pb-2">
                <div className="w-full flex flex-col items-center justify-center overflow-hidden">
                  <CurvedTextLoop 
                    marqueeText={upcomingMarqueeText}
                    speed={1.4}
                    direction="left"
                    interactive={true}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingEvents.map((event) => (
                    <SpotlightCard
                      key={event.id}
                      onClick={() => handleOpenEventModal(event)}
                      spotlightColor="rgba(255, 121, 0, 0.25)"
                      className="group relative cursor-pointer hover:border-[#ff7900]/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#ff7900]/10"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-black">
                        <EventPoster
                          src={event.poster}
                          alt={event.title}
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                        />

                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                          <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-black/80 backdrop-blur-md text-[#ff7900] border border-[#ff7900]/40 uppercase">
                            {event.category}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border uppercase ${getStatusBadgeClass(event.status)}`}>
                            {event.status}
                          </span>
                        </div>

                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />

                        <div className="absolute bottom-0 left-0 right-0 p-5 space-y-3 z-10">
                          <h3 className="text-2xl font-black text-white tracking-tight drop-shadow-md group-hover:text-[#ff7900] transition-colors">
                            {event.title}
                          </h3>

                          <div className="pt-2 flex items-center justify-between text-xs font-mono text-slate-300 border-t border-zinc-800/80">
                            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#ff7900]" /> {event.date}</span>
                            <span className="text-[#ff7900] font-bold group-hover:underline flex items-center gap-1">Register Now <ArrowRight className="w-3.5 h-3.5" /></span>
                          </div>
                        </div>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              </div>
            )}

            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Past Events &amp; Certificates
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Browse completed events and verify or download participation certificates.
                  </p>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto sm:overflow-visible w-full sm:w-auto py-1 sm:py-0 no-scrollbar">
                  {availableYears.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setSelectedYear(year)}
                      className={`px-5 py-2 rounded-full text-xs font-bold font-mono transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        selectedYear === year
                          ? "bg-gradient-to-r from-[#ff7900] via-[#ff8c1a] to-[#ffa022] text-black shadow-[0_0_20px_rgba(255,121,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.6)]"
                          : "bg-white/[0.05] hover:bg-white/[0.14] text-slate-300 hover:text-white border border-white/10 hover:border-white/30 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)]"
                      }`}
                    >
                      {year === "All" ? "All Events" : year}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.length > 0 ? (
                  filteredEvents.map((event) => (
                    <SpotlightCard
                      key={event.id}
                      onClick={() => handleOpenEventModal(event)}
                      spotlightColor="rgba(255, 121, 0, 0.25)"
                      className="group relative cursor-pointer hover:border-[#ff7900]/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-[#ff7900]/10"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-black">
                        <EventPoster
                          src={event.poster}
                          alt={event.title}
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                        />

                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                          <span className="px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-black/75 backdrop-blur-md text-[#ff7900] border border-[#ff7900]/40 uppercase">
                            {event.category}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border uppercase ${getStatusBadgeClass(event.status)}`}>
                            {event.status}
                          </span>
                        </div>

                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />

                        <div className="absolute bottom-0 left-0 right-0 p-5 space-y-2 z-10">
                          <h3 className="text-2xl font-black text-white tracking-tight drop-shadow-md group-hover:text-[#ff7900] transition-colors">
                            {event.title}
                          </h3>

                          {event.tags && event.tags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {event.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2.5 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-zinc-800 text-zinc-300 text-xs font-sans font-medium"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="pt-2 flex items-center justify-between text-xs font-mono text-slate-300 border-t border-zinc-800/80">
                            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#ff7900]" /> {event.date}</span>
                            <span className="text-[#ff7900] font-bold group-hover:underline flex items-center gap-1">Details <ArrowRight className="w-3.5 h-3.5" /></span>
                          </div>
                        </div>
                      </div>
                    </SpotlightCard>
                  ))
                ) : (
                  <EmptyStateTransition
                    className="col-span-full"
                    icon={<Calendar className="w-6 h-6 text-[#ff7900]" />}
                    title="No Events Found"
                    description={
                      searchQuery.trim()
                        ? `No past events matched "${searchQuery.trim()}"${selectedYear === "All" ? "" : ` in ${selectedYear}`}.`
                        : `No past events found for ${selectedYear}.`
                    }
                    onReset={() => {
                      setSearchQuery("");
                      setSelectedYear("All");
                    }}
                  />
                )}
              </div>
            </section>
          </div>
        </SkeletonTransition>
      </div>

      {selectedEventForCertificate && (() => {
        const ev = selectedEventForCertificate;
        const isUpcomingOrOngoing = ev.status === "Upcoming" || ev.status === "Ongoing";
        const showCategory = hasText(ev.category) && ev.category.trim().toLowerCase() !== "general";
        const metaFields = [
          { label: "Date", value: ev.date },
          { label: "Venue", value: ev.venue },
          { label: "Team Size", value: ev.teamSize },
          { label: "Prize Pool", value: ev.prizePool },
        ].filter((item) => hasText(item.value));

        const hasInlineDetails = Boolean(
          hasText(ev.rules) ||
          hasText(ev.rounds) ||
          hasText(ev.schedule) ||
          (ev.winners && ev.winners.length > 0) ||
          (ev.judges && ev.judges.length > 0) ||
          hasText(ev.speaker) ||
          hasText(ev.extraDetails)
        );

        return (
          <div
            onClick={() => setSelectedEventForCertificate(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl max-h-[90vh] md:h-[600px] bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl overflow-y-auto md:overflow-hidden flex flex-col md:flex-row"
            >
              <button
                type="button"
                onClick={() => setSelectedEventForCertificate(null)}
                className="sticky md:absolute top-3 right-3 sm:top-4 sm:right-4 self-end md:self-auto mr-3 mt-3 -mb-14 md:m-0 z-30 flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-black/75 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none text-zinc-200 md:text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              {/* LEFT: Edge-to-edge poster sized to fit without cropping or bars */}
              <div className="relative w-full md:h-full md:w-auto md:max-w-[50%] shrink-0 bg-black flex items-center justify-center">
                <EventPoster
                  src={ev.poster}
                  alt={ev.title}
                  className="w-full h-auto md:w-auto md:h-full object-contain block"
                  fallbackClassName="min-h-[240px] md:w-[360px]"
                />
              </div>

              {/* RIGHT: Editorial content */}
              <div className="flex-1 min-w-0 p-5 sm:p-8 flex flex-col md:min-h-0 md:overflow-y-auto md:h-full font-sans">
                {/* 1. Status line */}
                <div className="flex items-center gap-2 pr-10 text-xs text-zinc-400">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isUpcomingOrOngoing ? "bg-[#ff7900]" : "bg-zinc-500"
                    }`}
                  />
                  <span>{ev.status}</span>
                  {showCategory && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{ev.category}</span>
                    </>
                  )}
                </div>

                {/* 2. Title */}
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2 pr-6">
                  {ev.title}
                </h2>

                {/* 3. Description (hidden if empty or "-") */}
                {hasText(ev.description) && (
                  <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
                    {ev.description}
                  </p>
                )}

                {/* 4. 2x2 Meta Grid with thin top/bottom dividers */}
                {metaFields.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 sm:gap-y-4 border-y border-white/[0.08] py-4 my-5">
                    {metaFields.map((field) => (
                      <div key={field.label} className="min-w-0">
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          {field.label}
                        </div>
                        <div className="font-sans text-sm font-medium text-white mt-0.5 break-words">
                          {field.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 6. Direct Details (plain text with small subheadings) */}
                {hasInlineDetails && (
                  <div className="space-y-3 text-sm text-zinc-300 mb-5">
                    {hasText(ev.rules) && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Rules
                        </div>
                        <p className="text-zinc-300 text-sm leading-relaxed">{ev.rules}</p>
                      </div>
                    )}

                    {hasText(ev.rounds) && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Rounds
                        </div>
                        <p className="text-zinc-300 text-sm leading-relaxed">{ev.rounds}</p>
                      </div>
                    )}

                    {hasText(ev.schedule) && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Schedule
                        </div>
                        <p className="text-zinc-300 text-sm leading-relaxed">{ev.schedule}</p>
                      </div>
                    )}

                    {ev.winners && ev.winners.length > 0 && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                          Winners
                        </div>
                        <div className="space-y-1 text-sm">
                          {ev.winners.map((w, idx) => {
                            const pos = String(w.position ?? "").trim();
                            const formattedPos = /^\d+$/.test(pos) ? `${pos}.` : pos;
                            return (
                              <div key={idx} className="text-zinc-300">
                                <span className="text-white font-medium">
                                  {formattedPos ? `${formattedPos} ` : ""}
                                  {w.name}
                                </span>
                                {w.prize && <span className="text-[#ff7900]"> · {w.prize}</span>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {ev.judges && ev.judges.length > 0 && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Judges
                        </div>
                        <p className="text-zinc-300 text-sm">{ev.judges.join(" · ")}</p>
                      </div>
                    )}

                    {hasText(ev.speaker) && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Speaker
                        </div>
                        <p className="text-zinc-300 text-sm">{ev.speaker}</p>
                      </div>
                    )}

                    {hasText(ev.extraDetails) && (
                      <div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 mb-0.5">
                          Details
                        </div>
                        <p className="text-zinc-400 text-sm leading-relaxed">{ev.extraDetails}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* 7. Bottom CTA */}
                <div className="mt-auto pt-4">
                  {isUpcomingOrOngoing ? (
                    <button
                      type="button"
                      disabled={openingEventId === ev.id}
                      onClick={() => {
                        setOpeningEventId(ev.id);
                        router.push(
                          registeredEventIds.has(ev.id)
                            ? `/member/events?alreadyRegistered=${ev.id}`
                            : `/events/forms?eventId=${ev.id}`
                        );
                      }}
                      className="min-h-[44px] w-full py-3 px-5 rounded-xl bg-[#ff7900] hover:bg-[#ff8c24] text-black font-sans font-semibold text-sm transition-colors cursor-pointer disabled:opacity-70"
                    >
                      {openingEventId === ev.id ? "Opening..." : "Register"}
                    </button>
                  ) : ev.status === "Completed" && ev.certificateAvailable ? (
                    !showCertInput ? (
                      <button
                        type="button"
                        onClick={() => setShowCertInput(true)}
                        className="w-full py-3 px-5 rounded-xl bg-[#ff7900] hover:bg-[#ff8c24] text-black font-sans font-semibold text-sm transition-colors cursor-pointer"
                      >
                        Download Certificate
                      </button>
                    ) : (
                      <div className="space-y-3 border-t border-white/[0.08] pt-4 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                            Registration No
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowCertInput(false)}
                            className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        <form onSubmit={handleSearchRegistration} className="flex gap-2">
                          <input
                            type="text"
                            placeholder="e.g. 249301045"
                            value={searchRegNo}
                            onChange={(e) => setSearchRegNo(e.target.value)}
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-sm text-white font-sans focus:border-[#ff7900] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2.5 rounded-xl text-sm font-sans font-semibold bg-[#ff7900] text-black hover:bg-[#ff8c24] transition-colors cursor-pointer shrink-0"
                          >
                            Verify
                          </button>
                        </form>

                        {hasSearched && (
                          <div className="pt-1">
                            {verifiedCert ? (
                              <div className="space-y-2.5 relative">
                                <div className="flex items-center justify-between text-xs text-zinc-300 relative">
                                  <ParticleBurst trigger={Boolean(verifiedCert)} className="absolute left-12 top-2" />
                                  <span className="font-mono uppercase tracking-wider text-[#ff7900]">
                                    Verified · {verifiedCert.participantName}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleDownloadCertificateAction}
                                  className="w-full py-3 px-5 rounded-xl text-sm font-sans font-semibold bg-[#ff7900] text-black hover:bg-[#ff8c24] transition-colors cursor-pointer flex items-center justify-center gap-2"
                                >
                                  <Download className="w-4 h-4" />
                                  <span>Download Certificate</span>
                                </button>
                                {certDownloaded && (
                                  <p className="text-xs text-[#ff7900]">
                                    Certificate downloaded.
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-zinc-400">
                                No record found for <span className="text-white font-medium">{searchRegNo}</span>.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  ) : null}
                </div>
              </div>
            </div>

            {verifiedCert && (
              <div style={{ display: "none" }}>
                <svg
                  id="certificate-svg-canvas"
                  width="800"
                  height="560"
                  viewBox="0 0 800 560"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect x="20" y="20" width="760" height="520" rx="12" fill="#0D0E15" stroke="#282D3D" strokeWidth="2" />
                  <rect x="30" y="30" width="740" height="500" rx="8" fill="none" stroke="#FF7900" strokeWidth="1.5" strokeDasharray="6 6" />

                  <g transform="translate(60, 55)">
                    <path d="M 30 10 H 15 C 12 10 11 17 11 25 V 40 C 11 49 19 55 30 59 V 53 C 22 50 16 44 16 38 V 20 H 30 V 10 Z" fill="#CBD5E1" />
                    <path d="M 35 10 H 50 C 50 10 46 19 35 21 V 30 C 46 30 51 35 46 42 C 41 47 35 49 35 49 V 43 C 39 40 41 37 40 34 C 39 32 35 32 35 32 V 10 Z" fill="#FF7900" />
                    <ellipse cx="32" cy="34" rx="14" ry="8" fill="#090A0F" stroke="#334155" strokeWidth="1" />
                    <ellipse cx="32" cy="34" rx="12" ry="6" fill="#F8FAFC" />
                    <circle cx="32" cy="34" r="4" fill="#0F172A" />
                    <circle cx="31" cy="33" r="1.2" fill="#FF7900" />

                    <text x="65" y="32" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="sans-serif">CYBER SPACE CLUB</text>
                    <text x="65" y="48" fill="#FF7900" fontSize="13" fontWeight="bold" fontFamily="sans-serif" letterSpacing="3">MANIPAL UNIVERSITY JAIPUR</text>
                  </g>

                  <text x="400" y="175" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="800" fontFamily="sans-serif" letterSpacing="2">
                    CERTIFICATE OF PARTICIPATION
                  </text>
                  <text x="400" y="200" textAnchor="middle" fill="#FF7900" fontSize="12" fontWeight="bold" fontFamily="monospace" letterSpacing="4">
                    PROUDLY PRESENTED TO
                  </text>

                  <text x="400" y="255" textAnchor="middle" fill="#FFFFFF" fontSize="32" fontWeight="bold" fontFamily="sans-serif">
                    {verifiedCert.participantName}
                  </text>
                  <line x1="220" y1="270" x2="580" y2="270" stroke="#FF7900" strokeWidth="2" />
                  <text x="400" y="290" textAnchor="middle" fill="#94A3B8" fontSize="12" fontFamily="monospace">
                    REGISTRATION NO: {verifiedCert.registrationNo}
                  </text>

                  <text x="400" y="335" textAnchor="middle" fill="#CBD5E1" fontSize="14" fontFamily="sans-serif">
                    For active participation and demonstrated skill in the official event:
                  </text>
                  <text x="400" y="365" textAnchor="middle" fill="#FF7900" fontSize="20" fontWeight="bold" fontFamily="sans-serif">
                    {selectedEventForCertificate.title} ({selectedEventForCertificate.year || "2025"})
                  </text>

                  <g transform="translate(70, 430)">
                    <line x1="0" y1="40" x2="160" y2="40" stroke="#475569" strokeWidth="1" />
                    <text x="80" y="58" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif">Event Chair / Lead</text>
                    <text x="80" y="32" textAnchor="middle" fill="#FF7900" fontSize="13" fontWeight="bold" fontFamily="sans-serif">Rudra Sharma</text>
                  </g>

                  <g transform="translate(365, 420)">
                    <rect x="0" y="0" width="70" height="70" fill="#1E293B" rx="6" />
                    <path d="M 10 10 H 30 V 30 H 10 Z M 40 10 H 60 V 30 H 40 Z M 10 40 H 30 V 60 H 10 Z M 45 45 H 55 V 55 H 45 Z" fill="#FF7900" />
                    <text x="35" y="82" textAnchor="middle" fill="#64748B" fontSize="9" fontFamily="monospace">VERIFIED ID: {verifiedCert.certificateId}</text>
                  </g>

                  <g transform="translate(570, 430)">
                    <line x1="0" y1="40" x2="160" y2="40" stroke="#475569" strokeWidth="1" />
                    <text x="80" y="58" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="sans-serif">Faculty Coordinator</text>
                    <text x="80" y="32" textAnchor="middle" fill="#CBD5E1" fontSize="13" fontWeight="bold" fontFamily="sans-serif">CSC MUJ Faculty</text>
                  </g>
                </svg>
              </div>
            )}

          </div>
        );
      })()}
    </div>
  );
}