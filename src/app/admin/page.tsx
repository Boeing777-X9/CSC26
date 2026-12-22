"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { verifyAdminSession, type AdminPageKey } from "@/lib/crud";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, ShieldAlert, LayoutDashboard, LogOut, Award, Users, BarChart3, FileClock, QrCode, ShieldCheck, UserCog, BadgeCheck, History } from "lucide-react";
import { ScrollingLoader } from "@/components/ui/ScrollingLoader";

export default function AdminDashboard() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [allowedPages, setAllowedPages] = useState<AdminPageKey[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const verifyAccess = async () => {
      setCheckingAuth(true);
      const { email, isAdmin, isSuperAdmin: superAdmin, allowedPages: pages } = await verifyAdminSession(supabase);
      setUserEmail(email);
      setIsAuthorized(isAdmin);
      setIsSuperAdmin(superAdmin);
      setAllowedPages(pages);
      setCheckingAuth(false);
    };

    verifyAccess();
  }, [supabase]);

  const canAccess = (pageKey: AdminPageKey) => isSuperAdmin || allowedPages.includes(pageKey);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/"); // Redirects to the homepage after logout
    router.refresh();
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <ScrollingLoader />
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-center p-4">
        <h2 className="text-xl font-bold text-white mb-2">Not Logged In</h2>
        <p className="text-zinc-400 mb-6">You need to sign in to view the admin dashboard.</p>
        <Link href="/login" className="bg-[#ff7900] text-black px-6 py-2.5 rounded-xl font-bold hover:bg-white transition-colors">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 p-6 sm:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Dashboard Header with Logout Button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800">
              <LayoutDashboard className="w-8 h-8 text-[#ff7900]" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
              <p className="text-sm text-zinc-400 mt-1">Logged in as <span className="text-white font-mono">{userEmail}</span></p>
            </div>
          </div>
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 hover:bg-rose-500/10 hover:border-rose-500/50 text-zinc-300 hover:text-rose-500 px-4 py-2.5 rounded-xl text-sm font-bold transition-all"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* Access Check & Navigation Grid */}
        {!isAuthorized ? (
          <div className="bg-rose-950/20 border border-rose-500/30 p-8 rounded-2xl flex flex-col items-center justify-center text-center">
            <ShieldAlert className="w-12 h-12 text-rose-500 mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">No Admin Access</h2>
            <p className="text-zinc-400 max-w-md">
              Your account does not have admin permissions for this website. Please contact the system administrator if you believe this is an error.
            </p>
          </div>
        ) : !isSuperAdmin && allowedPages.length === 0 ? (
          <div className="bg-zinc-900/60 border border-zinc-800 p-8 rounded-2xl text-center">
            <h2 className="text-lg font-bold text-white mb-2">No Pages Assigned</h2>
            <p className="text-zinc-400 text-sm">
              Your admin account has no individual page permissions assigned yet. Contact Mohammed or Rudra for access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {canAccess("events") && (
            <Link 
              href="/admin/events" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <Calendar className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Manage Events</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Add new events, edit details, update Cloudinary posters, and toggle registration status.
              </p>
            </Link>
            )}

            {canAccess("certificates") && (
            <Link 
              href="/admin/certificates" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <Award className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Certificates</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Toggle certificate visibility for users and distribute verification for past events.
              </p>
            </Link>
            )}

            {canAccess("registrations") && (
            <Link 
              href="/admin/registeration" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <Users className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Registrations</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Review event signups, team rosters, payment screenshots, and OCR UTR codes.
              </p>
            </Link>
            )}

            {canAccess("registrations") && (
            <Link 
              href="/admin/registeration?tab=directory" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <BadgeCheck className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Participant Directory</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Browse all Google-verified event participants, their CSC IDs, and events joined.
              </p>
            </Link>
            )}

            {canAccess("checkin") && (
            <Link 
              href="/admin/checkin" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <QrCode className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">QR Check-In &amp; Rooms</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Scan participant/team QR passes via camera to mark attendance and allot rooms.
              </p>
            </Link>
            )}

            {canAccess("socials") && (
            <Link 
              href="/admin/socials" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <BarChart3 className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Social Analytics</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Track who opens member LinkedIn, GitHub, and Instagram profiles and how many times.
              </p>
            </Link>
            )}

            {canAccess("audit") && (
            <Link 
              href="/admin/audit" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <FileClock className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Audit Log</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Admin and club management changes, actor email, field-level diffs, and exact timestamps.
              </p>
            </Link>
            )}

            {canAccess("participant_logs") && (
            <Link 
              href="/admin/participant-logs" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <History className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Participant Profile Logs</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Separate log of participant profile edits, CSC ID updates, and registration changes.
              </p>
            </Link>
            )}

            {isSuperAdmin && (
            <Link 
              href="/admin/team" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <UserCog className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Team Management</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Add new team members or mark members as resigned with resignation month updates.
              </p>
            </Link>
            )}

            {isSuperAdmin && (
            <Link 
              href="/admin/access" 
              className="group block bg-[#161922] border border-zinc-800 rounded-2xl p-6 hover:border-[#ff7900] hover:shadow-[0_0_25px_rgba(255,121,0,0.15)] transition-all duration-300 hover:-translate-y-1"
            >
              <ShieldCheck className="w-8 h-8 text-[#ff7900] mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-white mb-1.5">Admin Access</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Grant or revoke individual admin page visibility for team members.
              </p>
            </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}