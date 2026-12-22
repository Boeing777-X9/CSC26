"use client";

import { createClient } from "@/lib/supabase/client";
import {
  listEventsForCertificates,
  toggleEventCertificates,
  verifyAdminSession,
  type AdminCertificateEventRow
} from "@/lib/crud";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Eye, EyeOff, ShieldAlert } from "lucide-react";

export default function AdminCertificatesPage() {
  const [events, setEvents] = useState<AdminCertificateEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const supabase = useMemo(() => createClient(), []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    const { data, error } = await listEventsForCertificates(supabase);

    if (error) console.error("Error fetching events:", error);
    else setEvents(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const verify = async () => {
      setCheckingAuth(true);
      const { email, isAdmin } = await verifyAdminSession(supabase, "certificates");
      setAdminEmail(email);
      if (isAdmin) {
        setIsAuthorized(true);
        await fetchEvents();
      } else {
        setIsAuthorized(false);
      }
      setCheckingAuth(false);
    };
    verify();
  }, [supabase, fetchEvents]);

  if (checkingAuth) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-xs font-mono text-zinc-500">
        Loading...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-4">
        <ShieldAlert className="w-10 h-10 text-rose-500 mb-3" />
        <h1 className="text-lg font-semibold text-white mb-1">Access Denied</h1>
        <p className="text-zinc-400 text-center max-w-md text-xs font-mono">
          {adminEmail ?? "unknown"} is not authorized for Certificates.
        </p>
      </div>
    );
  }

  const toggleCertificateStatus = async (eventId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    
    setEvents(events.map(e => e.id === eventId ? { ...e, certificates_live: newStatus } : e));

    const { error } = await toggleEventCertificates(supabase, eventId, newStatus);

    if (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status.");
      fetchEvents(); 
    }
  };

  return (
    <div className="p-5 sm:p-8 text-white">
      <div className="max-w-4xl mx-auto bg-[#12141b] p-6 rounded-xl border border-zinc-800">
        <h1 className="text-xl font-bold mb-1">Certificates</h1>
        <p className="text-xs text-zinc-400 mb-6">Control certificate visibility on participant profiles.</p>

        {loading ? (
          <div className="py-10 text-center text-xs font-mono text-zinc-500">
            Loading events...
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div key={event.id} className="flex items-center justify-between p-4 bg-[#0a0a0a] rounded-lg border border-zinc-800/80">
                <span className="font-medium text-sm text-white">{event.title}</span>
                <button
                  type="button"
                  onClick={() => toggleCertificateStatus(event.id, event.certificates_live)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                    event.certificates_live
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20"
                      : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                  }`}
                >
                  {event.certificates_live ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {event.certificates_live ? "Live" : "Hidden"}
                </button>
              </div>
            ))}
            {events.length === 0 && <p className="text-zinc-500 text-center text-sm py-8">No events found.</p>}
          </div>
        )}
      </div>
    </div>
  );
}