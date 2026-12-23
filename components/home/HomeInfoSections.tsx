"use client";

import Link from "next/link";
import type { Turf } from "@/lib/types";
import { EmptyState } from "@/components/StateViews";
import { PitchDivider } from "@/components/PitchDivider";

const PEAK_GUIDE = [
  {
    window: "06:00 – 11:00",
    label: "Morning Off-Peak",
    tone: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
    note: "Cool air, quiet grounds, easiest slots to book.",
  },
  {
    window: "11:00 – 16:00",
    label: "Midday Standard",
    tone: "border-[#fff4cf]/35 bg-[#fff4cf]/10 text-[#fff4cf]",
    note: "Great for weekend friendlies and practice sessions.",
  },
  {
    window: "17:00 – 23:00",
    label: "Floodlight Peak",
    tone: "border-[#c8ff4d]/50 bg-[#c8ff4d]/12 text-[#c8ff4d]",
    note: "Highest demand under the lights — book ahead.",
  },
] as const;

const FACILITIES = [
  ["Floodlights", "Check LED brightness and evening power backup in the turf description."],
  ["Parking", "Ask or check whether bike and car parking is available near the entrance."],
  ["Changing room", "Look for notes on washrooms, lockers, and freshening-up space."],
  ["Drinking water", "Bring bottles anyway, and verify if water coolers are on site."],
  ["Sideline seating", "Useful when squads bring extra substitutes or spectators."],
  ["Surface type", "Confirm turf size (5/6/7-a-side) and grass grip for your boots."],
] as const;

const MATCH_TIPS = [
  ["Arrive 15 minutes early", "Warm up outside the pitch so your full 60-minute slot counts."],
  ["Wear turf boots (TF)", "Flat or multi-stud soles protect both your ankles and the artificial grass."],
  ["Bring two shirt colors", "Light vs dark makes quick bibs-free teams on arrival."],
  ["Name one captain", "One player reserves and pays; everyone else settles shares off-app."],
] as const;

const RULES = [
  ["1-hour slots", "Every booking reserves one full hour in the turf's local time."],
  ["10-minute unpaid hold", "Pending bookings expire and return to the grid automatically if unpaid."],
  ["Server-verified payment", "Bookings flip to Paid only after server verification with SSLCommerz."],
  ["Owner approval", "Only the turf's owner can mark a Paid booking Approved or Completed."],
  ["Player cancellation", "Players can cancel only their own Pending, Paid, or Approved bookings."],
  ["No double booking", "PostgreSQL locks each active (turf, date, hour) slot with a unique index."],
] as const;

const FAQS = [
  ["How long is one slot?", "Each slot is one hour in the turf's local time."],
  ["How do I pay?", "Reserve a free slot, then pay online through SSLCommerz from the turf page or your player dashboard."],
  ["What if I do not finish paying?", "Unpaid Pending bookings expire automatically after 10 minutes so the slot opens back up."],
  ["Can two teams book the same hour?", "No. The database blocks double bookings with a partial unique index and returns a conflict error."],
  ["Can I cancel my booking?", "Yes — from your player dashboard you can cancel your own Pending, Paid, or Approved booking."],
  ["How do I list my own turf?", "Register a normal account first, then ask the site admin to upgrade your account to owner access."],
] as const;

export function HomeInfoSections({ turfs }: { turfs: Turf[] }) {
  // Derive real area counts directly from API turfs (zero fake numbers)
  const areaMap = new Map<string, number>();
  for (const t of turfs) {
    const key = t.area.trim();
    if (!key) continue;
    areaMap.set(key, (areaMap.get(key) ?? 0) + 1);
  }
  const areaList = Array.from(areaMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div className="wrap">
      {/* Popular areas (real API data only) */}
      <PitchDivider label="Popular areas" />
      <section className="mb-12" data-reveal-group>
        <h2>Play across your areas</h2>
        <p className="mb-6">
          Areas shown below come directly from listed turfs in the database.
        </p>

        {areaList.length === 0 ? (
          <EmptyState
            title="No areas listed yet"
            description="Once owners add football turfs, active neighborhoods will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {areaList.map(([areaName, count]) => (
              <Link
                key={areaName}
                href={`/turfs?area=${encodeURIComponent(areaName)}`}
                data-reveal
                className="group rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 hover:border-[#c8ff4d] transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <p
                    className="!mt-0 text-2xl uppercase text-[#eef5ef] group-hover:text-[#c8ff4d] transition-colors"
                    style={{ fontFamily: "Anton, sans-serif" }}
                  >
                    {areaName}
                  </p>
                  <p className="!mt-1 text-xs text-[#8da397]">
                    {count} {count === 1 ? "turf listed" : "turfs listed"}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#c8ff4d]">→</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Peak vs off-peak hours guide */}
      <PitchDivider label="Timing guide" />
      <section className="mb-12" data-reveal-group>
        <span className="inline-block rounded-md border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#fff4cf] mb-2">
          Sample guide
        </span>
        <h2>Peak &amp; off-peak hours</h2>
        <p className="mb-6">
          Each turf currently charges its listed flat hourly rate. Use this
          guide to plan when slots tend to fill fastest.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PEAK_GUIDE.map((item) => (
            <article key={item.window} data-reveal className="flex flex-col gap-3">
              <span
                className={`self-start rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${item.tone}`}
              >
                {item.label}
              </span>
              <p className="!mt-0 scoreboard-num text-3xl text-[#eef5ef]">
                {item.window}
              </p>
              <p className="!mt-0 text-sm text-[#8da397]">{item.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Facilities checklist */}
      <PitchDivider label="Facilities" />
      <section className="mb-12" data-reveal-group>
        <h2>Facilities to check</h2>
        <p className="mb-6">
          Turf amenities vary by ground — always confirm what&apos;s included in
          each turf&apos;s description before booking.
        </p>
        <div className="cards !mb-0">
          {FACILITIES.map(([title, text]) => (
            <article key={title} data-reveal>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Match-day tips + Booking rules */}
      <PitchDivider label="Match day" />
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12" data-reveal-group>
        <div data-reveal className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8">
          <h2 className="!text-3xl">Match-day tips</h2>
          <ul className="mt-5 space-y-4">
            {MATCH_TIPS.map(([title, text]) => (
              <li key={title} className="border-b border-[#1d2f27]/70 pb-4 last:border-b-0 last:pb-0">
                <p className="!mt-0 font-bold text-[#c8ff4d]">{title}</p>
                <p className="!mt-1 text-sm text-[#8da397]">{text}</p>
              </li>
            ))}
          </ul>
        </div>

        <div data-reveal className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8">
          <h2 className="!text-3xl">Booking &amp; cancel rules</h2>
          <ul className="mt-5 space-y-4">
            {RULES.map(([title, text]) => (
              <li key={title} className="border-b border-[#1d2f27]/70 pb-4 last:border-b-0 last:pb-0">
                <p className="!mt-0 font-bold text-[#fff4cf]">{title}</p>
                <p className="!mt-1 text-sm text-[#8da397]">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Turf owner CTA section */}
      <PitchDivider label="For owners" />
      <section
        data-reveal-group
        className="mb-12 rounded-3xl border border-[#c8ff4d]/25 bg-[#0c1713] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center stadium-grid"
      >
        <div className="lg:col-span-2" data-reveal>
          <p className="!mt-0 text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
            Turf owners
          </p>
          <h2 className="mt-2">Run your pitch without phone calls</h2>
          <p>
            List your football ground, set operating hours and hourly price,
            approve verified paid bookings, and track completed revenue from one
            clear dashboard.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row lg:flex-col gap-3" data-reveal>
          <Link href="/register" className="btn w-full !py-3.5">
            Create owner account
          </Link>
          <Link
            href="/turfs"
            className="inline-flex items-center justify-center rounded-full border border-[#1d2f27] bg-[#050b09] px-6 py-3 text-sm font-semibold text-[#eef5ef] hover:border-[#c8ff4d] transition-colors"
          >
            See listed turfs
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <PitchDivider label="FAQ" />
      <section className="faq">
        <h2>Questions</h2>
        {FAQS.map(([q, answer]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      {/* Final big CTA */}
      <section className="cta">
        <h2>Ready for kickoff?</h2>
        <p>
          Browse live football pitches, lock your hour under the lights, and hit
          the turf.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link className="btn !px-8 !py-4 !text-[15px]" href="/turfs">
            Find a turf now
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-full border border-[#1d2f27] bg-[#050b09] px-8 py-4 text-[15px] font-semibold text-[#eef5ef] hover:border-[#c8ff4d] transition-colors"
          >
            Create free account
          </Link>
        </div>
      </section>
    </div>
  );
}
