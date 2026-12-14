/*
From Uiverse.io by Praashoo7 - https://uiverse.io/Praashoo7/fat-horse-65
MIT License, Copyright (c) Praashoo7 (Prashant)
*/

import React from "react";
import styles from "./RetroTvErrorCard.module.css";

interface RetroTvErrorCardProps {
  statusCode?: string;
  screenText?: string;
  className?: string;
}

export function RetroTvErrorCard({
  statusCode = "404",
  screenText = " NOT FOUND",
  className = "",
}: RetroTvErrorCardProps) {
  const digits = statusCode.padEnd(3, " ").slice(0, 3).split("");

  return (
    <div
      className={`${styles.main_wrapper}${className ? ` ${className}` : ""}`}
    >
      <div className={styles.main}>
        <div className={styles.antenna}>
          <div className={styles.antenna_shadow} />
          <div className={styles.a1} />
          <div className={styles.a1d} />
          <div className={styles.a2} />
          <div className={styles.a2d} />
          <div />
        </div>
        <div className={styles.tv}>
          <div>
            <svg
              className={styles.curve_svg}
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              xmlnsXlink="http://www.w3.org/1999/xlink"
              viewBox="0 0 189.929 189.929"
              xmlSpace="preserve"
              aria-hidden="true"
            >
              <path d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z" />
            </svg>
          </div>
          <div className={styles.display_div}>
            <div className={styles.screen_out}>
              <div className={styles.screen_out1}>
                <div className={styles.screen}>
                  <span className={styles.notfound_text}>{screenText}</span>
                </div>
                <div className={styles.screenM}>
                  <span className={styles.notfound_text}>{screenText}</span>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.lines}>
            <div className={styles.line1} />
            <div className={styles.line2} />
            <div className={styles.line3} />
          </div>
          <div className={styles.buttons_div}>
            <div className={styles.b1}>
              <div />
            </div>
            <div className={styles.b2} />
            <div className={styles.speakers}>
              <div className={styles.g1}>
                <div className={styles.g11} />
                <div className={styles.g12} />
                <div className={styles.g13} />
              </div>
              <div className={styles.g} />
              <div className={styles.g} />
            </div>
          </div>
        </div>
        <div className={styles.bottom}>
          <div className={styles.base1} />
          <div className={styles.base2} />
          <div className={styles.base3} />
        </div>
      </div>
      <div className={styles.text_404} aria-hidden="true">
        <div className={styles.text_4041}>{digits[0]}</div>
        <div className={styles.text_4042}>{digits[1]}</div>
        <div className={styles.text_4043}>{digits[2]}</div>
      </div>
    </div>
  );
}

export default RetroTvErrorCard;
