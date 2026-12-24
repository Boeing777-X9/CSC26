import { DocsLayout } from "fumadocs-ui/layout";
import { RootProvider } from "fumadocs-ui/provider";
import type { ReactNode } from "react";
import { source } from "@/lib/source";
import { CscLogo } from "@/components/ui/CscLogo";
import { ScrollProgressBar } from "@/components/ui/microinteractions";

export default function Layout({ children }: { children: ReactNode })
{
  return (
    <RootProvider
      theme={{
        defaultTheme: "dark",
        enableSystem: false,
      }}
    >
      <div className="relative z-10 min-h-screen bg-[#090a0f]/95 text-white">
        <ScrollProgressBar />
        <DocsLayout
          tree={source.pageTree}
          githubUrl="https://github.com/Boeing777-X9/CSC26"
          nav={{
            title: (
              <span className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-white">
                <CscLogo size={22} showText={false} />
                <span>CSC MUJ Docs</span>
              </span>
            ),
            url: "/docs",
          }}
          links={[
            { text: "Home", url: "/" },
            { text: "Teams", url: "/teams" },
            { text: "Events", url: "/events" },
            { text: "Member Portal", url: "/member" },
          ]}
        >
          {children}
        </DocsLayout>
      </div>
    </RootProvider>
  );
}
