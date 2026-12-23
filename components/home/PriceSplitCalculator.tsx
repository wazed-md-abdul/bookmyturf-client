"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/auth";

const QUICK_SPLITS = [
  { label: "5v5 (10)", count: 10 },
  { label: "6v6 (12)", count: 12 },
  { label: "7v7 (14)", count: 14 },
  { label: "With subs (16)", count: 16 },
] as const;

/**
 * Simple match-cost planner: hourly price divided by number of players.
 * Uses a real turf price when provided; otherwise defaults to a labelled Sample rate.
 */
export function PriceSplitCalculator({
  defaultPrice,
  isSamplePrice,
}: {
  defaultPrice: number;
  isSamplePrice: boolean;
}) {
  const [price, setPrice] = useState(defaultPrice || 1200);
  const [players, setPlayers] = useState(10);

  const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
  const safePlayers = Math.max(2, Math.min(22, players));
  const perPlayer = Math.ceil(safePrice / safePlayers);

  return (
    <div className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8 flex flex-col justify-between gap-6">
      <div>
        <span className="inline-block rounded-md border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fff4cf] mb-2">
          {isSamplePrice ? "Sample rate · Planner" : "Live rate · Planner"}
        </span>
        <h2 className="!text-3xl !mb-2">Price split calculator</h2>
        <p className="!mt-0 text-sm text-[#8da397]">
          Estimate each player&apos;s share before booking. (One captain pays the booking online.)
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <label
            htmlFor="split-price"
            className="flex justify-between text-xs font-semibold uppercase tracking-wider text-[#8da397] mb-2"
          >
            <span>Hourly turf price (৳)</span>
            <span className="text-[#eef5ef]">{formatMoney(safePrice)}</span>
          </label>
          <input
            id="split-price"
            type="number"
            min={0}
            max={50000}
            step={100}
            value={safePrice}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="split-players"
            className="flex justify-between text-xs font-semibold uppercase tracking-wider text-[#8da397] mb-2"
          >
            <span>Players splitting</span>
            <span className="text-[#c8ff4d]">{safePlayers} players</span>
          </label>
          <input
            id="split-players"
            type="range"
            min={4}
            max={22}
            value={safePlayers}
            onChange={(e) => setPlayers(Number(e.target.value))}
            className="w-full accent-[#c8ff4d] cursor-pointer"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_SPLITS.map((preset) => (
              <button
                key={preset.count}
                type="button"
                aria-pressed={safePlayers === preset.count}
                onClick={() => setPlayers(preset.count)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  safePlayers === preset.count
                    ? "border-[#c8ff4d] bg-[#c8ff4d]/15 text-[#c8ff4d]"
                    : "border-[#1d2f27] bg-[#050b09] text-[#8da397] hover:text-[#eef5ef]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scoreboard output */}
      <div className="rounded-2xl border border-[#c8ff4d]/35 bg-[#050b09] p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8da397]">
            Per player
          </p>
          <p className="scoreboard-num text-5xl text-[#c8ff4d] leading-none mt-1">
            {formatMoney(perPlayer)}
          </p>
        </div>
        <div className="text-right text-xs text-[#8da397] space-y-1">
          <p className="!mt-0">Total: {formatMoney(safePrice)}</p>
          <p className="!mt-0">Split by {safePlayers}</p>
        </div>
      </div>
    </div>
  );
}
