"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { Check, RotateCcw, Sparkles } from "lucide-react";

/**
 * 02 · Progress Indicators — Top reading / scroll progress hairline.
 */
export function ScrollProgressBar({ className = "" }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const shouldReduceMotion = useReducedMotion();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none bg-transparent ${className}`}
    >
      <motion.div
        className="h-full bg-gradient-to-r from-[#ff7900] via-[#ff9d42] to-[#ff7900] origin-left shadow-[0_0_10px_rgba(255,121,0,0.65)]"
        style={{ scaleX: shouldReduceMotion ? scrollYProgress : scaleX }}
      />
    </div>
  );
}

/**
 * 02 · Progress Indicators — Form / multi-step completion bar.
 */
export function FormProgressBar({
  completed,
  total,
  label = "Form Completion",
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((completed / total) * 100))) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-zinc-400 uppercase tracking-wider">{label}</span>
        <span className="text-[#ff7900] font-bold">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/5 border border-white/10 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#ff7900] to-amber-400 shadow-[0_0_12px_rgba(255,121,0,0.45)]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 220, damping: 28 }}
        />
      </div>
    </div>
  );
}

/**
 * 03 · Skeleton Transition — Smooth crossfade between skeleton and loaded content.
 */
export function SkeletonTransition({
  loading,
  skeleton,
  children,
  className = "",
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="skeleton"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.2 }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EventCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-white/10 bg-[#12151e] overflow-hidden animate-pulse"
        >
          <div className="aspect-[3/4] w-full bg-gradient-to-br from-zinc-900 via-zinc-800/40 to-zinc-900 relative">
            <div className="absolute top-3 left-3 h-6 w-20 rounded-full bg-white/10" />
            <div className="absolute top-3 right-3 h-6 w-20 rounded-full bg-white/10" />
            <div className="absolute bottom-5 left-5 right-5 space-y-3">
              <div className="h-7 w-3/4 rounded-lg bg-white/10" />
              <div className="h-3.5 w-full rounded bg-white/5" />
              <div className="h-3.5 w-2/3 rounded bg-white/5" />
              <div className="pt-3 border-t border-white/10 flex justify-between">
                <div className="h-3 w-24 rounded bg-white/10" />
                <div className="h-3 w-16 rounded bg-[#ff7900]/20" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeletonRows({
  rows = 5,
  cols = 7,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="animate-pulse border-b border-zinc-800/60">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-4">
              <div
                className="h-3.5 rounded bg-zinc-800/80"
                style={{ width: cIdx === 0 ? "56px" : cIdx === 1 ? "140px" : "90px" }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/**
 * 04 · Input Feedback — Subtle valid indicator & error shake wrapper.
 */
export function InputFeedbackIndicator({
  isValid,
  error,
}: {
  isValid?: boolean;
  error?: string | null;
}) {
  return (
    <AnimatePresence mode="wait">
      {error ? (
        <motion.p
          key="err"
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: [0, -4, 4, -2, 2, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="text-[11px] font-mono text-rose-400 mt-1"
        >
          {error}
        </motion.p>
      ) : isValid ? (
        <motion.span
          key="ok"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 mt-1"
        >
          <Check className="w-3 h-3" /> Valid
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * 07 · Hold to Confirm — Press-and-hold destructive/high-stakes button.
 */
export function HoldToConfirmButton({
  onConfirm,
  holdDurationMs = 950,
  children,
  holdLabel = "Hold...",
  className = "",
  title,
  disabled = false,
}: {
  onConfirm: () => void | Promise<void>;
  holdDurationMs?: number;
  children: React.ReactNode;
  holdLabel?: string;
  className?: string;
  title?: string;
  disabled?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const triggeredRef = useRef(false);

  const stopHold = useCallback(() => {
    setHolding(false);
    setProgress(0);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startHold = useCallback(() => {
    if (disabled) return;
    triggeredRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);
      if (pct >= 1) {
        if (!triggeredRef.current) {
          triggeredRef.current = true;
          stopHold();
          onConfirm();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holdDurationMs, onConfirm, stopHold]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      disabled={disabled}
      title={title ?? "Press and hold to confirm"}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !holding) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          stopHold();
        }
      }}
      className={`relative overflow-hidden select-none touch-none ${className}`}
    >
      {/* Fill progress overlay */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-rose-500/35 origin-left pointer-events-none transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {holding ? (
          <span className="text-[11px] font-mono font-bold text-rose-200">
            {holdLabel}
          </span>
        ) : (
          children
        )}
      </span>
    </button>
  );
}

/**
 * 09 · Particle Feedback — Cyber-orange & emerald celebration burst.
 */
const PARTICLES = Array.from({ length: 16 }).map((_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const distance = 42 + (i % 3) * 20;
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    color: i % 3 === 0 ? "#10b981" : i % 2 === 0 ? "#ff7900" : "#fbbf24",
    size: i % 2 === 0 ? 6 : 4,
  };
});

export function ParticleBurst({
  trigger,
  className = "",
}: {
  trigger: boolean;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  if (!trigger || shouldReduceMotion) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex items-center justify-center ${className}`}
    >
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.2 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 8px ${p.color}`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * 08 · Floating Toolbar + 10 · Multi-Selection Stacking.
 */
export function FloatingSelectionToolbar({
  selectedLabels,
  onClear,
  actions,
}: {
  selectedLabels: string[];
  onClear: () => void;
  actions: React.ReactNode;
}) {
  const count = selectedLabels.length;
  const preview = selectedLabels.slice(0, 3);

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(94vw,640px)] rounded-2xl border border-[#ff7900]/40 bg-[#0d1018]/95 backdrop-blur-xl px-4 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3"
        >
          {/* 10 · Multi-selection stacking */}
          <div className="flex items-center gap-3">
            <div className="flex items-center -space-x-2">
              {preview.map((label, idx) => (
                <motion.span
                  key={label + idx}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: idx * 0.04 }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ff7900]/60 bg-[#1a1f2e] text-[10px] font-mono font-bold text-[#ff7900] shadow-md"
                >
                  {label.slice(0, 2).toUpperCase()}
                </motion.span>
              ))}
              {count > 3 && (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-zinc-900 text-[10px] font-mono font-bold text-white">
                  +{count - 3}
                </span>
              )}
            </div>
            <div className="text-xs font-mono text-zinc-200">
              <span className="font-bold text-[#ff7900]">{count}</span> selected
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-mono text-zinc-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            >
              Clear
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 11 · Empty-State Transition — Animated empty state with optional reset CTA.
 */
export function EmptyStateTransition({
  icon,
  title,
  description,
  onReset,
  resetLabel = "Reset Filters",
  className = "",
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`text-center py-14 px-6 bg-[#161922]/90 rounded-2xl border border-slate-800/90 ${className}`}
    >
      <motion.div
        animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 border border-white/10 text-zinc-400"
      >
        {icon ?? <Sparkles className="w-6 h-6 text-[#ff7900]" />}
      </motion.div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-slate-400 text-sm mt-1 max-w-md mx-auto">{description}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#ff7900]/40 bg-[#ff7900]/10 px-4 py-2 text-xs font-mono font-semibold text-[#ff7900] hover:bg-[#ff7900]/20 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {resetLabel}
        </button>
      )}
    </motion.div>
  );
}
