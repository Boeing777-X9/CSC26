"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RetroTvErrorCard } from "@/components/ui/RetroTvErrorCard";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[calc(100vh-80px)] w-full flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <RetroTvErrorCard statusCode="500" screenText=" ERROR" />
      <div className="mt-4 flex flex-col items-center gap-3 text-center">
        <p className="text-sm font-mono text-zinc-300">
          Something went wrong while rendering this page.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-[#ff7900] text-black text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl border border-white/15 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
