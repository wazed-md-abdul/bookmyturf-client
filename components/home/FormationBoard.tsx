"use client";

import { useRef, useState, type PointerEvent } from "react";

interface PlayerToken {
  id: number;
  label: string;
  x: number;
  y: number;
}

const PRESETS: Record<"5v5" | "6v6" | "7v7", PlayerToken[]> = {
  "5v5": [
    { id: 1, label: "GK", x: 14, y: 50 },
    { id: 2, label: "DEF", x: 36, y: 30 },
    { id: 3, label: "DEF", x: 36, y: 70 },
    { id: 4, label: "MID", x: 60, y: 50 },
    { id: 5, label: "FWD", x: 82, y: 50 },
  ],
  "6v6": [
    { id: 1, label: "GK", x: 14, y: 50 },
    { id: 2, label: "LB", x: 35, y: 26 },
    { id: 3, label: "RB", x: 35, y: 74 },
    { id: 4, label: "CM", x: 56, y: 50 },
    { id: 5, label: "LW", x: 78, y: 28 },
    { id: 6, label: "RW", x: 78, y: 72 },
  ],
  "7v7": [
    { id: 1, label: "GK", x: 13, y: 50 },
    { id: 2, label: "LB", x: 33, y: 24 },
    { id: 3, label: "RB", x: 33, y: 76 },
    { id: 4, label: "CM", x: 52, y: 36 },
    { id: 5, label: "CM", x: 52, y: 64 },
    { id: 6, label: "LW", x: 76, y: 26 },
    { id: 7, label: "ST", x: 84, y: 54 },
  ],
};

function clonePreset(preset: "5v5" | "6v6" | "7v7"): PlayerToken[] {
  return PRESETS[preset].map((p) => ({ ...p }));
}

/**
 * Interactive tactical formation board using pure pointer events (no extra library).
 */
export function FormationBoard() {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<"5v5" | "6v6" | "7v7">("5v5");
  const [players, setPlayers] = useState<PlayerToken[]>(() => clonePreset("5v5"));
  const [draggingId, setDraggingId] = useState<number | null>(null);

  function selectPreset(next: "5v5" | "6v6" | "7v7") {
    setPreset(next);
    setPlayers(clonePreset(next));
  }

  function updatePosition(id: number, e: PointerEvent<HTMLElement>) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.min(94, Math.max(6, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(90, Math.max(10, ((e.clientY - rect.top) / rect.height) * 100));
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, x, y } : p))
    );
  }

  return (
    <div className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-block rounded-md border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fff4cf] mb-2">
            Interactive · Sample board
          </span>
          <h2 className="!text-3xl !mb-0">Formation board</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["5v5", "6v6", "7v7"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={preset === key}
              onClick={() => selectPreset(key)}
              className={`rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                preset === key
                  ? "border-[#c8ff4d] bg-[#c8ff4d] text-[#081200]"
                  : "border-[#1d2f27] bg-[#050b09] text-[#8da397] hover:text-[#eef5ef]"
              }`}
            >
              {key}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPlayers(clonePreset(preset))}
            className="rounded-full border border-[#1d2f27] bg-[#050b09] px-4 py-1.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d]/60 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <p className="!mt-0 text-sm text-[#8da397]">
        Drag any player marker around the pitch to sketch your lineup before kickoff.
      </p>

      {/* Pitch surface */}
      <div
        ref={boardRef}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#eef5ef]/25 select-none touch-none"
        style={{
          background:
            "repeating-linear-gradient(90deg, #0f3d25 0 10%, #0b301d 10% 20%)",
        }}
      >
        {/* Crisp SVG pitch markings */}
        <svg
          viewBox="0 0 100 62"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g fill="none" stroke="#eef5ef" strokeOpacity="0.4" strokeWidth="0.6">
            <rect x="2" y="2" width="96" height="58" rx="1" />
            <line x1="50" y1="2" x2="50" y2="60" />
            <circle cx="50" cy="31" r="8" />
            <rect x="2" y="16" width="13" height="30" />
            <rect x="85" y="16" width="13" height="30" />
          </g>
        </svg>

        {players.map((player) => {
          const isDragging = draggingId === player.id;
          return (
            <button
              key={player.id}
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDraggingId(player.id);
              }}
              onPointerMove={(e) => {
                if (draggingId === player.id) updatePosition(player.id, e);
              }}
              onPointerUp={() => setDraggingId(null)}
              onPointerCancel={() => setDraggingId(null)}
              style={{
                left: `${player.x}%`,
                top: `${player.y}%`,
                transform: "translate(-50%, -50%)",
              }}
              aria-label={`Drag ${player.label} player`}
              className={`absolute flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 text-[11px] font-extrabold tracking-tight shadow-[0_6px_18px_rgba(0,0,0,0.55)] cursor-grab active:cursor-grabbing ${
                player.label === "GK"
                  ? "bg-[#fff4cf] border-[#171300] text-[#171300]"
                  : "bg-[#c8ff4d] border-[#050b09] text-[#081200]"
              } ${isDragging ? "scale-115 z-20 ring-4 ring-[#c8ff4d]/35" : "z-10"}`}
            >
              {player.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
