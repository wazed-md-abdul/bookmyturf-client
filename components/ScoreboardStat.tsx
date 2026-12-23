"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scoreboard-style stat tile using Anton tabular numerals.
 * Supports optional GSAP count-up for numeric values (skipped on reduced motion).
 */
export function ScoreboardStat({
  label,
  value,
  sublabel,
  tone = "chalk",
  prefix = "",
  suffix = "",
  animate = false,
}: {
  label: string;
  value: number | string;
  sublabel?: string;
  tone?: "chalk" | "lime" | "flood";
  prefix?: string;
  suffix?: string;
  animate?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const numRef = useRef<HTMLSpanElement | null>(null);

  const colorClass =
    tone === "lime"
      ? "text-[#c8ff4d]"
      : tone === "flood"
        ? "text-[#fff4cf]"
        : "text-[#eef5ef]";

  useGSAP(
    () => {
      if (!animate || typeof value !== "number" || !numRef.current) return;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion) return;

      const counter = { current: 0 };
      const el = numRef.current;

      gsap.to(counter, {
        current: value,
        duration: 1.0,
        ease: "power2.out",
        snap: { current: 1 },
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 90%",
          once: true,
        },
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(counter.current).toLocaleString("en-BD")}${suffix}`;
        },
      });
    },
    { scope: cardRef, dependencies: [value, animate, prefix, suffix] }
  );

  const display =
    typeof value === "number"
      ? `${prefix}${value.toLocaleString("en-BD")}${suffix}`
      : `${prefix}${value}${suffix}`;

  return (
    <div
      ref={cardRef}
      className="relative overflow-hidden rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5"
    >
      {/* Subtle scoreboard corner rule */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#c8ff4d]/35 to-transparent"
      />
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8da397]">
        {label}
      </p>
      <p className={`scoreboard-num mt-2 text-4xl leading-none ${colorClass}`}>
        <span ref={numRef}>{display}</span>
      </p>
      {sublabel && (
        <p className="mt-2 text-xs text-[#8da397]">{sublabel}</p>
      )}
    </div>
  );
}
