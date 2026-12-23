"use client";

import Link from "next/link";
import { useState } from "react";

interface PitchFormat {
  id: "5-a-side" | "6-a-side" | "7-a-side";
  label: string;
  squad: string;
  totalPlayers: number;
  typicalSize: string;
  tempo: string;
  bestFor: string;
  dots: Array<[number, number, "a" | "b"]>;
}

const FORMATS: readonly PitchFormat[] = [
  {
    id: "5-a-side",
    label: "5-a-side",
    squad: "5 vs 5",
    totalPlayers: 10,
    typicalSize: "30m × 20m (approx.)",
    tempo: "Fast & nonstop touches",
    bestFor: "Quick after-work games and tight passing drills.",
    dots: [
      [10, 50, "a"],
      [28, 30, "a"],
      [28, 70, "a"],
      [42, 38, "a"],
      [42, 62, "a"],
      [90, 50, "b"],
      [72, 30, "b"],
      [72, 70, "b"],
      [58, 38, "b"],
      [58, 62, "b"],
    ],
  },
  {
    id: "6-a-side",
    label: "6-a-side",
    squad: "6 vs 6",
    totalPlayers: 12,
    typicalSize: "40m × 25m (approx.)",
    tempo: "Balanced attack & defense",
    bestFor: "Groups who want extra width without a full squad.",
    dots: [
      [10, 50, "a"],
      [25, 28, "a"],
      [25, 72, "a"],
      [38, 50, "a"],
      [46, 26, "a"],
      [46, 74, "a"],
      [90, 50, "b"],
      [75, 28, "b"],
      [75, 72, "b"],
      [62, 50, "b"],
      [54, 26, "b"],
      [54, 74, "b"],
    ],
  },
  {
    id: "7-a-side",
    label: "7-a-side",
    squad: "7 vs 7",
    totalPlayers: 14,
    typicalSize: "55m × 35m (approx.)",
    tempo: "Tactical & spacious",
    bestFor: "Office leagues, weekend friendlies, and big squads.",
    dots: [
      [9, 50, "a"],
      [24, 24, "a"],
      [24, 76, "a"],
      [35, 36, "a"],
      [35, 64, "a"],
      [46, 22, "a"],
      [46, 52, "a"],
      [91, 50, "b"],
      [76, 24, "b"],
      [76, 76, "b"],
      [65, 36, "b"],
      [65, 64, "b"],
      [54, 78, "b"],
      [54, 48, "b"],
    ],
  },
];

/**
 * Interactive pitch format switcher showing typical player count and pitch layout.
 */
export function PitchSizePicker() {
  const [selectedId, setSelectedId] = useState<PitchFormat["id"]>("5-a-side");
  const current = FORMATS.find((f) => f.id === selectedId) ?? FORMATS[0]!;

  return (
    <div className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-block rounded-md border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fff4cf] mb-2">
            Sample layout guide
          </span>
          <h2 className="!mb-0">Choose your pitch size</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {FORMATS.map((fmt) => {
            const active = fmt.id === current.id;
            return (
              <button
                key={fmt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(fmt.id)}
                className={`rounded-full px-5 py-2 text-sm font-semibold border transition cursor-pointer ${
                  active
                    ? "border-[#c8ff4d] bg-[#c8ff4d] text-[#081200]"
                    : "border-[#1d2f27] bg-[#050b09] text-[#eef5ef] hover:border-[#c8ff4d]/60"
                }`}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
        {/* Inline SVG pitch layout */}
        <div className="lg:col-span-3 rounded-2xl border border-[#1d2f27] bg-[#07150e] p-4">
          <svg viewBox="0 0 100 60" className="w-full h-auto" role="img" aria-label={`${current.label} sample pitch layout`}>
            <defs>
              <pattern id="picker-stripes" width="12.5" height="60" patternUnits="userSpaceOnUse">
                <rect width="6.25" height="60" fill="#0f3d25" />
                <rect x="6.25" width="6.25" height="60" fill="#0c331f" />
              </pattern>
            </defs>
            <rect width="100" height="60" rx="2" fill="url(#picker-stripes)" />
            <g fill="none" stroke="#eef5ef" strokeOpacity="0.45" strokeWidth="0.6">
              <rect x="3" y="3" width="94" height="54" rx="1" />
              <line x1="50" y1="3" x2="50" y2="57" />
              <circle cx="50" cy="30" r="8" />
              <rect x="3" y="16" width="12" height="28" />
              <rect x="85" y="16" width="12" height="28" />
            </g>
            {current.dots.map(([x, y, team], idx) => (
              <g key={`${current.id}-${idx}`}>
                <circle
                  cx={x}
                  cy={(y / 100) * 54 + 3}
                  r="2.4"
                  fill={team === "a" ? "#c8ff4d" : "#fff4cf"}
                  stroke="#050b09"
                  strokeWidth="0.6"
                />
              </g>
            ))}
          </svg>
        </div>

        {/* Format specs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#1d2f27] bg-[#050b09] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#8da397]">Match</p>
              <p className="scoreboard-num text-3xl text-[#c8ff4d] mt-1">{current.squad}</p>
            </div>
            <div className="rounded-xl border border-[#1d2f27] bg-[#050b09] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#8da397]">Players</p>
              <p className="scoreboard-num text-3xl text-[#fff4cf] mt-1">{current.totalPlayers}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="!mt-0 text-[#eef5ef]">
              <span className="text-[#8da397]">Typical size:</span> {current.typicalSize}
            </p>
            <p className="!mt-0 text-[#eef5ef]">
              <span className="text-[#8da397]">Tempo:</span> {current.tempo}
            </p>
            <p className="!mt-0 text-[#8da397]">{current.bestFor}</p>
          </div>

          <Link
            href={`/turfs?size=${encodeURIComponent(current.id)}`}
            className="btn !px-6 !py-3"
          >
            Browse {current.label} turfs
          </Link>
        </div>
      </div>
    </div>
  );
}
