/*
From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/unlucky-mouse-21
MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk)
*/

import React from "react";
import styles from "./ScrollingLoader.module.css";

interface ScrollingLoaderProps {
  label?: string;
  className?: string;
  size?: string;
}

const SLICE_COUNT = 9;

export function ScrollingLoader({
  label = "Loading",
  className = "",
  size,
}: ScrollingLoaderProps) {
  const style = size
    ? ({ "--main-size": size } as React.CSSProperties)
    : undefined;

  return (
    <div
      className={`${styles.loader}${className ? ` ${className}` : ""}`}
      style={style}
      role="status"
      aria-label={label}
    >
      {Array.from({ length: SLICE_COUNT }, (_, idx) => (
        <div key={idx} className={styles.text} aria-hidden="true">
          <span>{label}</span>
        </div>
      ))}
      <div className={styles.line} aria-hidden="true" />
    </div>
  );
}

export default ScrollingLoader;
