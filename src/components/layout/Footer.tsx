"use client";

import React from "react";
import { CscLogo } from "@/components/ui/CscLogo";
import { InstagramIcon, LinkedinIcon } from "@/components/ui/SocialIcons";
import { Phone, Mail, MapPin, Handshake } from "lucide-react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative z-10 w-full max-w-full overflow-x-clip border-t border-zinc-800/80 bg-black/80 backdrop-blur-md text-[#DDDDDD] pt-14 sm:pt-16 pb-10">
      {/* Top Subtle Orange Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#FF8C32]/60 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-10 pb-12 border-b border-zinc-800/80">
          {/* Column 1: Brand */}
          <div className="space-y-4 min-w-0">
            <div className="flex items-center gap-3">
              <CscLogo size={56} showText={false} />
            </div>
            <h3 className="font-sans text-lg font-extrabold uppercase tracking-wide text-white break-words">
              CYBER SPACE CLUB
            </h3>
            <p className="font-sans text-xs text-[#DDDDDD] leading-relaxed max-w-xs break-words">
              Uplifting cybersecurity culture and fostering technical innovation at Manipal University Jaipur.
            </p>
          </div>

          {/* Column 2: Contact Us */}
          <div className="space-y-4 min-w-0">
            <h4 className="font-sans text-base font-bold text-[#FF8C32]">
              Contact Us
            </h4>
            <div className="space-y-3 font-sans text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#FF8C32] shrink-0" />
                  <a
                    href="tel:+919599415311"
                    className="inline-flex items-center min-h-[44px] font-bold text-white hover:text-[#FF8C32] transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  >
                    +91 95994 15311
                  </a>
                </div>
                <div className="pl-7">
                  <p className="text-zinc-300 font-medium">Abhinav Trikha</p>
                  <p className="text-zinc-400 text-[11px]">Chairperson</p>
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#FF8C32] shrink-0" />
                  <a
                    href="tel:+919235285754"
                    className="inline-flex items-center min-h-[44px] font-bold text-white hover:text-[#FF8C32] transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  >
                    +91 92352 85754
                  </a>
                </div>
                <div className="pl-7">
                  <p className="text-zinc-300 font-medium">Ambika Seth</p>
                  <p className="text-zinc-400 text-[11px]">Vice Chairperson</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#FF8C32] shrink-0" />
                <a
                  href="mailto:cyber.space@muj.manipal.edu"
                  className="inline-flex items-center min-h-[44px] text-zinc-300 hover:text-[#FF8C32] transition-colors duration-200 break-all rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                >
                  cyber.space@muj.manipal.edu
                </a>
              </div>
            </div>
          </div>

          {/* Column 3: Partnerships */}
          <div className="space-y-4 min-w-0">
            <h4 className="font-sans text-base font-bold text-[#FF8C32] flex items-center gap-2">
              <Handshake className="w-4 h-4 text-[#FF8C32] shrink-0" />
              <span>Partnerships</span>
            </h4>
            <div className="space-y-3 font-sans text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#FF8C32] shrink-0" />
                  <a
                    href="tel:+919810208341"
                    className="inline-flex items-center min-h-[44px] font-bold text-white hover:text-[#FF8C32] transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  >
                    +91 98102 08341
                  </a>
                </div>
                <div className="pl-7">
                  <p className="text-[#DDDDDD] font-medium">Amritansh Srivastava</p>
                  <p className="text-zinc-400 text-[11px]">General Secretary</p>
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#FF8C32] shrink-0" />
                  <a
                    href="tel:+919555672750"
                    className="inline-flex items-center min-h-[44px] font-bold text-white hover:text-[#FF8C32] transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  >
                    +91 95556 72750
                  </a>
                </div>
                <div className="pl-7">
                  <p className="text-[#DDDDDD] font-medium">Harshit Raj Singh</p>
                  <p className="text-zinc-400 text-[11px]">Executive Secretary</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 4: Location & Social */}
          <div className="space-y-5 min-w-0">
            <h4 className="font-sans text-base font-bold text-[#FF8C32]">
              Location
            </h4>
            <div className="flex items-start gap-3 font-sans text-xs text-[#DDDDDD]">
              <MapPin className="w-5 h-5 text-[#FF8C32] shrink-0 mt-0.5" />
              <p className="leading-relaxed break-words">
                Manipal University Jaipur, Dehmi Kalan, Near GVK Toll Plaza, Jaipur-Ajmer Expressway, Jaipur, Rajasthan 303007
              </p>
            </div>

            <div className="pt-2">
              <h5 className="font-sans text-xs font-bold text-white mb-3">
                Connect With Us
              </h5>
              <div className="flex items-center gap-3">
                <a
                  href="https://instagram.com/cscmuj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-[#FF8C32] hover:text-[#FF8C32] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  aria-label="Instagram"
                >
                  <InstagramIcon className="w-4 h-4" />
                </a>
                <a
                  href="https://linkedin.com/company/cscmuj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-[#FF8C32] hover:text-[#FF8C32] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
                  aria-label="LinkedIn"
                >
                  <LinkedinIcon className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Documentation link */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-xs text-zinc-400 text-center sm:text-left">
          <p>© {new Date().getFullYear()} CYBER SPACE CLUB, MUJ. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/docs"
              className="inline-flex items-center min-h-[44px] px-2 hover:text-white hover:underline transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8C32]"
            >
              Documentation
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
