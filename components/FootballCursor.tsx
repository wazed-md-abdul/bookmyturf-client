"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";

const TRAIL_COUNT = 6;
const INTERACTIVE_SELECTOR =
  'a, button, summary, label, [role="button"], [data-cursor="grow"]';
const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

/**
 * Custom football mouse cursor with:
 * - smooth gsap.quickTo follow
 * - rotation proportional to distance moved
 * - short fading lime digital trail
 * - squash on click & grow over interactive controls
 * Disabled on touch screens and when prefers-reduced-motion is set.
 */
export function FootballCursor() {
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const canHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!canHover || reducedMotion) return;

    const ball = ballRef.current;
    const spin = spinRef.current;
    if (!ball || !spin) return;

    const html = document.documentElement;
    html.classList.add("bmt-custom-cursor");

    const xTo = gsap.quickTo(ball, "x", { duration: 0.18, ease: "power3.out" });
    const yTo = gsap.quickTo(ball, "y", { duration: 0.18, ease: "power3.out" });

    // Pre-create quickTo setters for the short fading lime trail
    const trailSetters = trailRefs.current.map((dot, index) => {
      if (!dot) return null;
      const lag = 0.2 + index * 0.055;
      return {
        x: gsap.quickTo(dot, "x", { duration: lag, ease: "power2.out" }),
        y: gsap.quickTo(dot, "y", { duration: lag, ease: "power2.out" }),
        el: dot,
      };
    });

    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 2;
    let rotation = 0;
    let visible = false;
    let isOverText = false;
    let isOverInteractive = false;

    gsap.set(ball, { x: lastX, y: lastY, opacity: 0 });
    for (const dot of trailRefs.current) {
      if (dot) gsap.set(dot, { x: lastX, y: lastY, opacity: 0 });
    }

    const updateVisibility = () => {
      const show = visible && !isOverText;
      gsap.to(ball, {
        opacity: show ? 1 : 0,
        duration: 0.16,
        overwrite: "auto",
      });
      trailSetters.forEach((item, index) => {
        if (!item) return;
        const maxAlpha = 0.48 * (1 - index / TRAIL_COUNT);
        gsap.to(item.el, {
          opacity: show ? maxAlpha : 0,
          duration: 0.22,
          overwrite: "auto",
        });
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const distance = Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      // Roll the football based on distance moved
      rotation += distance * 0.9;
      gsap.set(spin, { rotation });

      xTo(e.clientX);
      yTo(e.clientY);
      for (const item of trailSetters) {
        if (!item) continue;
        item.x(e.clientX);
        item.y(e.clientY);
      }

      const target = e.target as Element | null;
      const nextText = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      const nextInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (!visible || nextText !== isOverText) {
        visible = true;
        isOverText = nextText;
        updateVisibility();
      } else {
        visible = true;
      }

      if (nextInteractive !== isOverInteractive) {
        isOverInteractive = nextInteractive;
        gsap.to(ball, {
          scaleX: nextInteractive ? 1.38 : 1,
          scaleY: nextInteractive ? 1.38 : 1,
          duration: 0.2,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (isOverText) return;
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.55 : 1.24,
        scaleY: isOverInteractive ? 1.0 : 0.76,
        duration: 0.1,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const onUp = () => {
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.38 : 1,
        scaleY: isOverInteractive ? 1.38 : 1,
        duration: 0.22,
        ease: "back.out(2.2)",
        overwrite: "auto",
      });
    };

    const onLeave = () => {
      visible = false;
      updateVisibility();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      html.classList.remove("bmt-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] hidden sm:block overflow-hidden"
    >
      {/* Fading lime digital trail */}
      {Array.from({ length: TRAIL_COUNT }).map((_, idx) => {
        const size = Math.max(4, 12 - idx * 1.4);
        return (
          <span
            key={idx}
            ref={(el) => {
              trailRefs.current[idx] = el;
            }}
            style={{
              width: `${size}px`,
              height: `${size}px`,
              marginLeft: `${-size / 2}px`,
              marginTop: `${-size / 2}px`,
            }}
            className="fixed left-0 top-0 rounded-full bg-[#c8ff4d] opacity-0 will-change-transform"
          />
        );
      })}

      {/* Football cursor */}
      <div
        ref={ballRef}
        className="fixed left-0 top-0 -ml-[13px] -mt-[13px] h-[26px] w-[26px] opacity-0 will-change-transform"
      >
        <div ref={spinRef} className="h-full w-full will-change-transform">
          <svg
            viewBox="0 0 32 32"
            className="h-full w-full drop-shadow-[0_0_8px_rgba(200,255,77,0.55)]"
          >
            <circle
              cx="16"
              cy="16"
              r="14.5"
              fill="#eef5ef"
              stroke="#c8ff4d"
              strokeWidth="1.6"
            />
            <polygon
              points="16,9.5 21.5,13.5 19.5,20 12.5,20 10.5,13.5"
              fill="#050b09"
            />
            <g stroke="#050b09" strokeWidth="1.5" strokeLinecap="round">
              <line x1="16" y1="9.5" x2="16" y2="2" />
              <line x1="21.5" y1="13.5" x2="29" y2="11" />
              <line x1="19.5" y1="20" x2="24.5" y2="27" />
              <line x1="12.5" y1="20" x2="7.5" y2="27" />
              <line x1="10.5" y1="13.5" x2="3" y2="11" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
