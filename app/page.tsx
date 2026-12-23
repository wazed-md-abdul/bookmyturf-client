"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Footer } from "@/components/Footer";
import { HeroPitchBall } from "@/components/HeroPitchBall";
import { Navbar } from "@/components/Navbar";
import { PitchBackdrop } from "@/components/PitchBackdrop";
import { PitchDivider } from "@/components/PitchDivider";
import { ScoreboardStat } from "@/components/ScoreboardStat";
import { StadiumLightBeams, StadiumLights } from "@/components/StadiumLights";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { FormationBoard } from "@/components/home/FormationBoard";
import { HomeInfoSections } from "@/components/home/HomeInfoSections";
import { PitchSizePicker } from "@/components/home/PitchSizePicker";
import { PriceSplitCalculator } from "@/components/home/PriceSplitCalculator";
import { QuickSearchBar } from "@/components/home/QuickSearchBar";
import { apiFetch, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Pagination, Turf, TurfSlot } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

const DAYS = ["Today", "Tomorrow", "Day after"] as const;
const STEPS = [
  ["01 · Pick", "Choose a turf, a day, and a free hour under the lights."],
  ["02 · Pay", "Pay online via Stripe. Only the server marks a booking Paid."],
  ["03 · Play", "The turf owner approves your booking and the pitch is yours."],
] as const;
const FEATURES = [
  ["No double booking", "PostgreSQL locks every active slot, so two teams never get the same hour."],
  ["Verified payments", "A booking becomes Paid only after server-side gateway verification."],
  ["Owner approval", "The turf's owner confirms every paid booking before kickoff."],
  ["Booking history", "Track pending holds, confirmed matches, and payment status in one place."],
] as const;

function getDateOffset(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function Home() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);

  const [selectedTurfId, setSelectedTurfId] = useState<number | null>(null);
  const [day, setDay] = useState(0);
  const [hour, setHour] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");

  useEffect(() => {
    setSelectedDate(getDateOffset(day));
  }, [day]);

  // Single API fetch feeds scoreboard stats, quick-search areas, Top 8 picker & popular areas
  const turfsQuery = useQuery({
    queryKey: queryKeys.turfs.list({
      search: "",
      area: "",
      size: "",
      sort: "newest",
      page: 1,
    }),
    queryFn: () =>
      apiFetch<{ turfs: Turf[]; pagination: Pagination }>(
        "/turfs?limit=50&sort=newest&page=1"
      ),
  });

  const allTurfs = turfsQuery.data?.turfs ?? [];
  const totalTurfs = turfsQuery.data?.pagination.total ?? allTurfs.length;
  const topTurfs = allTurfs.slice(0, 8);
  const activeTurf =
    topTurfs.find((t) => t.id === selectedTurfId) ?? topTurfs[0] ?? null;

  const uniqueAreas = Array.from(
    new Set(allTurfs.map((t) => t.area.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const minPrice =
    allTurfs.length > 0
      ? Math.min(...allTurfs.map((t) => Number(t.price_per_hour)))
      : null;

  const slotsQuery = useQuery({
    queryKey: queryKeys.turfs.slots(
      activeTurf ? String(activeTurf.id) : "none",
      selectedDate || "pending"
    ),
    queryFn: () =>
      apiFetch<{ slots: TurfSlot[] }>(
        `/turfs/${activeTurf!.id}/slots?date=${encodeURIComponent(selectedDate)}`
      ),
    enabled: Boolean(activeTurf && selectedDate),
  });

  const slots = slotsQuery.data?.slots ?? [];
  const featuredTurfs = topTurfs.slice(0, 3);

  // GSAP animations: hero headline reveal, scroll-linked pitch tilt, staggered section cards
  useGSAP(
    () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion || !pageRef.current) return;

      // 1. Hero headline staggered reveal
      gsap.from("[data-hero-reveal]", {
        y: 26,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        stagger: 0.1,
        clearProps: "transform",
      });

      // 2. Scroll-linked pitch stage rotation & subtle lift
      if (stageScrollRef.current) {
        gsap.to(stageScrollRef.current, {
          rotation: -6,
          y: -24,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }

      // 3. Staggered card reveals on scroll
      const groups =
        pageRef.current.querySelectorAll<HTMLElement>("[data-reveal-group]");
      groups.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-reveal]");
        if (items.length === 0) return;
        gsap.from(items, {
          y: 22,
          opacity: 0,
          duration: 0.6,
          ease: "power2.out",
          stagger: 0.08,
          clearProps: "transform",
          scrollTrigger: {
            trigger: group,
            start: "top 85%",
            once: true,
          },
        });
      });
    },
    { scope: pageRef }
  );

  // Moves the floodlight and tilts the pitch toward the pointer.
  function handleMove(e: PointerEvent<HTMLDivElement>) {
    const style = e.currentTarget.style;
    style.setProperty("--x", `${e.clientX}px`);
    style.setProperty("--y", `${e.clientY}px`);
    style.setProperty(
      "--tilt",
      `${(e.clientX / window.innerWidth - 0.5) * 24}deg`
    );
  }

  return (
    <>
      <Navbar />
      <div
        ref={pageRef}
        className={`home ${hour !== null ? "lit" : ""}`}
        onPointerMove={handleMove}
      >
        {/* ── Hero Banner (kept & polished) ── */}
        <header className="wrap hero !py-12 sm:!py-16 lg:!py-20 !gap-12 lg:!gap-16 !min-h-[calc(100vh-72px)]">
          <div className="flex flex-col items-start gap-6 sm:gap-8">
            <span
              data-hero-reveal
              className="rounded-full border border-[#c8ff4d]/35 bg-[#c8ff4d]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff4d]"
            >
              Match night under floodlights
            </span>
            <h1 data-hero-reveal>
              Your hour.
              <br />
              Your pitch.
              <br />
              <em>Lights on.</em>
            </h1>
            <p
              data-hero-reveal
              className="!mt-0 text-base sm:text-lg leading-relaxed max-w-[42ch]"
            >
              Book a football turf by the hour. No phone calls, no double
              bookings. Verified online payment in minutes.
            </p>
            <div data-hero-reveal className="pt-2 flex flex-wrap gap-3">
              <Link className="btn !px-8 !py-4 !text-[15px]" href="/turfs">
                Find a slot
              </Link>
              <a
                href="#slots"
                className="inline-flex items-center justify-center rounded-full border border-[#1d2f27] bg-[#0c1713]/80 px-7 py-4 text-[15px] font-semibold text-[#eef5ef] hover:border-[#c8ff4d]/60 hover:text-[#c8ff4d] transition-colors"
              >
                Live slots
              </a>
            </div>
          </div>

          <div ref={stageScrollRef} className="stage" aria-hidden="true">
            <StadiumLights lit={hour !== null} />
            <div className="pitch" style={{ transformStyle: "preserve-3d" }}>
              <i className="half" />
              <i className="circle" />
              <i className="box top" />
              <i className="box bottom" />
              <HeroPitchBall />
            </div>
            <StadiumLightBeams lit={hour !== null} />
          </div>
        </header>

        {/* ── Live Scoreboard Stats (real DB numbers only) ── */}
        <section className="wrap mb-10" aria-label="Live platform scoreboard">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ScoreboardStat
              label="Turfs Listed"
              value={turfsQuery.isLoading ? "—" : totalTurfs}
              sublabel="Live grounds in database"
              tone="lime"
              animate={!turfsQuery.isLoading}
            />
            <ScoreboardStat
              label="Areas Covered"
              value={turfsQuery.isLoading ? "—" : uniqueAreas.length}
              sublabel="Neighborhoods you can filter"
              tone="chalk"
              animate={!turfsQuery.isLoading}
            />
            <ScoreboardStat
              label="Starting From"
              value={
                turfsQuery.isLoading
                  ? "—"
                  : minPrice !== null
                    ? minPrice
                    : 0
              }
              prefix={minPrice !== null ? "৳" : ""}
              suffix={minPrice !== null ? "/hr" : ""}
              sublabel={
                minPrice !== null
                  ? "Lowest listed hourly rate"
                  : "Waiting for turf listings"
              }
              tone="flood"
              animate={!turfsQuery.isLoading && minPrice !== null}
            />
          </div>
        </section>

        {/* ── Find Your Turf Search Bar ── */}
        <QuickSearchBar areas={uniqueAreas} />

        {/* ── Live Top 8 Pick Your Slot Board ── */}
        <section className="wrap" id="slots">
          <PitchDivider label="Live pitch board" />
          <div className="board relative overflow-hidden !px-6 sm:!px-10 !py-8 sm:!py-10 min-h-[340px]">
            <PitchBackdrop lit={hour !== null} />
            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
                <div>
                  <h2 className="!mb-1">Pick your slot</h2>
                  <p className="!mt-0 text-sm text-[#c3d3ca]">
                    Top {topTurfs.length || 8} live turfs. Tap a ground, choose a
                    day, and light up a free hour.
                  </p>
                </div>
                <Link
                  href="/turfs"
                  className="text-sm font-bold text-[#c8ff4d] hover:underline"
                >
                  View all turfs →
                </Link>
              </div>

              {turfsQuery.isLoading ? (
                <LoadingState message="Loading live turfs..." />
              ) : turfsQuery.error ? (
                <ErrorState
                  message={
                    turfsQuery.error instanceof ApiError
                      ? turfsQuery.error.message
                      : "Could not load turfs."
                  }
                  onRetry={() => turfsQuery.refetch()}
                />
              ) : topTurfs.length === 0 ? (
                <EmptyState
                  title="No turfs listed yet"
                  description="Once owners list football grounds, they will appear right here."
                />
              ) : (
                <>
                  {/* Top 8 real turfs selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 my-6">
                    {topTurfs.map((turf) => {
                      const selected = activeTurf?.id === turf.id;
                      return (
                        <button
                          key={turf.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedTurfId(turf.id);
                            setHour(null);
                          }}
                          className={`text-left rounded-2xl border p-4 backdrop-blur-sm transition-all cursor-pointer ${
                            selected
                              ? "border-[#c8ff4d] bg-[#c8ff4d]/15 shadow-[0_0_24px_#c8ff4d28]"
                              : "border-[#1d2f27] bg-[#050b09]/78 hover:border-[#c8ff4d]/60"
                          }`}
                        >
                          <div
                            className={`text-lg uppercase truncate ${
                              selected ? "text-[#c8ff4d]" : "text-[#eef5ef]"
                            }`}
                            style={{ fontFamily: "Anton, sans-serif" }}
                          >
                            {turf.name}
                          </div>
                          <div className="text-xs text-[#8da397] mt-1 truncate">
                            {turf.area} · {turf.size}
                          </div>
                          <div className="text-sm font-bold text-[#eef5ef] mt-2">
                            {formatMoney(turf.price_per_hour)}
                            <span className="text-xs font-normal text-[#8da397]">
                              /hr
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="toggle">
                    {DAYS.map((name, i) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={day === i}
                        onClick={() => {
                          setDay(i);
                          setHour(null);
                        }}
                        className="bg-[#050b09]/75 backdrop-blur-sm"
                      >
                        {name}
                      </button>
                    ))}
                  </div>

                  {slotsQuery.isLoading ? (
                    <p className="mb-5 text-[#eef5ef]">
                      Checking live slots for {activeTurf?.name}...
                    </p>
                  ) : slotsQuery.error ? (
                    <p className="mb-5 text-red-200">
                      {slotsQuery.error instanceof ApiError
                        ? slotsQuery.error.message
                        : "Could not load slots."}
                    </p>
                  ) : slots.length === 0 ? (
                    <p className="mb-5">No slots available for this day.</p>
                  ) : (
                    <div className="slots">
                      {slots.map((slot) => (
                        <button
                          key={slot.hour}
                          type="button"
                          className="slot backdrop-blur-sm"
                          disabled={!slot.available}
                          aria-pressed={hour === slot.hour}
                          onClick={() => setHour(slot.hour)}
                        >
                          {String(slot.hour).padStart(2, "0")}:00
                          <small>
                            {slot.available
                              ? formatMoney(slot.price)
                              : slot.status || "Booked"}
                          </small>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="foot">
                    <span className="text-sm text-[#eef5ef]">
                      {!activeTurf
                        ? "Choose a turf above"
                        : hour === null
                          ? `${activeTurf.name} — tap a time to switch on the lights`
                          : `${activeTurf.name} · ${DAYS[day]}, ${String(hour).padStart(2, "0")}:00 to ${String(hour + 1).padStart(2, "0")}:00, ${formatMoney(activeTurf.price_per_hour)}`}
                    </span>
                    {activeTurf && (
                      <Link
                        className="btn"
                        href={
                          selectedDate
                            ? `/turfs/${activeTurf.id}?date=${encodeURIComponent(selectedDate)}${hour !== null ? `&hour=${hour}` : ""}`
                            : `/turfs/${activeTurf.id}`
                        }
                      >
                        Book this slot
                      </Link>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── Interactive Pitch Size Picker ── */}
        <section className="wrap">
          <PitchDivider label="Pitch formats" />
          <PitchSizePicker />
        </section>

        {/* ── Price Split Calculator + Formation Board ── */}
        <section className="wrap">
          <PitchDivider label="Match planner" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PriceSplitCalculator
              defaultPrice={minPrice ?? 1200}
              isSamplePrice={minPrice === null}
            />
            <FormationBoard />
          </div>
        </section>

        {/* ── Featured Turfs (real data) ── */}
        <section className="wrap" data-reveal-group>
          <PitchDivider label="Featured" />
          <h2>Featured turfs</h2>
          {featuredTurfs.length > 0 ? (
            <div className="cards !mb-8">
              {featuredTurfs.map((turf) => (
                <article key={turf.id} data-reveal>
                  {turf.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={turf.image_url}
                      alt={turf.name}
                      className="h-[150px] w-full rounded-xl object-cover mb-4 border border-[#1d2f27]"
                    />
                  ) : (
                    <div className="thumb" />
                  )}
                  <h3>{turf.name}</h3>
                  <p>
                    {turf.area} · {turf.size} · {formatMoney(turf.price_per_hour)}
                    /hour
                  </p>
                  <Link className="more" href={`/turfs/${turf.id}`}>
                    View turf →
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No featured turfs yet"
              description="Browse the turfs page to check newly listed grounds."
            />
          )}
        </section>

        {/* ── Why BookMyTurf & How It Works ── */}
        <section className="wrap" data-reveal-group>
          <PitchDivider label="How it works" />
          <h2>Why BookMyTurf</h2>
          <div className="cards">
            {FEATURES.map(([title, text]) => (
              <article key={title} data-reveal>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>

          <h2>Three simple steps</h2>
          <div className="cards !mb-0">
            {STEPS.map(([title, text]) => (
              <article key={title} data-reveal>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ── Popular Areas, Peak Guide, Facilities, Tips, Rules, Owners, FAQ, CTA ── */}
        <HomeInfoSections turfs={allTurfs} />

        <Footer />
      </div>
    </>
  );
}
