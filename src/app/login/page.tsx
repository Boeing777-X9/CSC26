"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AlertCircle, Loader2 } from "lucide-react";
import { ScrollingLoader } from "@/components/ui/ScrollingLoader";

function getSafeNextPath(rawNext: string | null): string
{
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//") || rawNext.startsWith("/\\"))
  {
    return "/member";
  }
  return rawNext;
}

function GoogleIcon()
{
  return (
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
  );
}

function MemberLoginContent()
{
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const [checkingSession, setCheckingSession] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
  {
    const err = searchParams.get("error");
    if (!err)
    {
      return null;
    }
    if (err === "unauthorized-member")
    {
      return "Access is restricted to registered CSC members. Sign in with your club Gmail or MUJ Outlook account.";
    }
    if (err === "auth-failed")
    {
      return "Google authentication could not be completed. Please try again.";
    }
    return searchParams.get("error_description") ?? "Authentication failed. Please try again.";
  });

  const isUnauthorizedError = searchParams.get("error") === "unauthorized-member";
  const nextPath = getSafeNextPath(searchParams.get("next"));

  useEffect(() =>
  {
    let active = true;

    const loadSession = async () =>
    {
      if (isUnauthorizedError)
      {
        await supabase.auth.signOut();
        if (active)
        {
          setCheckingSession(false);
          router.refresh();
        }
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!active)
      {
        return;
      }
      if (user)
      {
        router.replace(nextPath);
        return;
      }
      setCheckingSession(false);
    };

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) =>
    {
      if (!active)
      {
        return;
      }
      if (isUnauthorizedError && event !== "SIGNED_IN")
      {
        return;
      }
      if (session?.user)
      {
        router.replace(nextPath);
        return;
      }
      setCheckingSession(false);
    });

    return () =>
    {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, router, nextPath, isUnauthorizedError]);

  const handleGoogleLogin = async () =>
  {
    setErrorMessage(null);
    setSigningIn(true);

    if (nextPath !== "/member")
    {
      document.cookie = `csc_auth_next=${encodeURIComponent(nextPath)}; path=/; max-age=300; SameSite=Lax`;
    }
    else
    {
      document.cookie = "csc_auth_next=; path=/; max-age=0; SameSite=Lax";
    }

    const callbackUrl = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOAuth(
    {
      provider: "google",
      options:
      {
        redirectTo: callbackUrl,
      },
    });

    if (error)
    {
      setErrorMessage(error.message || "Failed to initiate Google sign-in.");
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] w-full flex items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#0b0d14]/90 p-7 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {checkingSession ? "Checking session" : "Member Login"}
          </h1>
          {!checkingSession && (
            <p className="mt-1.5 text-sm text-zinc-400">
              Sign in with your Google account.
            </p>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {checkingSession ? (
          <div className="flex items-center gap-2.5 py-4 text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin text-[#ff7900]" />
            <span className="text-xs font-mono">
              Verifying session...
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-neutral-950 hover:bg-zinc-200 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Redirecting to Google...</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Continue with Google</span>
              </>
            )}
          </button>
        )}

        <div className="mt-6 pt-4 border-t border-white/10">
          <Link
            href="/"
            className="text-xs font-mono text-zinc-400 hover:text-white transition-colors"
          >
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function MemberLoginPage()
{
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-80px)] w-full flex items-center justify-center">
          <ScrollingLoader />
        </div>
      }
    >
      <MemberLoginContent />
    </Suspense>
  );
}
