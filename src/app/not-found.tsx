import Link from "next/link";
import { RetroTvErrorCard } from "@/components/ui/RetroTvErrorCard";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-80px)] w-full flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <RetroTvErrorCard statusCode="404" screenText=" NOT FOUND" />
      <div className="mt-4 flex flex-col items-center gap-3 text-center">
        <p className="text-sm font-mono text-zinc-400">
          Signal lost — the page you requested could not be found.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-[#ff7900] text-black text-sm font-semibold hover:bg-white transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
