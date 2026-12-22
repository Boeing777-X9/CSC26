"use client";

import React, { useEffect, useRef } from "react";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  spotlightColor?: string;
  className?: string;
}

export const SpotlightCard = React.forwardRef<HTMLDivElement, SpotlightCardProps>(
  (
    {
      children,
      spotlightColor = "rgba(255, 121, 0, 0.25)",
      className = "",
      onMouseMove,
      onMouseEnter,
      onMouseLeave,
      ...props
    },
    forwardedRef
  ) => {
    const internalRef = useRef<HTMLDivElement | null>(null);
    const divRef = (forwardedRef as React.RefObject<HTMLDivElement>) || internalRef;
    const rafRef = useRef<number>(0);

    useEffect(() => {
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }, []);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      const el = divRef.current;
      if (el) {
        const clientX = e.clientX;
        const clientY = e.clientY;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          const rect = el.getBoundingClientRect();
          el.style.setProperty("--sx", `${clientX - rect.left}px`);
          el.style.setProperty("--sy", `${clientY - rect.top}px`);
        });
      }
      if (onMouseMove) onMouseMove(e);
    };

    const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
      if (divRef.current) {
        divRef.current.style.setProperty("--so", "1");
      }
      if (onMouseEnter) onMouseEnter(e);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (divRef.current) {
        divRef.current.style.setProperty("--so", "0");
      }
      if (onMouseLeave) onMouseLeave(e);
    };

    return (
      <div
        ref={divRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`relative overflow-hidden rounded-2xl border border-slate-800 bg-[#12141c] transition-colors duration-300 ${className}`}
        {...props}
      >
        {/* Spotlight Radial Light Layer */}
        <div
          className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-10"
          style={{
            opacity: "var(--so, 0)",
            background: `radial-gradient(600px circle at var(--sx, 0px) var(--sy, 0px), ${spotlightColor}, transparent 80%)`,
          }}
        />

        {/* Border Spotlight Glow Effect */}
        <div
          className="pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300 z-20 border border-[#ff7900]/60"
          style={{
            opacity: "var(--so, 0)",
            maskImage: "radial-gradient(250px circle at var(--sx, 0px) var(--sy, 0px), black, transparent)",
            WebkitMaskImage: "radial-gradient(250px circle at var(--sx, 0px) var(--sy, 0px), black, transparent)",
          }}
        />

        {/* Inner Card Content */}
        <div className="relative z-0 h-full w-full">{children}</div>
      </div>
    );
  }
);

SpotlightCard.displayName = "SpotlightCard";

export default SpotlightCard;
