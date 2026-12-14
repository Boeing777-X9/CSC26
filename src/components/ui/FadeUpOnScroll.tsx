"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface FadeUpOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function FadeUpOnScroll({
  children,
  className = "",
  delay = 0,
}: FadeUpOnScrollProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.35, ease: "easeOut", delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default FadeUpOnScroll;
