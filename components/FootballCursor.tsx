"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, summary, label, [role="button"], [data-cursor="grow"]';
const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

function FootballSvg() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-full w-full drop-shadow-[0_0_8px_rgba(200,255,77,0.4)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="fc-ball-grad" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#eef5ef" />
          <stop offset="86%" stopColor="#b5c2ba" />
          <stop offset="100%" stopColor="#697970" />
        </radialGradient>
        <clipPath id="fc-ball-clip">
          <circle cx="20" cy="20" r="18" />
        </clipPath>
      </defs>

      <circle
        cx="20"
        cy="20"
        r="18"
        fill="url(#fc-ball-grad)"
        stroke="#0b1410"
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />

      <g clipPath="url(#fc-ball-clip)">
        <g stroke="#1b2621" strokeWidth="1.4" strokeLinecap="round">
          <line x1="20" y1="13" x2="20" y2="3" />
          <line x1="26.8" y1="18" x2="36" y2="14.5" />
          <line x1="24.2" y1="26" x2="30.5" y2="34.5" />
          <line x1="15.8" y1="26" x2="9.5" y2="34.5" />
          <line x1="13.2" y1="18" x2="4" y2="14.5" />
        </g>

        <polygon
          points="20,13 26.8,18 24.2,26 15.8,26 13.2,18"
          fill="#0a120e"
        />
        <polygon points="15.5,2 24.5,2 23,6.5 20,4 17,6.5" fill="#0a120e" />
        <polygon points="36,12 39,18 35,21 33,17 34.5,13" fill="#0a120e" />
        <polygon points="4,12 1,18 5,21 7,17 5.5,13" fill="#0a120e" />
        <polygon points="31,31 35,34 29,38.5 25.5,35.5 27.5,32" fill="#0a120e" />
        <polygon points="9,31 5,34 11,38.5 14.5,35.5 12.5,32" fill="#0a120e" />
      </g>

      <ellipse
        cx="14"
        cy="11.5"
        rx="5.5"
        ry="3"
        fill="#ffffff"
        opacity="0.65"
        transform="rotate(-26 14 11.5)"
      />
    </svg>
  );
}

/**
 * Simple football cursor:
 * - No trail and no rolling motion on mouse move
 * - Only squash/bounce on click and slight grow over links/buttons
 * - Keeps normal text cursor in inputs and disables itself on touch screens
 */
export function FootballCursor() {
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    if (!canHover) return;

    const ball = ballRef.current;
    const spin = spinRef.current;
    if (!ball || !spin) return;

    const html = document.documentElement;
    html.classList.add("bmt-custom-cursor");

    const rotateTo = gsap.quickTo(spin, "rotation", {
      duration: 0.22,
      ease: "power2.out",
    });

    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 2;
    let rotation = 0;
    let visible = false;
    let isOverText = false;
    let isOverInteractive = false;

    gsap.set(ball, {
      x: lastX,
      y: lastY,
      opacity: 0,
    });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;

      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;

      // Track pointer directly and gently roll the ball as it moves
      gsap.set(ball, { x: e.clientX, y: e.clientY });
      if (dist > 0.5) {
        rotation += dist * 0.45;
        rotateTo(rotation);
      }

      const target = e.target as Element | null;
      const nextText = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      const nextInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (!visible || nextText !== isOverText) {
        visible = true;
        isOverText = nextText;
        gsap.set(ball, { opacity: nextText ? 0 : 1 });
      }

      if (nextInteractive !== isOverInteractive) {
        isOverInteractive = nextInteractive;
        gsap.to(ball, {
          scaleX: nextInteractive ? 1.24 : 1,
          scaleY: nextInteractive ? 1.24 : 1,
          duration: 0.16,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (isOverText) return;
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.42 : 1.22,
        scaleY: isOverInteractive ? 0.94 : 0.78,
        duration: 0.08,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const onUp = () => {
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.24 : 1,
        scaleY: isOverInteractive ? 1.24 : 1,
        duration: 0.22,
        ease: "back.out(2.4)",
        overwrite: "auto",
      });
    };

    const onLeave = () => {
      visible = false;
      gsap.set(ball, { opacity: 0 });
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
      <div
        ref={ballRef}
        className="fixed left-0 top-0 -ml-[15px] -mt-[15px] h-[30px] w-[30px] opacity-0 will-change-transform"
      >
        <div ref={spinRef} className="h-full w-full will-change-transform">
          <FootballSvg />
        </div>
      </div>
    </div>
  );
}
