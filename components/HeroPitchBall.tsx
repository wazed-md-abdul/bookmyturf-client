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
  const goToBottom = from.y < 0.5;
  for (let i = 0; i < 12; i++) {
    const x = randomRange(0.16, 0.84);
    const y = goToBottom ? randomRange(0.64, 0.88) : randomRange(0.12, 0.36);
    if (Math.hypot(x - from.x, y - from.y) >= 0.42) {
      return { x, y };
    }
  }
  return { x: randomRange(0.2, 0.8), y: goToBottom ? 0.82 : 0.18 };
}

/**
 * Hero pitch flying football using:
 * - dt-accumulated progress (clamped dt <= 0.05s) so it NEVER skips or teleports
 * - pure translate3d() pixel transforms (no left/top layout thrashing)
 * - safe capped Z height so perspective never clips the ball mid-flight
 */
export function HeroPitchBall() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const ball = ballRef.current;
    const spin = spinRef.current;
    const shadow = shadowRef.current;
    const ripple = rippleRef.current;
    if (!layer || !ball || !spin || !shadow || !ripple) return;

    let start: Vec2 = { x: 0.5, y: 0.14 };
    let end: Vec2 = pickNextTarget(start);
    let durationSec = randomRange(1.05, 1.55);
    let peakHeight = randomRange(62, 108);
    let progress = 0;
    let rippleProgress = 1;
    let ripplePos: Vec2 = { ...start };
    let angle = 0;
    let lastNow = performance.now();
    let rafId = 0;

    // Cache layer dimensions (updated on resize) to avoid reading layout every frame
    let width = layer.clientWidth || 360;
    let height = layer.clientHeight || 540;
    const updateSize = () => {
      if (layer.clientWidth > 0 && layer.clientHeight > 0) {
        width = layer.clientWidth;
        height = layer.clientHeight;
      }
    };
    const ro = new ResizeObserver(updateSize);
    ro.observe(layer);

    const tick = (now: number) => {
      // Clamp dt so tab switches / slow frames never teleport the ball
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      progress += dt / durationSec;

      if (progress >= 1) {
        // Trigger landing ripple at exact end point and smoothly launch next kick
        ripplePos = { ...end };
        rippleProgress = 0;
        start = { ...end };
        end = pickNextTarget(start);
        durationSec = randomRange(1.05, 1.55);
        peakHeight = randomRange(62, 108);
        progress = 0;
      }

      const t = progress;
      // Smooth ease-in-out horizontal pass motion
      const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const nx = start.x + (end.x - start.x) * easedT;
      const ny = start.y + (end.y - start.y) * easedT;

      const px = nx * width;
      const py = ny * height;

      // Parabolic air arc (0 at kickoff & landing, 1 at peak)
      const arc = 4 * t * (1 - t);
      const z = 12 + arc * peakHeight;
      const scale = 0.9 + arc * 0.36;

      angle = (angle + dt * 290) % 360;

      // Pure translate3d — GPU accelerated, zero teleport, zero camera clipping
      ball.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${z.toFixed(1)}px) translate(-50%, -50%) rotateZ(42deg) rotateX(-56deg) scale(${scale.toFixed(3)})`;
      spin.style.transform = `rotate(${angle.toFixed(1)}deg)`;

      // Ground shadow locked straight beneath the ball on the turf
      shadow.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 2px) translate(-50%, -50%) scale(${(0.86 + arc * 0.78).toFixed(3)})`;
      shadow.style.opacity = (0.78 - arc * 0.48).toFixed(3);

      // Subtle landing ring expanding & fading smoothly
      if (rippleProgress < 1) {
        rippleProgress = Math.min(1, rippleProgress + dt / 0.6);
        const rx = ripplePos.x * width;
        const ry = ripplePos.y * height;
        ripple.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 2px) translate(-50%, -50%) scale(${(0.28 + rippleProgress * 1.45).toFixed(3)})`;
        ripple.style.opacity = (0.85 * (1 - rippleProgress)).toFixed(3);
      } else {
        ripple.style.opacity = "0";
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={layerRef}
      className="pointer-events-none absolute inset-0"
      style={{ transformStyle: "preserve-3d" }}
      aria-hidden="true"
    >
      <style>{`
        .bmt-hero-ball-pos {
          position: absolute;
          left: 0;
          top: 0;
          width: 32px;
          height: 32px;
          border-radius: 9999px;
          backface-visibility: visible;
          will-change: transform;
          transform-style: preserve-3d;
          box-shadow:
            0 0 12px rgba(255, 255, 255, 0.95),
            0 0 26px rgba(255, 255, 255, 0.5);
        }

        .bmt-hero-ball-spin {
          width: 100%;
          height: 100%;
          will-change: transform;
        }

        .bmt-hero-shadow {
          position: absolute;
          left: 0;
          top: 0;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          background: radial-gradient(
            circle,
            rgba(2, 8, 5, 0.85) 0%,
            rgba(2, 8, 5, 0.4) 40%,
            rgba(2, 8, 5, 0) 72%
          );
          will-change: transform, opacity;
        }

        .bmt-hero-ripple {
          position: absolute;
          left: 0;
          top: 0;
          width: 44px;
          height: 44px;
          border-radius: 9999px;
          border: 2px solid #ffffff;
          opacity: 0;
          will-change: transform, opacity;
        }
      `}</style>

      {/* Landing ripple */}
      <div ref={rippleRef} className="bmt-hero-ripple" />

      {/* Ground shadow directly under the flying ball */}
      <div ref={shadowRef} className="bmt-hero-shadow" />

      {/* Bright highlighted pure-white football with crisp black panels */}
      <div ref={ballRef} className="bmt-hero-ball-pos">
        <div ref={spinRef} className="bmt-hero-ball-spin">
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <defs>
              <radialGradient id="hp-white" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="70%" stopColor="#ffffff" />
                <stop offset="92%" stopColor="#e8efeb" />
                <stop offset="100%" stopColor="#c7d3cc" />
              </radialGradient>
              <clipPath id="hp-clip">
                <circle cx="20" cy="20" r="19" />
              </clipPath>
            </defs>

            <circle cx="20" cy="20" r="19" fill="url(#hp-white)" />

            <g clipPath="url(#hp-clip)">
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
    </div>
  );
}
