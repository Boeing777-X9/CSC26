"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, useSpring, AnimatePresence } from "framer-motion";
import Link from "next/link";

export interface NavItem {
  label: string;
  id: string;
  href?: string;
}

export interface PillBaseProps {
  items?: NavItem[];
  activeId?: string;
  onSelect?: (id: string, item: NavItem) => void;
  theme?: "light" | "dark" | "liquid-amber";
  alwaysExpanded?: boolean;
  className?: string;
}

const DEFAULT_DEMO_ITEMS: NavItem[] = [
  { label: "Home", id: "home", href: "/" },
  { label: "Events", id: "events", href: "/events" },
  { label: "Gallery", id: "gallery", href: "/gallery" },
  { label: "Membership", id: "membership", href: "/membership" },
  { label: "Teams", id: "teams", href: "/teams" },
  { label: "Docs", id: "docs", href: "/docs" },
];

/**
 * 3D Adaptive Navigation Pill
 * Smart 3D tactile navigation with optical liquid glass physics,
 * scroll/hover dynamics, and luminous amber caustic rim lighting.
 */
export const PillBase: React.FC<PillBaseProps> = ({
  items = DEFAULT_DEMO_ITEMS,
  activeId,
  onSelect,
  theme = "liquid-amber",
  alwaysExpanded = false,
  className = "",
}) => {
  const [internalActive, setInternalActive] = useState(items[0]?.id || "home");
  const currentActive = activeId !== undefined ? activeId : internalActive;

  const [expanded, setExpanded] = useState(alwaysExpanded);
  const [hovering, setHovering] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Dynamic spring animations for tactile 3D elasticity
  const collapsedWidth = 140;
  const targetExpandedWidth = Math.max(items.length * 90 + 40, 560);

  const pillWidth = useSpring(alwaysExpanded ? targetExpandedWidth : collapsedWidth, {
    stiffness: 240,
    damping: 26,
    mass: 1,
  });
  const pillShift = useSpring(0, { stiffness: 220, damping: 25, mass: 1 });

  // Synchronize internal active state if activeId prop changes
  useEffect(() => {
    if (activeId !== undefined) {
      setInternalActive(activeId);
    }
  }, [activeId]);

  // Handle expansion dynamics
  useEffect(() => {
    if (alwaysExpanded) {
      setExpanded(true);
      pillWidth.set(targetExpandedWidth);
      return;
    }

    if (hovering) {
      setExpanded(true);
      pillWidth.set(targetExpandedWidth);
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    } else {
      hoverTimeoutRef.current = setTimeout(() => {
        setExpanded(false);
        pillWidth.set(collapsedWidth);
      }, 550);
    }

    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, [hovering, pillWidth, alwaysExpanded, targetExpandedWidth]);

  const handleMouseEnter = () => {
    if (!alwaysExpanded) {
      setHovering(true);
    }
  };

  const handleMouseLeave = () => {
    if (!alwaysExpanded) {
      setHovering(false);
    }
  };

  const handleSectionClick = (item: NavItem) => {
    setIsTransitioning(true);
    setInternalActive(item.id);
    onSelect?.(item.id, item);

    if (!alwaysExpanded) {
      setHovering(false);
    }

    setTimeout(() => {
      setIsTransitioning(false);
    }, 400);
  };

  const activeItem =
    items.find((item) => item.id === currentActive || (item.href && item.href === currentActive)) ||
    items[0];

  const isDarkOrAmber = theme === "dark" || theme === "liquid-amber";

  // Optical styling profiles
  const backgroundStyle = isDarkOrAmber
    ? `linear-gradient(135deg, 
        rgba(35, 18, 9, 0.78) 0%, 
        rgba(24, 12, 6, 0.85) 40%, 
        rgba(16, 8, 5, 0.92) 80%, 
        rgba(22, 11, 7, 0.88) 100%
      )`
    : `linear-gradient(135deg, 
        #fcfcfd 0%, 
        #f8f8fa 15%, 
        #f3f4f6 30%, 
        #eeeff2 45%, 
        #e9eaed 60%, 
        #e4e5e8 75%, 
        #dee0e3 90%, 
        #e2e3e6 100%
      )`;

  const boxShadowStyle = isDarkOrAmber
    ? expanded
      ? `
        0 4px 12px rgba(0, 0, 0, 0.5),
        0 12px 28px rgba(0, 0, 0, 0.65),
        0 24px 48px rgba(0, 0, 0, 0.5),
        inset 0 1px 1px rgba(255, 255, 255, 0.35),
        inset 0 -2px 6px rgba(0, 0, 0, 0.6),
        inset 3px 3px 10px rgba(255, 140, 50, 0.08),
        inset -3px 3px 10px rgba(0, 0, 0, 0.4),
        inset 0 -1px 2px rgba(0, 0, 0, 0.4)
      `
      : isTransitioning
      ? `
        0 4px 12px rgba(0, 0, 0, 0.45),
        0 10px 24px rgba(0, 0, 0, 0.55),
        0 1px 3px rgba(0, 0, 0, 0.5),
        inset 0 1.5px 1px rgba(255, 255, 255, 0.4),
        inset 0 -2px 6px rgba(0, 0, 0, 0.5),
        inset 0 0 20px rgba(255, 140, 50, 0.12)
      `
      : `
        0 4px 12px rgba(0, 0, 0, 0.45),
        0 10px 24px rgba(0, 0, 0, 0.55),
        0 1px 3px rgba(0, 0, 0, 0.5),
        inset 0 1.5px 1px rgba(255, 255, 255, 0.3),
        inset 0 -2px 6px rgba(0, 0, 0, 0.5),
        inset 2px 2px 8px rgba(255, 140, 50, 0.06),
        inset 0 0 1px rgba(0, 0, 0, 0.6)
      `
    : expanded
    ? `
      0 2px 4px rgba(0, 0, 0, 0.08),
      0 6px 12px rgba(0, 0, 0, 0.12),
      0 12px 24px rgba(0, 0, 0, 0.14),
      0 24px 48px rgba(0, 0, 0, 0.10),
      inset 0 2px 2px rgba(255, 255, 255, 0.8),
      inset 0 -3px 8px rgba(0, 0, 0, 0.12),
      inset 3px 3px 8px rgba(0, 0, 0, 0.10),
      inset -3px 3px 8px rgba(0, 0, 0, 0.09),
      inset 0 -1px 2px rgba(0, 0, 0, 0.08)
    `
    : isTransitioning
    ? `
      0 3px 6px rgba(0, 0, 0, 0.10),
      0 8px 16px rgba(0, 0, 0, 0.08),
      0 16px 32px rgba(0, 0, 0, 0.06),
      0 1px 2px rgba(0, 0, 0, 0.10),
      inset 0 2px 1px rgba(255, 255, 255, 0.85),
      inset 0 -2px 6px rgba(0, 0, 0, 0.08),
      inset 2px 2px 8px rgba(0, 0, 0, 0.06),
      inset -2px 2px 8px rgba(0, 0, 0, 0.05),
      inset 0 0 1px rgba(0, 0, 0, 0.12),
      inset 0 0 20px rgba(255, 255, 255, 0.15)
    `
    : `
      0 3px 6px rgba(0, 0, 0, 0.12),
      0 8px 16px rgba(0, 0, 0, 0.10),
      0 16px 32px rgba(0, 0, 0, 0.08),
      0 1px 2px rgba(0, 0, 0, 0.12),
      inset 0 2px 1px rgba(255, 255, 255, 0.7),
      inset 0 -2px 6px rgba(0, 0, 0, 0.10),
      inset 2px 2px 8px rgba(0, 0, 0, 0.08),
      inset -2px 2px 8px rgba(0, 0, 0, 0.07),
      inset 0 0 1px rgba(0, 0, 0, 0.15)
    `;

  return (
    <motion.nav
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative rounded-full select-none ${className}`}
      style={{
        width: alwaysExpanded ? "auto" : pillWidth,
        height: "54px",
        background: backgroundStyle,
        backdropFilter: isDarkOrAmber ? "blur(28px) saturate(190%)" : "blur(12px)",
        WebkitBackdropFilter: isDarkOrAmber ? "blur(28px) saturate(190%)" : "blur(12px)",
        boxShadow: boxShadowStyle,
        border: isDarkOrAmber ? "1px solid rgba(255, 140, 50, 0.18)" : "1px solid rgba(255, 255, 255, 0.7)",
        x: pillShift,
        overflow: "hidden",
        transition: "box-shadow 0.3s ease-out, border-color 0.3s ease",
      }}
    >
      {/* Primary top edge ridge - ultra bright specular meniscus highlight */}
      <div
        className="absolute inset-x-0 top-0 rounded-t-full pointer-events-none"
        style={{
          height: "2px",
          background: isDarkOrAmber
            ? "linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.35) 8%, rgba(255, 255, 255, 0.8) 20%, rgba(255, 255, 255, 0.8) 80%, rgba(255, 255, 255, 0.35) 92%, rgba(255, 255, 255, 0) 100%)"
            : "linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.95) 5%, rgba(255, 255, 255, 1) 15%, rgba(255, 255, 255, 1) 85%, rgba(255, 255, 255, 0.95) 95%, rgba(255, 255, 255, 0) 100%)",
          filter: "blur(0.3px)",
        }}
      />

      {/* Top hemisphere ambient light catch */}
      <div
        className="absolute inset-x-0 top-0 rounded-full pointer-events-none"
        style={{
          height: "55%",
          background: isDarkOrAmber
            ? "linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.08) 35%, rgba(255, 255, 255, 0.02) 70%, rgba(255, 255, 255, 0) 100%)"
            : "linear-gradient(180deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.25) 30%, rgba(255, 255, 255, 0.10) 60%, rgba(255, 255, 255, 0) 100%)",
        }}
      />

      {/* Directional light - top left */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background: isDarkOrAmber
            ? "linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 140, 50, 0.08) 25%, rgba(255, 255, 255, 0.02) 50%, rgba(0, 0, 0, 0.4) 100%)"
            : "linear-gradient(135deg, rgba(255, 255, 255, 0.40) 0%, rgba(255, 255, 255, 0.20) 20%, rgba(255, 255, 255, 0.08) 40%, rgba(255, 255, 255, 0) 65%)",
        }}
      />

      {/* Premium gloss reflection - main */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          left: expanded ? "15%" : "12%",
          top: "14%",
          width: expanded ? "140px" : "60px",
          height: "14px",
          background: isDarkOrAmber
            ? "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0.15) 40%, rgba(255, 255, 255, 0) 80%)"
            : "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.70) 0%, rgba(255, 255, 255, 0.35) 40%, rgba(255, 255, 255, 0.10) 70%, rgba(255, 255, 255, 0) 100%)",
          filter: "blur(4px)",
          transform: "rotate(-10deg)",
          transition: "all 0.3s ease",
        }}
      />

      {/* Bottom curvature - deep shadow */}
      <div
        className="absolute inset-x-0 bottom-0 rounded-b-full pointer-events-none"
        style={{
          height: "50%",
          background: isDarkOrAmber
            ? "linear-gradient(0deg, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.25) 30%, rgba(0, 0, 0, 0) 100%)"
            : "linear-gradient(0deg, rgba(0, 0, 0, 0.14) 0%, rgba(0, 0, 0, 0.08) 25%, rgba(0, 0, 0, 0.03) 50%, rgba(0, 0, 0, 0) 100%)",
        }}
      />

      {/* Inner ambient glow */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          boxShadow: isDarkOrAmber
            ? "inset 0 0 30px rgba(255, 140, 50, 0.1)"
            : "inset 0 0 40px rgba(255, 255, 255, 0.22)",
          opacity: 0.7,
        }}
      />

      {/* Navigation items container */}
      <div
        ref={containerRef}
        className="relative z-10 h-full flex items-center justify-center px-4 sm:px-6"
        style={{
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro", Poppins, sans-serif',
        }}
      >
        {/* Collapsed state - show active item */}
        {!expanded && (
          <div className="flex items-center relative">
            <AnimatePresence mode="wait">
              {activeItem && (
                <motion.span
                  key={activeItem.id}
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                  transition={{
                    duration: 0.35,
                    ease: [0.4, 0.0, 0.2, 1],
                  }}
                  style={{
                    fontSize: "15px",
                    fontWeight: 650,
                    color: isDarkOrAmber ? "#ffffff" : "#1a1a1a",
                    letterSpacing: "0.45px",
                    whiteSpace: "nowrap",
                    WebkitFontSmoothing: "antialiased",
                    textShadow: isDarkOrAmber
                      ? "0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(255,140,50,0.4)"
                      : "0 1px 0 rgba(0, 0, 0, 0.35), 0 -1px 0 rgba(255, 255, 255, 0.8)",
                  }}
                >
                  {activeItem.label}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Expanded state - show all items with active 3D pill capsule & glowing amber baseline */}
        {expanded && (
          <div className="flex items-center justify-between gap-1 sm:gap-2 w-full">
            {items.map((item, index) => {
              const isActive =
                item.id === currentActive || (item.href && item.href === currentActive);

              const content = (
                <motion.div
                  key={item.id}
                  initial={alwaysExpanded ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{
                    delay: alwaysExpanded ? 0 : index * 0.05,
                    duration: 0.22,
                    ease: "easeOut",
                  }}
                  onClick={() => handleSectionClick(item)}
                  className="relative cursor-pointer select-none rounded-full px-3.5 sm:px-4 py-1.5 transition-all duration-200 flex items-center justify-center"
                >
                  {/* 3D Active Pill Capsule with Glowing Amber Line (matching uploaded screenshot) */}
                  {isActive && (
                    <motion.div
                      layoutId="3d-adaptive-nav-active-pill"
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: isDarkOrAmber
                          ? "linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.04) 50%, rgba(0, 0, 0, 0.25) 100%)"
                          : "linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 241, 245, 0.9) 100%)",
                        border: isDarkOrAmber
                          ? "1px solid rgba(255, 255, 255, 0.22)"
                          : "1px solid rgba(0, 0, 0, 0.08)",
                        boxShadow: isDarkOrAmber
                          ? "inset 0 1px 1.5px rgba(255, 255, 255, 0.45), inset 0 -1px 2px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.4)"
                          : "inset 0 1px 1px rgba(255, 255, 255, 0.9), 0 2px 6px rgba(0, 0, 0, 0.08)",
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                    >
                      {/* Signature glowing amber baseline rim light */}
                      {isDarkOrAmber && (
                        <div
                          className="absolute inset-x-2.5 bottom-0 rounded-full pointer-events-none"
                          style={{
                            height: "2.5px",
                            background:
                              "linear-gradient(90deg, transparent 0%, #FF8C32 20%, #FFA952 50%, #FF8C32 80%, transparent 100%)",
                            boxShadow:
                              "0 0 10px 1px rgba(255, 140, 50, 0.95), 0 0 18px 2px rgba(255, 140, 50, 0.6)",
                          }}
                        />
                      )}
                    </motion.div>
                  )}

                  {/* Nav item label */}
                  <span
                    className="relative z-10 font-sans tracking-wide transition-colors duration-200"
                    style={{
                      fontSize: isActive ? "14.5px" : "14px",
                      fontWeight: isActive ? 680 : 500,
                      color: isActive
                        ? isDarkOrAmber
                          ? "#ffffff"
                          : "#1a1a1a"
                        : isDarkOrAmber
                        ? "#d4d4d8"
                        : "#656565",
                      whiteSpace: "nowrap",
                      textShadow: isActive
                        ? isDarkOrAmber
                          ? "0 1px 2px rgba(0, 0, 0, 0.8), 0 0 8px rgba(255, 140, 50, 0.3)"
                          : "0 1px 0 rgba(0, 0, 0, 0.28), 0 -1px 0 rgba(255, 255, 255, 0.8)"
                        : isDarkOrAmber
                        ? "0 1px 2px rgba(0, 0, 0, 0.6)"
                        : "0 1px 0 rgba(0, 0, 0, 0.18), 0 -1px 0 rgba(255, 255, 255, 0.6)",
                    }}
                  >
                    {item.label}
                  </span>
                </motion.div>
              );

              if (item.href) {
                return (
                  <Link key={item.id} href={item.href} className="focus:outline-none">
                    {content}
                  </Link>
                );
              }

              return content;
            })}
          </div>
        )}
      </div>
    </motion.nav>
  );
};

export default PillBase;
