"use client";

import { useEffect, useRef } from "react";

interface Vec2 {
  x: number;
  y: number;
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Pick a fresh landing point on the pitch far enough away from the previous spot
 * so every kick feels like a real pass/cross/long ball.
 */
function pickNextTarget(from: Vec2): Vec2 {
  const preferOppositeHalf = from.y < 50;
  for (let i = 0; i < 12; i++) {
    const x = randomRange(14, 86);
    const y = preferOppositeHalf ? randomRange(62, 90) : randomRange(10, 38);
    const dist = Math.hypot(x - from.x, y - from.y);
    if (dist >= 42) {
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
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<SVGLineElement | null>(null);

  useEffect(() => {
    const ball = ballRef.current;
    const shadow = shadowRef.current;
    const ripple = rippleRef.current;
    const trail = trailRef.current;
    if (!ball || !shadow || !ripple || !trail) return;

    let start: Vec2 = { x: 50, y: 12 };
    let end: Vec2 = pickNextTarget(start);
    let durationMs = randomRange(950, 1450);
    let peakHeight = randomRange(75, 190);
    let kickStartTime = performance.now();
    let rippleStartTime = kickStartTime;
    let ripplePos: Vec2 = { ...start };
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - kickStartTime;
      const t = Math.min(1, elapsed / durationMs);

      // Smooth ease-in-out horizontal travel so kicks have natural acceleration
      const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = start.x + (end.x - start.x) * easedT;
      const y = start.y + (end.y - start.y) * easedT;

      // Parabolic air height: 0 at kick/land, peakHeight at midpoint
      const arc = 4 * t * (1 - t);
      const z = 14 + arc * peakHeight;
      const scale = 0.88 + arc * 0.44;

      // Billboarded pure-white 3D sphere soaring above the tilted pitch
      ball.style.left = `${x}%`;
      ball.style.top = `${y}%`;
      ball.style.transform = `translate(-50%, -50%) translateZ(${z.toFixed(1)}px) rotateZ(calc(42deg - var(--tilt, 0deg))) rotateX(-56deg) scale(${scale.toFixed(3)})`;

      // Shadow stays glued to the grass directly beneath (x, y)
      const shadowScale = 0.9 + arc * 0.95;
      const shadowOpacity = 0.82 - arc * 0.56;
      const shadowBlur = 1.5 + arc * 8.5;
      shadow.style.left = `${x}%`;
      shadow.style.top = `${y}%`;
      shadow.style.transform = `translate(-50%, -50%) translateZ(2px) scale(${shadowScale.toFixed(3)})`;
      shadow.style.opacity = shadowOpacity.toFixed(3);
      shadow.style.filter = `blur(${shadowBlur.toFixed(1)}px)`;

      // Subtle grass pass line pointing from the last kick to the current target
      trail.setAttribute("x1", start.x.toFixed(2));
      trail.setAttribute("y1", start.y.toFixed(2));
      trail.setAttribute("x2", end.x.toFixed(2));
      trail.setAttribute("y2", end.y.toFixed(2));
      trail.style.opacity = (0.35 * (1 - t * 0.65)).toFixed(3);

      // Expand & fade the kick impact ripple at the last strike spot
      const rippleAge = (now - rippleStartTime) / 680;
      if (rippleAge < 1) {
        ripple.style.left = `${ripplePos.x}%`;
        ripple.style.top = `${ripplePos.y}%`;
        ripple.style.transform = `translate(-50%, -50%) translateZ(2px) scale(${(0.28 + rippleAge * 1.65).toFixed(3)})`;
        ripple.style.opacity = (0.9 * (1 - rippleAge)).toFixed(3);
      } else {
        ripple.style.opacity = "0";
      }

      // Immediately launch the next random kick on landing
      if (t >= 1) {
        ripplePos = { ...end };
        rippleStartTime = now;
        start = { ...end };
        end = pickNextTarget(start);
        durationMs = randomRange(950, 1450);
        peakHeight = randomRange(75, 190);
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
        .bmt-white-ball {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          pointer-events: none;
          will-change: left, top, transform;
          background: radial-gradient(
            circle at 34% 30%,
            #ffffff 0%,
            #ffffff 58%,
            #e8efeb 82%,
            #cfd9d3 100%
          );
          box-shadow:
            0 0 18px rgba(255, 255, 255, 0.72),
            0 0 38px rgba(255, 255, 255, 0.28),
            inset -3px -4px 8px rgba(105, 125, 114, 0.35),
            inset 2px 3px 6px rgba(255, 255, 255, 0.95);
        }

        .bmt-ball-shadow-rand {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          background: radial-gradient(
            circle,
            rgba(2, 8, 5, 0.95) 0%,
            rgba(2, 8, 5, 0.45) 48%,
            transparent 74%
          );
          pointer-events: none;
          will-change: left, top, transform, opacity, filter;
        }

        .bmt-kick-ripple-rand {
          position: absolute;
          left: 50%;
          top: 12%;
          width: 46px;
          height: 46px;
          border-radius: 9999px;
          border: 2px solid #c8ff4d;
          box-shadow: 0 0 16px rgba(200, 255, 77, 0.6);
          pointer-events: none;
          opacity: 0;
          will-change: left, top, transform, opacity;
        }
      `}</style>

      {/* Dynamic grass line showing the current random kick vector */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ transform: "translateZ(1px)" }}
        aria-hidden="true"
      >
        <line
          ref={trailRef}
          x1="50"
          y1="12"
          x2="50"
          y2="88"
          stroke="#c8ff4d"
          strokeWidth="0.6"
          strokeDasharray="2.5 3"
          strokeLinecap="round"
          opacity="0.25"
        />
      </svg>

      {/* Impact ring at each random kick spot */}
      <div ref={rippleRef} className="bmt-kick-ripple-rand" aria-hidden="true" />

      {/* Ground shadow directly beneath the flying ball */}
      <div ref={shadowRef} className="bmt-ball-shadow-rand" aria-hidden="true" />

      {/* Clean, bright 3D pure-white glowing football */}
      <div ref={ballRef} className="bmt-white-ball" aria-hidden="true" />
    </>
  );
}
