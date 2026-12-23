"use client";

import { useEffect, useRef } from "react";

interface Vec2 {
  x: number;
  y: number;
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickNextTarget(from: Vec2): Vec2 {
  const preferOppositeHalf = from.y < 50;
  for (let i = 0; i < 12; i++) {
    const x = randomRange(14, 86);
    const y = preferOppositeHalf ? randomRange(62, 90) : randomRange(10, 38);
    if (Math.hypot(x - from.x, y - from.y) >= 42) {
      return { x, y };
    }
  }
  return {
    x: randomRange(18, 82),
    y: preferOppositeHalf ? 84 : 16,
  };
}

export function HeroPitchBall() {
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ball = ballRef.current;
    const spin = spinRef.current;
    const shadow = shadowRef.current;
    const ripple = rippleRef.current;
    if (!ball || !spin || !shadow || !ripple) return;

    let start: Vec2 = { x: 50, y: 12 };
    let end: Vec2 = pickNextTarget(start);
    let durationMs = randomRange(950, 1450);
    let peakHeight = randomRange(80, 180);
    let kickStartTime = performance.now();
    let rippleStartTime = kickStartTime;
    let ripplePos: Vec2 = { ...start };
    let angle = 0;
    let lastNow = kickStartTime;
    let rafId = 0;

    // GPU-only animation loop: transform & opacity only (no filter: blur repaints)
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const elapsed = now - kickStartTime;
      const t = Math.min(1, elapsed / durationMs);

      const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = start.x + (end.x - start.x) * easedT;
      const y = start.y + (end.y - start.y) * easedT;

      const arc = 4 * t * (1 - t);
      const z = 14 + arc * peakHeight;
      const scale = 0.92 + arc * 0.44;

      angle = (angle + dt * 280) % 360;

      ball.style.transform = `translate(-50%, -50%) translate3d(0, 0, ${z.toFixed(1)}px) rotateZ(calc(42deg - var(--tilt, 0deg))) rotateX(-56deg) scale(${scale.toFixed(3)})`;
      ball.style.left = `${x.toFixed(2)}%`;
      ball.style.top = `${y.toFixed(2)}%`;
      spin.style.transform = `rotate(${angle.toFixed(1)}deg)`;

      // Pre-softened radial gradient shadow: scale & opacity only (zero lag!)
      shadow.style.left = `${x.toFixed(2)}%`;
      shadow.style.top = `${y.toFixed(2)}%`;
      shadow.style.transform = `translate(-50%, -50%) translateZ(2px) scale(${(0.9 + arc * 0.95).toFixed(3)})`;
      shadow.style.opacity = (0.78 - arc * 0.5).toFixed(3);

      const rippleAge = (now - rippleStartTime) / 620;
      if (rippleAge < 1) {
        ripple.style.left = `${ripplePos.x.toFixed(2)}%`;
        ripple.style.top = `${ripplePos.y.toFixed(2)}%`;
        ripple.style.transform = `translate(-50%, -50%) translateZ(2px) scale(${(0.28 + rippleAge * 1.55).toFixed(3)})`;
        ripple.style.opacity = (0.85 * (1 - rippleAge)).toFixed(3);
      } else {
        ripple.style.opacity = "0";
      }

      if (t >= 1) {
        ripplePos = { ...end };
        rippleStartTime = now;
        start = { ...end };
        end = pickNextTarget(start);
        durationMs = randomRange(950, 1450);
        peakHeight = randomRange(80, 180);
        kickStartTime = now;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <>
      <style>{`
        .bmt-hero-ball-wrap {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 32px;
          height: 32px;
          border-radius: 9999px;
          pointer-events: none;
          will-change: transform, left, top;
          box-shadow:
            0 0 12px rgba(255, 255, 255, 0.95),
            0 0 28px rgba(255, 255, 255, 0.55);
        }

        .bmt-hero-ball-spin {
          width: 100%;
          height: 100%;
          will-change: transform;
        }

        /* Pre-blurred radial gradient shadow — zero per-frame CSS blur() cost */
        .bmt-ball-shadow-opt {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          background: radial-gradient(
            circle,
            rgba(2, 8, 5, 0.85) 0%,
            rgba(2, 8, 5, 0.42) 38%,
            rgba(2, 8, 5, 0) 72%
          );
          pointer-events: none;
          will-change: transform, opacity, left, top;
        }

        .bmt-kick-ripple-opt {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 44px;
          height: 44px;
          border-radius: 9999px;
          border: 2px solid #ffffff;
          pointer-events: none;
          opacity: 0;
          will-change: transform, opacity, left, top;
        }
      `}</style>

      {/* Landing ripple only — no direction line */}
      <div ref={rippleRef} className="bmt-kick-ripple-opt" aria-hidden="true" />

      {/* Ground shadow directly beneath the flying ball */}
      <div ref={shadowRef} className="bmt-ball-shadow-opt" aria-hidden="true" />

      {/* Bright highlighted pure-white football with crisp black stripes/panels */}
      <div ref={ballRef} className="bmt-hero-ball-wrap" aria-hidden="true">
        <div ref={spinRef} className="bmt-hero-ball-spin">
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <defs>
              <radialGradient id="hp-white" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="68%" stopColor="#ffffff" />
                <stop offset="92%" stopColor="#e8efeb" />
                <stop offset="100%" stopColor="#c7d3cc" />
              </radialGradient>
              <clipPath id="hp-clip">
                <circle cx="20" cy="20" r="19" />
              </clipPath>
            </defs>

            <circle cx="20" cy="20" r="19" fill="url(#hp-white)" />

            <g clipPath="url(#hp-clip)">
              {/* Crisp black classic football seams & panels */}
              <g stroke="#08110c" strokeWidth="1.5" strokeLinecap="round">
                <line x1="20" y1="13" x2="20" y2="2" />
                <line x1="26.6" y1="18" x2="37" y2="14.5" />
                <line x1="24.2" y1="25.8" x2="31" y2="35.5" />
                <line x1="15.8" y1="25.8" x2="9" y2="35.5" />
                <line x1="13.4" y1="18" x2="3" y2="14.5" />
              </g>
              <polygon
                points="20,13 26.6,18 24.2,25.8 15.8,25.8 13.4,18"
                fill="#07100b"
              />
              <polygon points="15.5,1 24.5,1 23,5.5 20,3.5 17,5.5" fill="#07100b" />
              <polygon points="37,12 40,18 35.5,21 33.5,17 35,13" fill="#07100b" />
              <polygon points="3,12 0,18 4.5,21 6.5,17 5,13" fill="#07100b" />
              <polygon points="31.5,31.5 35,34.5 29,39 26,36 28,32.5" fill="#07100b" />
              <polygon points="8.5,31.5 5,34.5 11,39 14,36 12,32.5" fill="#07100b" />
            </g>

            {/* Bright top highlight */}
            <ellipse
              cx="14"
              cy="11"
              rx="5.5"
              ry="3"
              fill="#ffffff"
              opacity="0.7"
              transform="rotate(-24 14 11)"
            />
          </svg>
        </div>
      </div>
    </>
  );
}
