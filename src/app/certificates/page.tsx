"use client";

import { createClient } from "@/lib/supabase/client";
import {
  getCurrentUser,
  listUserCertificatesByEmail,
  type UserCertificateRow
} from "@/lib/crud";
import { useState, useEffect } from "react";
import { Download, Award } from "lucide-react";
import DrawLineText from "@/components/ui/draw-line-text";
import MemberPortalShell from "@/components/member/MemberPortalShell";
import {
  EmptyStateTransition,
  SkeletonTransition,
} from "@/components/ui/microinteractions";

export default function UserCertificatesPage() {
  const [certificates, setCertificates] = useState<UserCertificateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    fetchUserCertificates();
  }, []);

  const fetchUserCertificates = async () => {
    setLoading(true);
    
    const user = await getCurrentUser(supabase);
    setSignedIn(Boolean(user));
    
    if (!user?.email) {
      setLoading(false);
      return;
    }

    const { data, error } = await listUserCertificatesByEmail(supabase, user.email);

    if (error) {
      console.error("Error fetching certificates:", error);
    } else {
      setCertificates(data);
    }
    setLoading(false);
  };

  return (
    <MemberPortalShell activeTab="certificates" isSignedIn={signedIn}>
      <div className="w-full">
        <div className="mb-8 sm:mb-10 text-center flex flex-col items-center">
          <Award className="w-12 h-12 text-[#ff7900] mx-auto mb-3" />
          <DrawLineText text="My Certificates" color="#ff7900" className="mx-auto max-w-xl" />
          <p className="text-zinc-400 mt-2">View and download your earned Cyber Space Club certificates.</p>
        </div>

        <SkeletonTransition
          loading={loading}
          skeleton={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#161922] p-6 rounded-2xl border border-zinc-800 h-48 flex flex-col justify-between animate-pulse"
                >
                  <div className="space-y-2.5">
                    <div className="h-3 w-28 rounded bg-[#ff7900]/20" />
                    <div className="h-6 w-3/4 rounded bg-white/10" />
                  </div>
                  <div className="h-10 w-full rounded-lg bg-white/10" />
                </div>
              ))}
            </div>
          }
        >
          {certificates.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {certificates.map((cert) => (
                <div key={cert.event_id} className="bg-[#161922] p-6 rounded-2xl border border-zinc-800 flex flex-col justify-between h-48 group relative overflow-hidden">
                  <div className="z-10">
                    <p className="text-[#ff7900] text-xs font-bold uppercase tracking-wider mb-2">Verified Attendance</p>
                    <h2 className="text-xl font-bold">{cert.events.name}</h2>
                  </div>
                  
                  {/* 
                    Replace the href below with your actual certificate generation route 
                    (e.g., passing the event_id and user email to a PDF generator API)
                  */}
                  <a 
                    href={`/api/certificates/generate?event_id=${cert.event_id}`} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="z-10 flex items-center justify-center gap-2 w-full bg-white text-black py-2 rounded-lg font-bold hover:bg-zinc-200 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </a>

                  {/* Decorative background icon */}
                  <Award className="absolute -bottom-6 -right-6 w-32 h-32 text-white opacity-[0.02] group-hover:scale-110 transition-transform duration-500" />
                </div>
              ))}
            </div>
          ) : (
            <EmptyStateTransition
              icon={<Award className="w-6 h-6 text-[#ff7900]" />}
              title="No Certificates Yet"
              description="You don't have any available certificates yet. If you recently attended an event, the admin may not have published them yet."
            />
          )}
        </SkeletonTransition>
      </div>
    </MemberPortalShell>
  );
}
