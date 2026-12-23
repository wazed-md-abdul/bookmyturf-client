"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * Football pitch halfway-line section divider that draws in on scroll.
 */
export function PitchDivider({ label }: { label?: string }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion || !wrapRef.current) return;

      const lines = wrapRef.current.querySelectorAll<HTMLElement>("[data-line]");
      const badge = wrapRef.current.querySelector<HTMLElement>("[data-circle]");

      gsap.from(lines, {
        scaleX: 0,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        stagger: 0.08,
        scrollTrigger: {
          trigger: wrapRef.current,
          start: "top 88%",
          once: true,
        },
      });

      if (badge) {
        gsap.from(badge, {
          scale: 0.6,
          opacity: 0,
          duration: 0.6,
          ease: "back.out(1.6)",
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top 88%",
            once: true,
          },
        });
      }
    },
    { scope: wrapRef }
  );

  return (
    <div
      ref={wrapRef}
      className="flex items-center gap-3 my-10 sm:my-14 select-none"
      aria-hidden={!label}
    >
      <div
        data-line
        className="h-px flex-1 origin-left bg-gradient-to-r from-transparent via-[#1d2f27] to-[#c8ff4d]/50"
      />
      <div
        data-circle
        className="flex items-center justify-center rounded-full border border-[#c8ff4d]/40 bg-[#0c1713] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]"
      >
        {label || (
          <span className="block h-2.5 w-2.5 rounded-full border border-[#c8ff4d]" />
        )}
      </div>
      <div
        data-line
        className="h-px flex-1 origin-right bg-gradient-to-l from-transparent via-[#1d2f27] to-[#c8ff4d]/50"
      />
    </div>
  );
}
