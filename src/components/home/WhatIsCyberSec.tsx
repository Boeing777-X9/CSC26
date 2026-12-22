"use client";

import React, { useEffect, useState } from "react";
import { Shield, Lock, Server, Database, ExternalLink, type LucideIcon } from "lucide-react";
import MatrixCode from "@/components/ui/MatrixCode";
import FadeUpOnScroll from "@/components/ui/FadeUpOnScroll";
import { CscLogo } from "@/components/ui/CscLogo";

interface SecurityTopic {
  id: string;
  title: string;
  icon: LucideIcon;
  definition: string;
  wikiUrl: string;
}

const SECURITY_TOPICS: SecurityTopic[] = [
  {
    id: "network-protection",
    title: "Network Protection",
    icon: Shield,
    definition:
      "Network protection encompasses policies, hardware, and software controls—such as firewalls, intrusion detection systems, and encrypted tunnels—designed to monitor, prevent, and respond to unauthorized access, misuse, or disruption of computer networks.",
    wikiUrl: "https://en.wikipedia.org/wiki/Network_security",
  },
  {
    id: "data-security",
    title: "Data Security",
    icon: Lock,
    definition:
      "Data security protects digital information from unauthorized access, corruption, or theft throughout its entire lifecycle using encryption, access controls, key management, and integrity verification.",
    wikiUrl: "https://en.wikipedia.org/wiki/Data_security",
  },
  {
    id: "system-defense",
    title: "System Defense",
    icon: Server,
    definition:
      "System defense hardens operating systems, servers, and endpoints against malware, privilege escalation, and software exploits through patching, sandboxing, endpoint detection, and least-privilege architecture.",
    wikiUrl: "https://en.wikipedia.org/wiki/Computer_security",
  },
  {
    id: "privacy-guard",
    title: "Privacy Guard",
    icon: Database,
    definition:
      "Privacy protection ensures personal and sensitive data is collected, stored, and shared securely and transparently—safeguarding digital identity and preventing unauthorized tracking or profiling.",
    wikiUrl: "https://en.wikipedia.org/wiki/Information_privacy",
  },
];

export default function WhatIsCyberSec() {
  const [selectedTopic, setSelectedTopic] = useState<SecurityTopic | null>(null);

  useEffect(() => {
    if (!selectedTopic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTopic(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTopic]);

  return (
    <section className="relative w-full max-w-full overflow-x-clip bg-transparent py-16 sm:py-24 text-white">
      <FadeUpOnScroll className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 items-center">
          {/* Left Column: Text & Badges */}
          <div className="space-y-6 sm:space-y-8 lg:col-span-7 min-w-0">
            {/* Main Title */}
            <div>
              <h2 className="font-sans text-[clamp(1.75rem,4.5vw,3rem)] font-extrabold tracking-tight text-white break-words">
                What is <span className="text-[#FF8C32]">Cyber Security?</span>
              </h2>
            </div>

            {/* Description 1 */}
            <p className="font-sans text-[clamp(0.875rem,1.4vw,1rem)] leading-relaxed text-zinc-300 break-words">
              Technologies, processes, and practices designed to protect networks, devices, programs, and data from attack, damage, or unauthorized access. The cyberattacks are usually aimed at accessing, changing, or destroying sensitive information; extorting money from users; or interrupting normal business processes.
            </p>

            {/* 4 Security Badges Grid */}
            <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2">
              {SECURITY_TOPICS.map((topic) => {
                const Icon = topic.icon;
                const isSelected = selectedTopic?.id === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    className={`flex items-center gap-3 min-h-[44px] w-full text-left rounded-xl border bg-black/30 p-4 backdrop-blur-md transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7900] min-w-0 ${
                      isSelected
                        ? "border-[#ff7900] shadow-[0_0_20px_rgba(255,121,0,0.25)]"
                        : "border-white/10 hover:border-[#FF8C32]/60 hover:bg-black/50"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-[#FF8C32] shrink-0" />
                    <span className="font-sans text-sm font-semibold text-zinc-200 break-words">
                      {topic.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subtitle & Description 2 */}
            <div className="pt-2 sm:pt-4 space-y-3 min-w-0">
              <h3 className="font-sans text-[clamp(1.125rem,2.5vw,1.35rem)] font-bold text-[#FF8C32] break-words">
                Why is Cyber Security Important?
              </h3>
              <p className="font-sans text-[clamp(0.875rem,1.4vw,1rem)] leading-relaxed text-zinc-300 break-words">
                Cybersecurity is important because it protects all categories of data from theft and damage. This includes sensitive data, personally identifiable information (PII), protected health information (PHI), personal information, intellectual property, data, and governmental and industry information systems.
              </p>
            </div>
          </div>

          {/* Right Column: Binary Rain (0 1) Stream inside Orange Glow Frame */}
          <div className="flex justify-center lg:col-span-5 min-w-0">
            <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#FF8C32] p-1 shadow-[0_0_30px_rgba(255,140,50,0.3)]">
              <MatrixCode
                mode="binary"
                speed="slow"
                color="#ff7900"
                headColor="#ffa022"
                fontSize={15}
                colGap={10}
                rowGap={4}
                fadeOpacity={0.038}
                className="w-full h-64 sm:h-80 rounded-xl"
              />
              <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </FadeUpOnScroll>

      {/* Topic Definition Modal */}
      {selectedTopic && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setSelectedTopic(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="security-topic-title"
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#ff7900]/70 bg-[#090a0f] p-5 sm:p-7 text-white shadow-[0_0_40px_rgba(255,121,0,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Row: Topic Badge on Left, Club Logo + Close on Right */}
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ff7900]/40 bg-[#ff7900]/15 text-[#ff7900]">
                  <selectedTopic.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#ff7900]">
                    Cyber Security Pillar
                  </p>
                  <h4
                    id="security-topic-title"
                    className="font-sans text-xl sm:text-2xl font-bold text-white break-words"
                  >
                    {selectedTopic.title}
                  </h4>
                </div>
              </div>

              <div className="shrink-0">
                <CscLogo size={38} showText={false} />
              </div>
            </div>

            {/* Definition */}
            <p className="font-sans text-sm sm:text-base leading-relaxed text-white/90 mb-6 break-words">
              {selectedTopic.definition}
            </p>

            {/* Footer with Wikipedia Redirect */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#ff7900]/25">
              <a
                href={selectedTopic.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] rounded-full bg-[#ff7900] hover:bg-[#ff9533] px-5 py-2.5 font-sans text-xs sm:text-sm font-bold text-black transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Read on Wikipedia</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="inline-flex items-center justify-center min-h-[44px] rounded-full border border-white/15 px-4 py-2 text-xs font-mono text-white hover:border-[#ff7900] hover:text-[#ff7900] transition-colors duration-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
