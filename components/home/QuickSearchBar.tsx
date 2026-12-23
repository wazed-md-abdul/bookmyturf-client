"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Home "Find your turf" bar using shadcn/ui Input, Select, Label, and Button.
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
          <div className="space-y-1.5">
            <Label htmlFor="qs-area">Area</Label>
            <Input
              id="qs-area"
              list="bmt-area-options"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Any area (e.g. Mirpur)"
            />
            {areas.length > 0 && (
              <datalist id="bmt-area-options">
                {areas.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qs-date">Date</Label>
            <Input
              id="qs-date"
              type="date"
              min={minDate || undefined}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="qs-hour">Preferred Time</Label>
            <Select
              value={hour || "__all__"}
              onValueChange={(value) => setHour(value === "__all__" ? "" : value)}
            >
              <SelectTrigger id="qs-hour">
                <SelectValue placeholder="Any hour" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Any hour</SelectItem>
                {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {String(h).padStart(2, "0")}:00 – {String(h + 1).padStart(2, "0")}:00
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button type="submit" size="lg" className="w-full h-11">
              Search Turfs
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
