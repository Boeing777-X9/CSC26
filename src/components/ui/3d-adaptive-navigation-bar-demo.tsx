"use client";

import React from "react";
import { PillBase } from "@/components/ui/3d-adaptive-navigation-bar";

/**
 * Demo file - Default export is required
 * This is what users and moderators see in preview
 */
export default function Demo() {
  return (
    <div
      style={{
        background: "#090a0f",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "40px",
        padding: "20px",
      }}
    >
      <div className="text-center space-y-2">
        <h2 className="text-white font-mono text-lg font-bold tracking-wider">
          3D ADAPTIVE NAVIGATION PILL (DARK AMBER)
        </h2>
        <p className="text-zinc-400 text-xs">
          Interactive liquid glass pill with glowing amber rim
        </p>
      </div>

      <PillBase theme="liquid-amber" alwaysExpanded={true} />

      <div className="pt-8 text-center space-y-2">
        <h3 className="text-zinc-400 font-mono text-xs font-semibold">
          HOVER-EXPANSION VARIANT
        </h3>
        <PillBase theme="liquid-amber" alwaysExpanded={false} />
      </div>
    </div>
  );
}
