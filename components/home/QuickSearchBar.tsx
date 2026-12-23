"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Home "Find your turf" bar.
 * Sends area to /turfs directly, and carries date/hour as query hints for turf detail pages.
 */
export function QuickSearchBar({ areas }: { areas: string[] }) {
  const router = useRouter();
  const [area, setArea] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    const today = getTodayDateString();
    setMinDate(today);
    setDate(today);
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (area.trim()) params.set("area", area.trim());
    if (date) params.set("date", date);
    if (hour) params.set("hour", hour);
    const qs = params.toString();
    router.push(qs ? `/turfs?${qs}` : "/turfs");
  }

  return (
    <section className="wrap mb-16" aria-label="Find your turf">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#c8ff4d]/25 bg-[#0c1713]/90 p-5 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.45)] stadium-grid"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
              Quick Kickoff
            </p>
            <h2
              className="!text-2xl sm:!text-3xl !mb-0 text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              Find your turf
            </h2>
          </div>
          <p className="!mt-0 text-xs text-[#8da397]">
            Area filters the list; date &amp; time carry into the turf page.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="qs-area"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#8da397] mb-1.5"
            >
              Area
            </label>
            <input
              id="qs-area"
              list="bmt-area-options"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Any area (e.g. Mirpur)"
              className="w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
            />
            {areas.length > 0 && (
              <datalist id="bmt-area-options">
                {areas.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            )}
          </div>

          <div>
            <label
              htmlFor="qs-date"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#8da397] mb-1.5"
            >
              Date
            </label>
            <input
              id="qs-date"
              type="date"
              min={minDate || undefined}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="qs-hour"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#8da397] mb-1.5"
            >
              Preferred Time
            </label>
            <select
              id="qs-hour"
              value={hour}
              onChange={(e) => setHour(e.target.value)}
              className="w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
            >
              <option value="">Any hour</option>
              {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                <option key={h} value={String(h)}>
                  {String(h).padStart(2, "0")}:00 – {String(h + 1).padStart(2, "0")}:00
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button type="submit" className="btn w-full !py-3 !text-sm">
              Search Turfs
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
