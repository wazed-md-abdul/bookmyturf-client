"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";

const TRAIL_LIFETIME_MS = 230;
const INTERACTIVE_SELECTOR =
  'a, button, summary, label, [role="button"], [data-cursor="grow"]';
const TEXT_INPUT_SELECTOR =
  'input, textarea, select, [contenteditable="true"]';

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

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

        {/* Center black pentagon */}
        <polygon
          points="20,13 26.8,18 24.2,26 15.8,26 13.2,18"
          fill="#0a120e"
        />

        {/* Surrounding wrapped pentagons */}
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
 * Football mouse cursor with:
 * - snappy gsap.quickTo follow & distance-based rolling spin
 * - smooth canvas motion-blur ribbon tracing exact past positions (no grain, no axis bar)
 * - click squash & hover grow over links/buttons
 * - pointer-events: none, keeps normal text cursor in inputs, disabled on touch screens
 */
export function FootballCursor() {
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    if (!canHover) return;

    const ball = ballRef.current;
    const spin = spinRef.current;
    const canvas = canvasRef.current;
    if (!ball || !spin || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const html = document.documentElement;
    html.classList.add("bmt-custom-cursor");

    const xTo = gsap.quickTo(ball, "x", { duration: 0.08, ease: "power3.out" });
    const yTo = gsap.quickTo(ball, "y", { duration: 0.08, ease: "power3.out" });

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let lastX = width / 2;
    let lastY = height / 2;
    let rotation = 0;
    let visible = false;
    let isOverText = false;
    let isOverInteractive = false;
    let rafId = 0;
    let hadTrail = false;
    const trail: TrailPoint[] = [];

    gsap.set(ball, { x: lastX, y: lastY, opacity: 0 });

    const updateVisibility = () => {
      const show = visible && !isOverText;
      gsap.to(ball, {
        opacity: show ? 1 : 0,
        duration: 0.12,
        overwrite: "auto",
      });
    };

    // Draw only while trail points exist (zero CPU work when mouse is idle)
    const renderTrail = (now: number) => {
      while (trail.length > 0 && now - trail[0]!.t > TRAIL_LIFETIME_MS) {
        trail.shift();
      }

      if (trail.length === 0) {
        if (hadTrail) {
          ctx.clearRect(0, 0, width, height);
          hadTrail = false;
        }
        rafId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      hadTrail = true;

      if (visible && !isOverText && trail.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1]!;
          const curr = trail[i]!;
          const age = (now - curr.t) / TRAIL_LIFETIME_MS;
          const life = Math.max(0, 1 - age);
          const eased = life * life;

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(200, 255, 77, ${(eased * 0.18).toFixed(4)})`;
          ctx.lineWidth = Math.max(1, 28 * eased);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(238, 245, 239, ${(eased * 0.24).toFixed(4)})`;
          ctx.lineWidth = Math.max(1, 18 * eased);
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(renderTrail);
    };

    const scheduleTrail = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(renderTrail);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      if (dist > 0.5) {
        trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
        if (trail.length > 32) trail.shift();
        scheduleTrail();
      }

      // Roll the football based on distance moved
      rotation += dist * 1.05;
      gsap.set(spin, { rotation });

      xTo(e.clientX);
      yTo(e.clientY);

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
          scaleX: nextInteractive ? 1.28 : 1,
          scaleY: nextInteractive ? 1.28 : 1,
          duration: 0.18,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (isOverText) return;
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.44 : 1.22,
        scaleY: isOverInteractive ? 0.96 : 0.78,
        duration: 0.09,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const onUp = () => {
      gsap.to(ball, {
        scaleX: isOverInteractive ? 1.28 : 1,
        scaleY: isOverInteractive ? 1.28 : 1,
        duration: 0.22,
        ease: "back.out(2.2)",
        overwrite: "auto",
      });
    };

    const onLeave = () => {
      visible = false;
      trail.length = 0;
      updateVisibility();
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      html.classList.remove("bmt-custom-cursor");
      window.removeEventListener("resize", resize);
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
      {/* Silky grain-free canvas trail following exact past cursor positions */}
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" />

      {/* Crisp rolling 3D football cursor */}
      <div
        ref={ballRef}
        className="fixed left-0 top-0 -ml-[16px] -mt-[16px] h-[32px] w-[32px] opacity-0 will-change-transform"
      >
        <div ref={spinRef} className="h-full w-full will-change-transform">
          <FootballSvg />
        </div>
      </div>
    </div>
  );
}
