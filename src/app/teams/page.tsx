"use client";

import React, { useState, useRef } from "react";
import PixelTransition from "@/components/ui/PixelTransition";
import "@/app/globals.css";
import { motion } from "framer-motion";
/* ──────────────────────────────────────────────────
   TYPES & INTERFACES
────────────────────────────────────────────────── */
export interface TeamMember {
  name: string;
  post: string;
  photo?: string;
  quote?: string;
  linkedin?: string;
  instagram?: string;
  github?: string;
}

interface FlipCardProps {
  name: string;
  role: string;
  photo?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
  quote?: string;
  disableFlip?: boolean;
}

/* ──────────────────────────────────────────────────
   ICONS
────────────────────────────────────────────────── */
const LinkedInIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const GitHubIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const InstagramIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.07M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

/* ──────────────────────────────────────────────────
   HELPER FUNCTIONS
────────────────────────────────────────────────── */
const sanitizeUrl = (type: "linkedin" | "instagram" | "github", value?: string): string => {
  if (!value) return "";
  if (value.startsWith("http")) return value;
  if (type === "instagram") return `https://instagram.com/${value.replace("@", "")}`;
  if (type === "linkedin" && value.includes("linkedin.com")) return `https://${value}`;
  return `https://${value}`;
};

/* ──────────────────────────────────────────────────

   REUSABLE SECTION HEADER WITH SLOW & SMOOTH IN-VIEW ANIMATION
────────────────────────────────────────────────── */
const SectionHeader = ({ title }: { title: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    viewport={{ once: false, amount: 0.3, margin: "0px 0px -80px 0px" }}
    transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
    className="relative mb-6 sm:mb-8 w-full flex flex-col items-center justify-center select-none"
  >
    <h2 className="font-cyber text-3xl sm:text-4xl md:text-5xl font-black uppercase text-center tracking-wider bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,140,50,0.4)] py-1">
      {title}
    </h2>
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: false, amount: 0.3, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 1.0, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="h-[2px] w-32 mx-auto mt-2 bg-gradient-to-r from-transparent via-orange-500 to-transparent rounded-full origin-center"
    />
  </motion.div>
);

/* ──────────────────────────────────────────────────
   3D SWIVEL + GSAP PIXEL TRANSITION CARD COMPONENT
────────────────────────────────────────────────── */
function FlipCard({ name, role, photo, linkedin, github, instagram, quote, disableFlip = false }: FlipCardProps) {
  const [rotateX, setRotateX] = useState<number>(0);
  const [rotateY, setRotateY] = useState<number>(0);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const safeLinkedin = sanitizeUrl("linkedin", linkedin);
  const safeInstagram = sanitizeUrl("instagram", instagram);
  const safeGithub = sanitizeUrl("github", github);
  
  const hasLinks = safeLinkedin || safeGithub || safeInstagram;
  const showPhoto = photo && !imgFailed;

  const cleanQuote = quote && quote.trim() !== "" && quote !== "-" ? quote.trim() : "";
  const canFlip = !disableFlip && Boolean(cleanQuote);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    // Suppress 3D tilt when hovering near or over social link buttons
    if (e.target && (e.target as HTMLElement).closest('[data-no-flip="true"]')) {
      setRotateX(0);
      setRotateY(0);
      return;
    }

    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // 3D Swivel Calculation
    setRotateX((mouseY - centerY) / -20);
    setRotateY((mouseX - centerX) / 20);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  const frontContent = (
    <div className="relative w-full h-full bg-neutral-950/70 flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 group-hover:border-orange-500/60 shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-300">
      {/* Specular Glass Sheen Highlight */}
      <div className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-white/15 via-white/5 to-transparent pointer-events-none z-10" />

      {/* Background Member Photo */}
      <div className="absolute inset-0 w-full h-full">
        {showPhoto ? (
          <img src={photo} alt={name} onError={() => setImgFailed(true)} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-white/10 via-neutral-900/80 to-[#0a0a0f]">
            <span className="text-4xl text-orange-500/60">👤</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

      {/* Member Details Overlay */}
      <div className="relative z-20 p-5 space-y-1 text-left">
        <div className="text-base font-bold text-white group-hover:text-orange-400 transition-colors drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">{name}</div>
        <div className="w-8 h-[2px] bg-gradient-to-r from-[#ff7900] to-amber-300 rounded-full" />
        <div className="text-[10px] uppercase tracking-widest text-slate-300 font-mono">{role}</div>
        
        {hasLinks && (
          <div data-no-flip="true" className="flex gap-1.5 pt-2 relative z-30 pointer-events-auto">
            {safeLinkedin && (
              <a data-no-flip="true" href={safeLinkedin} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10">
                <LinkedInIcon />
              </a>
            )}
            {safeGithub && (
              <a data-no-flip="true" href={safeGithub} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10">
                <GitHubIcon />
              </a>
            )}
            {safeInstagram && (
              <a data-no-flip="true" href={safeInstagram} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="p-1.5 rounded-md bg-white/15 hover:bg-[#ff7900] hover:text-black transition-colors text-white border border-white/10">
                <InstagramIcon />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (!canFlip) {
    return (
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="w-full h-full"
        style={{
          perspective: "1200px",
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: "preserve-3d",
          transition: "transform 0.1s ease-out",
        }}
      >
        <div className="w-full h-full rounded-2xl border border-white/20 hover:border-orange-500/60 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-all duration-300 bg-neutral-950/70">
          {frontContent}
        </div>
      </div>
    );
  }

  const backContent = (
    <div className="w-full h-full bg-gradient-to-br from-white/15 via-[#0d0e15]/90 to-black/95 backdrop-blur-2xl p-5 flex flex-col items-center justify-between text-center border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.3)] rounded-2xl select-none relative overflow-hidden">
      {/* Specular Glass Sheen Highlight */}
      <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-white/20 via-white/5 to-transparent pointer-events-none" />

      <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#ff7900] uppercase tracking-widest pt-1 relative z-10">
        <span>MEMBER WORDS</span>
      </div>

      <div className="space-y-1.5 px-1 my-auto flex flex-col items-center justify-center relative z-10">
        <span className="text-2xl text-[#ff7900] font-serif leading-none drop-shadow-[0_0_8px_rgba(255,121,0,0.4)]">“</span>
        <p className="text-xs italic text-slate-100 leading-relaxed font-serif px-1 max-h-[140px] overflow-y-auto">
          {cleanQuote}
        </p>
        <span className="text-2xl text-[#ff7900] font-serif leading-none drop-shadow-[0_0_8px_rgba(255,121,0,0.4)]">”</span>
      </div>

      <div className="pb-1 flex flex-col items-center gap-0.5 relative z-10">
        <div className="text-xs font-bold text-white font-mono tracking-wider">{name}</div>
        <div className="text-[9px] uppercase tracking-widest text-slate-300 font-mono">{role}</div>
      </div>
    </div>
  );

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="w-full h-full"
      style={{
        perspective: "1200px",
        transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
        transformStyle: "preserve-3d",
        transition: "transform 0.1s ease-out",
      }}
    >
      <PixelTransition
        firstContent={frontContent}
        secondContent={backContent}
        gridSize={8}
        pixelColor="#ff7900"
        animationStepDuration={0.4}
        aspectRatio="0"
        className="w-full h-full rounded-2xl border border-white/20 hover:border-orange-500/60 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] bg-neutral-950/70 transition-all duration-300"
      />
    </div>
  );
}

/* ──────────────────────────────────────────────────
   JSON DATA
────────────────────────────────────────────────── */
const teamData: Record<string, TeamMember[]> = {
  "Faculty Coordinators": [
    { name: "Dr. Umashankar Rawat", post: "Professor in Department of CSE", linkedin: "https://www.linkedin.com/in/umashankar-rawat-41730a48/", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703160/csc_team/dr__umashankar_rawat.jpg" },
    { name: "Dr. Aditya Sinha", post: "Assistant Professor in Department of CSE", linkedin: "https://www.linkedin.com/in/aditya-sinha-ph-d-13261416/", photo: "" },
    { name: "Dr. Kavita Jhajharia", post: "Assistant Professor in Department of IT", linkedin: "https://www.linkedin.com/in/dr-kavita-jhajharia-85b703124/", photo: "" },
    { name: "Dr. Bagesh Kumar", post: "Assistant Professor in Department of IT", linkedin: "https://www.linkedin.com/in/dr-kavita-jhajharia-85b703124/", photo: "" }
  ],
  "DSW": [
    { name: "Dr. Madhura Yadav", post: "Dean, Directorate of Student's Welfare", linkedin: "https://www.linkedin.com/in/dr-madhura-yadav-0b261118/", photo: "" },
    { name: "Dr. Pankaj Vyas", post: "Director, Directorate of Student's Welfare", linkedin: "https://www.linkedin.com/in/dr-pankaj-vyas-8092281a/", photo: "" },
    { name: "Dr. Sanchit Anand", post: "Assistant Director, Directorate of Student's Welfare", linkedin: "https://www.linkedin.com/in/dr-sanchit-anand-4a9112105/", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703162/csc_team/dr__sanchit_anand.jpg" }
  ],
  "Executive Board": [
    { name: "Abhinav Trikha", post: "Chairperson", linkedin: "https://www.linkedin.com/in/abhinav-trikha-738a4a195/", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792731754/WhatsApp_Image_2026-09-27_at_10.44.36_PM_-_Abhinav_Trikha.jpg" },
    { name: "Ambika Seth", post: "Vice-Chairperson", quote: "Leading with vision, building with purpose, and securing what matters.", linkedin: "https://www.linkedin.com/in/ambika-seth-084149333", instagram: "https://www.instagram.com/_.ambikaseth._", github: "https://github.com/ambikaseth01", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702134/csc_team/ambika_seth.jpg" },
    { name: "Amritansh Srivastava", post: "General Secretary", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703288/csc_team/amritansh_srivastava.jpg" },
    { name: "Stuti Agrawal", post: "Treasurer", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703290/csc_team/stuti_agrawal.jpg" },
    { name: "Harshit Raj Singh", post: "Executive Secretary", quote: "Vīra Bhogyā Vasundharā — dare, and the world is yours.", linkedin: "https://www.linkedin.com/in/harshit-raj-singh-613953335", instagram: "https://www.instagram.com/_.harshit._.17", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703298/csc_team/harshit_raj_singh.jpg" },
    { name: "Suyash Pandey", post: "Managing Director", quote: "Creating more than I consume, learning more than I know.", linkedin: "https://www.linkedin.com/in/suyash-pandey-a4b8b4326/", instagram: "https://www.instagram.com/__suyash_08/", github: "https://github.com/Suyash-0108", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto/v1792702267/csc_team/suyash_pandey.jpg" },
    { name: "Arindam Sharma", post: "Operational Director", quote: "You either Win or Learn! You never Fail! Enjoy your college life before you enter the real life", linkedin: "https://www.linkedin.com/in/arindam-sharma-5906", instagram: "https://www.instagram.com/arindamsharma05/", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto/v1792702235/csc_team/arindam_sharma.jpg" },
    { name: "Soumyadeepa Pal", post: "Art Director", quote: "Magic happens when you don't give up. Even though you want to.. The universe always falls in love with a stubborn heart...!", linkedin: "https://www.linkedin.com/in/soumyadeepa-pal", instagram: "https://www.instagram.com/_soumyadeepa_pal_", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703303/csc_team/soumyadeepa_pal.jpg" }
  ],
  "Advisory Board": [
    { name: "Rishabh Pandey", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703165/csc_team/rishabh_pandey.jpg" },
    { name: "Arnab Roy", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703179/csc_team/arnab_roy.png" },
    { name: "Kuber Chhabra", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703224/csc_team/kuber_chhabra.jpg" },
    { name: "Ganesh Kotwade", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703226/csc_team/ganesh_kotwade.jpg" },
    { name: "Pranav Upadhyay", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703228/csc_team/pranav_upadhyay.jpg" },
    { name: "Aditya Agrawal", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703233/csc_team/aditya_agrawal.png" },
    { name: "Anhadbani Anand", post: "Advisory", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703236/csc_team/anhadbani_anand.jpg" }
  ],
  "Community Managers": [
    { name: "Manish Kumar Pandey", post: "Community Manager", quote: "I don’t wait for a role to give me responsibility; I take responsibility and make the role matter.", linkedin: "https://www.linkedin.com/in/manish-kumar-pandey-a0ba98378", instagram: "https://www.instagram.com/itz.me_manish.7", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791111026/IMG_20250521_071051_-_Manish_Kumar.jpg" },
    { name: "Suhani Rusia", post: "Community Manager", quote: "Connect. Collaborate. Create.", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791111027/IMG-20250618-WA0009_-_Suhani_Rusia.jpg" }
  ],
  "Heads": [
    { name: "Manas Malhotra", post: "Head of Events", photo: "" },
    { name: "Anukriti Katoch", post: "Head of Programs", quote: "Anukriti Katoch — coming from mountain peace, chasing city chaos, and embracing it all.", linkedin: "https://www.linkedin.com/in/anukriti-katoch-946472269", instagram: "https://www.instagram.com/palakshi_71", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702197/csc_team/anukriti_katoch.jpg" },
    { name: "Parisikha Jain", post: "Head of Marketing", quote: "Creating, connecting, and turning ideas into something people remember.", linkedin: "https://www.linkedin.com/in/parisikha-jain-b46504413", instagram: "https://www.instagram.com/parisikha_20", photo: "" },
    { name: "Manshi Singh", post: "Technical Head", photo: "" },
    { name: "Sarthak Agrawal", post: "Head of Research & Development", quote: "Some days are heavy, and that's okay.", linkedin: "https://www.linkedin.com/in/sarthak-agrawal-83074437b", instagram: "https://www.instagram.com/sarthak_leo2", github: "https://github.com/sarthak6244", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702136/csc_team/sarthak_agrawal.jpg" },
    { name: "Suyash Sharma", post: "Head of Media", photo: "" },
    { name: "Ananye Verma", post: "Head of Operations & Logistics", quote: "Always ready for an event !!", linkedin: "https://www.linkedin.com/in/ananye-verma-0b634237b", instagram: "https://www.instagram.com/ananyeverma_142", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702278/csc_team/ananye_verma.jpg" }
  ],
  "Joint Heads": [
    { name: "Jyothi Anand", post: "Joint Head of Events", quote: "We are the masters of our fate and the captains of our souls", linkedin: "https://www.linkedin.com/in/jyothi-a-6884163b9", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791036411/Jyothi_Anand_-_Jyothi.jpg" },
    { name: "Yash Yadav", post: "Joint Head of Events", quote: "Stay curious. Keep building", linkedin: "https://www.linkedin.com/in/yash-yadav-28566b3a9", instagram: "https://www.instagram.com/yashyadav_6", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791110710/Yash.jpg" },
    { name: "Priyansh Agarwal", post: "Joint Head of Programs", quote: "Turning ideas into experiences, one program at a time. Building, leading, and creating with the CYBER SPACE CLUB.", linkedin: "https://www.linkedin.com/in/priyansh-agarwal-512999365", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791110709/IMG_2801_-_Priyansh_Agarwal.jpg" },
    { name: "Harshit Dubey", post: "Joint Head of Programs", quote: "Tech in my mind, creativity in my lens, and leadership in everything I do.", linkedin: "https://www.linkedin.com/in/harshit-dubey-03073339b", instagram: "https://www.instagram.com/hars4t", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791110707/dubey_harshit.jpg" },
    { name: "Snehal Singh", post: "Joint Head of Programs", quote: "Don't stress do your best forget the rest", instagram: "https://www.instagram.com/tanusingh_0205", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791110706/IMG-20260121-WA0050_-_Snehal_Singh.jpg" },
    { name: "Samyukta Basu", post: "Joint Head of Marketing", quote: "Building, exploring, and leaving a little room for the unexpected.", linkedin: "https://www.linkedin.com/in/samyukta-basu-79656329a", instagram: "https://www.instagram.com/_samyukta__", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791012770/samyukta.jpg" },
    { name: "Rudra Pratap Singh", post: "Joint Head of Technical", quote: "Expect disappointment so that you can never be disappointed", linkedin: "https://www.linkedin.com/in/rudra-pratap-singh-8523502b6", instagram: "https://www.instagram.com/rudrapratapsingh.725", github: "https://github.com/Rudra-25-12", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791026178/IMG_0413_-_Rudra_Pratap_Singh.jpg" },
    { name: "Ojash Bhatnagar", post: "Joint Head of Technical", quote: "Here for the plot", linkedin: "https://www.linkedin.com/in/ojash-bhatnagar-35b37a380", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791111189/IMG_20260905_010414_-_Ojash_Bhatnagar.jpg" },
    { name: "Pradyumn Kabra", post: "Joint Head of Technical", quote: "Turning ideas into code, and challenges into opportunities.", linkedin: "https://www.linkedin.com/in/pradyumn-kabra-b17386233/", instagram: "https://www.instagram.com/pradyumn.ka6ra", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791111062/pradyumn.jpg" },
    { name: "Shubhangi Kesharwani", post: "Joint Head of Research & Development", quote: "A lifelong apprentice to the art of figuring things out.", linkedin: "https://www.linkedin.com/in/shubhangi-kesharwani-363189383/", instagram: "https://www.instagram.com/shubhangik_21/", github: "https://github.com/ShubhangiK06", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791014825/Me_-_Shubhangi_Kesharwani.jpg" },
    { name: "Riya Kumari", post: "Joint Head of Research & Development", quote: "Books taught me that softness and strength can coexist. I’ve been a fan of both ever since.", linkedin: "https://www.linkedin.com/in/riya-kumari-5b302239a", github: "https://github.com/riyakumarif5-stack", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791014825/Riyakumari3_-_Riya_Kumari.jpg" },
    { name: "Sanaya Muchhal", post: "Joint Head of Corporate Affairs", quote: "A little curious about everything.", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702115/csc_team/sanaya_muchhal.jpg" },
    { name: "Nitigya Surana", post: "Joint Head of Graphic Design", quote: "Design is not just what it looks like and feels like. Design is how it works", linkedin: "https://www.linkedin.com/in/nitigya-surana-5b75a3379", instagram: "https://www.instagram.com/nitigya_0607", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702258/csc_team/nitigya_surana.jpg" },
    { name: "Aamya Sinha", post: "Graphic Design Team", quote: "Every human is the writer of their own story.", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702188/csc_team/aamya_sinha.jpg" },
    { name: "Aadarsh Kumar", post: "Graphic Design Team", quote: "Jack of all trait master of none but often times better than master of one", instagram: "https://www.instagram.com/aadarsh.kur", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702224/csc_team/aadarsh_kumar.jpg" },
    { name: "Nileshwari Patil", post: "Joint Head of Media", photo: "" },
    { name: "Pranjal Patel", post: "Joint Head of Media", quote: "The reward for good work is more work.", linkedin: "https://www.linkedin.com/in/pranjal-patel-53b272375", instagram: "https://www.instagram.com/pranjalpatel._", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702253/csc_team/pranjal_patel.jpg" },
    { name: "Adarsh Raj", post: "Media Team", quote: "A little curious, a little chaotic, and always evolving.", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702216/csc_team/adarsh_raj.jpg" }
  ],
  "Senior Co-ordinators": [
    { name: "Mayank Pramanick", post: "Senior Coordinator of Programs", photo: "" },
    { name: "Jiya Chhabra", post: "Senior Coordinator Marketing", quote: "Somewhere between figuring it all out and making it happen.", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702241/csc_team/jiya_chhabra.jpg" },
    { name: "Aditya Tripathi", post: "Senior Coordinator Technical", quote: "Turning curiosity into code and ideas into reality.", linkedin: "http://www.linkedin.com/in/aditya-tripathi-922a2429a", instagram: "aditya._tripathi._", github: "Aditya6743", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791033820/Lodu_aditya.jpg" },
    { name: "Mohammad Faisal", post: "Senior Coordinator Technical", photo: "" },
    { name: "Satyam Jha", post: "Senior Coordinator Research & Development", photo: "" },
    { name: "Saumya Singh", post: "Senior Coordinator Media", photo: "" },
    { name: "Shashank Agrawal", post: "Senior Coordinator Operations & Logistics", quote: "Learning today, building tomorrow.", linkedin: "https://www.linkedin.com/in/shashank-agrawal-026b34368", instagram: "https://www.instagram.com/shashankagarwal1103", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702119/csc_team/shashank_agrawal.jpg" },
    { name: "Lav Goyal", post: "Senior Coordinator Operations & Logistics", quote: "I believe every frame has a story worth telling.", linkedin: "https://www.linkedin.com/in/lav-goyal-5a7215416", instagram: "https://www.instagram.com/lavv.goyal", photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792702158/csc_team/lav_goyal.jpg" }
  ]
};

/* ──────────────────────────────────────────────────
   MAIN PAGE LAYOUT
────────────────────────────────────────────────── */
export default function TeamPage() {
  const execBoard = teamData["Executive Board"];
  const execTopTwo = execBoard.slice(0, 2);
  const execRest = execBoard.slice(2);

  return (
    <div className="relative w-full pt-24 sm:pt-28 pb-16 text-[#eeeeee] overflow-x-hidden bg-transparent selection:bg-orange-500/30 selection:text-orange-200">
      
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-orange-500/20 via-amber-600/10 to-transparent rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[35%] left-[-250px] w-[650px] h-[650px] bg-orange-600/15 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[65%] right-[-250px] w-[650px] h-[650px] bg-orange-500/15 rounded-full blur-[160px] pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-14 md:gap-16 justify-center items-center max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8">
        
        {/* Main Header */}
        <div className="flex flex-col justify-center items-center w-full mt-2 mb-2 relative">
          <div className="absolute inset-0 bg-orange-500/15 blur-3xl rounded-full scale-75 pointer-events-none" />
          <h1 className="text-5xl sm:text-7xl md:text-8xl font-black text-center tracking-tighter text-white drop-shadow-[0_0_35px_rgba(249,115,22,0.4)]">
            BEHIND THE <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500 bg-clip-text text-transparent">SCENES</span>
          </h1>
          <p className="mt-4 text-slate-300 text-sm sm:text-base md:text-lg font-medium tracking-[0.2em] uppercase text-center">
            The minds powering CyberSpace Club
          </p>
        </div>

        {/* 1. Faculty Coordinators */}
        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-neutral-950/40 border border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.15)]">
          <SectionHeader title="Faculty Coordinators" />
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[1024px] mx-auto">
            {teamData["Faculty Coordinators"].map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} disableFlip />
              </div>
            ))}
          </div>
        </div>

        {/* 2. DSW */}
        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-neutral-950/40 border border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.15)]">
          <SectionHeader title="Directorate of Student's Welfare" />
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[780px] mx-auto">
            {teamData["DSW"].map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} disableFlip />
              </div>
            ))}
          </div>
        </div>

        {/* 3. Executive Board */}
        <div className="relative flex flex-col items-center w-full p-6 sm:p-8 md:p-10 rounded-3xl bg-gradient-to-b from-orange-500/15 via-neutral-950/60 to-black/80 border border-orange-500/30 backdrop-blur-2xl shadow-[0_8px_40px_rgba(249,115,22,0.15),inset_0_1px_1px_rgba(255,255,255,0.2)]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent rounded-full" />
          <SectionHeader title="Executive Committee" />

          {/* Chair & Vice Chair */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-6 sm:gap-8 mb-8 w-full">
            {execTopTwo.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} />
              </div>
            ))}
          </div>

          {/* Core Execs (3 per row) */}
          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full max-w-[780px] mx-auto">
            {execRest.map((member, i) => (
              <div className="w-[220px] h-[300px]" key={i}>
                <FlipCard {...member} role={member.post} />
              </div>
            ))}
          </div>
        </div>

        {/* Helper mapping for standard sections */}
        {[
          { title: "ADVISORY BOARD", data: teamData["Advisory Board"], disableFlip: true, maxW: "max-w-[1024px]" },
          { title: "COMMUNITY MANAGERS", data: teamData["Community Managers"], maxW: "max-w-[1024px]" },
          { title: "HEADS", data: teamData["Heads"], maxW: "max-w-[1024px]" }, // 4 in a row
          { title: "JOINT HEADS", data: teamData["Joint Heads"], maxW: "max-w-[1280px]" }, // 5 in a row
          { title: "SENIOR CO-ORDINATORS", data: teamData["Senior Co-ordinators"], maxW: "max-w-[1280px]" }, // 5 in a row
        ].map((section, idx) => (
          <div key={idx} className="flex flex-col justify-center items-center w-full px-2 sm:px-4">
            <SectionHeader title={section.title} />
            <div className={`flex flex-wrap justify-center items-center gap-6 sm:gap-8 w-full ${section.maxW} mx-auto`}>
              {section.data.map((member, i) => (
                <div className="w-[220px] h-[300px]" key={i}>
                  <FlipCard {...member} role={member.post} disableFlip={section.disableFlip} />
                </div>
              ))}
            </div>
          </div>
        ))}
        
      </div>
    </div>
  );
}