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
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <PillBase theme="liquid-amber" alwaysExpanded={true} />
    </div>
  );
}
