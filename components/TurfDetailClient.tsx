"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getTodayLocalDate } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Booking, Pagination, Turf, TurfSlot, User } from "@/lib/types";
import { MatchTicketCard } from "@/components/MatchTicketCard";
import { PitchBackdrop } from "@/components/PitchBackdrop";
import { PitchDivider } from "@/components/PitchDivider";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const FACILITIES_CHECKLIST = [
  "Floodlight brightness & evening backup",
  "Parking space for bikes and cars",
  "Changing room & washroom access",
  "Drinking water & sideline seating",
] as const;

const RULES_LIST = [
  "Every booking gives you 1 full hour on the pitch.",
  "We hold your time for 10 minutes while you finish paying.",
  "Your booking is confirmed Paid as soon as Stripe completes payment.",
  "The ground owner approves each paid game before kickoff.",
  "Need to cancel? You can cancel your own booking from your dashboard.",
] as const;

export function TurfDetailClient({ turfId }: { turfId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const initialDateParam = searchParams.get("date");
  const initialHourParam = searchParams.get("hour");

  const [date, setDate] = useState("");
  const [minDate, setMinDate] = useState("");
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  const currentUser = meQuery.data?.user ?? null;
  const isBlockedRole =
    currentUser?.role === "owner" || currentUser?.role === "admin";
  const needsProfile = Boolean(
    currentUser && currentUser.role === "player" && !currentUser.profile_completed
  );

  useEffect(() => {
    const today = getTodayLocalDate();
    setMinDate(today);
    if (initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)) {
      setDate(initialDateParam);
    } else {
      setDate(today);
    }
  }, [initialDateParam]);

  const turfQuery = useQuery({
    queryKey: queryKeys.turfs.detail(turfId),
    queryFn: () => apiFetch<{ turf: Turf }>(`/turfs/${turfId}`),
  });

  const turf = turfQuery.data?.turf ?? null;

  const gallery = turf
    ? turf.images && turf.images.length > 0
      ? turf.images
      : turf.image_url
        ? [{ id: 0, turf_id: turf.id, url: turf.image_url, public_id: "", sort_order: 0, created_at: "" }]
        : []
    : [];

  // Auto-cycle through photos when there are 2+ images (pauses while hovering)
  useEffect(() => {
    if (gallery.length <= 1 || galleryPaused) return;
    const timer = window.setInterval(() => {
      setActivePhotoIndex((prev) => (prev + 1) % gallery.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [gallery.length, galleryPaused]);

  const slotsQuery = useQuery({
    queryKey: queryKeys.turfs.slots(turfId, date || "pending"),
    queryFn: () =>
      apiFetch<{ slots: TurfSlot[] }>(
        `/turfs/${turfId}/slots?date=${encodeURIComponent(date)}`
      ),
    enabled: Boolean(turf && date),
  });

  const slots = slotsQuery.data?.slots ?? [];

  // Pre-select ?hour= hint once if that slot is available
  useEffect(() => {
    if (!initialHourParam || selectedHour !== null || slots.length === 0) return;
    const hint = Number(initialHourParam);
    if (Number.isInteger(hint) && slots.some((s) => s.hour === hint && s.available)) {
      setSelectedHour(hint);
    }
  }, [initialHourParam, slots, selectedHour]);

  // Similar turfs in the same area (or same size fallback)
  const similarQuery = useQuery({
    queryKey: queryKeys.turfs.list({
      search: "",
      area: turf?.area ?? "",
      size: "",
      sort: "newest",
      page: 1,
    }),
    queryFn: () =>
      apiFetch<{ turfs: Turf[]; pagination: Pagination }>(
        `/turfs?area=${encodeURIComponent(turf!.area)}&limit=4&sort=newest`
      ),
    enabled: Boolean(turf?.area),
  });

  const similarTurfs = (similarQuery.data?.turfs ?? [])
    .filter((t) => String(t.id) !== turfId)
    .slice(0, 3);

  const bookMutation = useMutation({
    mutationFn: async (hour: number) => {
      await apiFetch<{ user: User }>("/auth/me");
      return apiFetch<{ booking: Booking }>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          turf_id: Number(turfId),
          date,
          hour,
        }),
      });
    },
    onSuccess: (res, hour) => {
      setConfirmOpen(false);
      setPendingBooking(res.booking);
      setSelectedHour(null);
      setActionError(null);
      setActionSuccess(
        `You've got ${date} (${formatHourRange(hour)}) held for 10 minutes. Finish paying below to confirm your match.`
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.turfs.slots(turfId, date),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.mine });
    },
    onError: (err) => {
      setConfirmOpen(false);
      if (err instanceof ApiError && err.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/turfs/${turfId}`)}`);
        return;
      }
      if (err instanceof ApiError && err.status === 403 && err.message.toLowerCase().includes("profile")) {
        router.push(
          `/profile?required=booking&next=${encodeURIComponent(`/turfs/${turfId}`)}`
        );
        return;
      }
      setActionError(
        err instanceof ApiError ? err.message : "Could not create booking."
      );
    },
  });

  const payMutation = useMutation({
    mutationFn: (bookingId: number) =>
      apiFetch<{ gatewayUrl: string }>("/payments/init", {
        method: "POST",
        body: JSON.stringify({ booking_id: bookingId }),
      }),
    onSuccess: (res) => {
      window.location.href = res.gatewayUrl;
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Could not open checkout right now."
      );
    },
  });

  const bookingBusy = bookMutation.isPending || payMutation.isPending;

  if (turfQuery.isLoading)
    return <LoadingState message="Loading turf details..." />;
  if (turfQuery.error || !turf) {
    return (
      <ErrorState
        message={
          turfQuery.error instanceof ApiError
            ? turfQuery.error.message
            : "Turf not found."
        }
        onRetry={() => turfQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-8 page-enter">
      <Link
        href="/turfs"
        className="inline-flex items-center text-sm font-medium text-[#8da397] hover:text-[#c8ff4d] transition-colors"
      >
        ← Back to all turfs
      </Link>

      {/* Match-night Turf Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 sm:p-7">
        <div
          className="lg:col-span-2 space-y-3"
          onMouseEnter={() => setGalleryPaused(true)}
          onMouseLeave={() => setGalleryPaused(false)}
        >
          {(() => {
            const currentPhoto = gallery[activePhotoIndex] ?? gallery[0];

            if (!currentPhoto) {
              return (
                <div
                  className="h-64 sm:h-72 w-full rounded-2xl border border-[#1d2f27]"
                  style={{
                    background:
                      "radial-gradient(circle,transparent 40px,#eef5ef88 41px 43px,transparent 44px),linear-gradient(90deg,transparent calc(50% - 1px),#eef5ef88 0 calc(50% + 1px),transparent 0),repeating-linear-gradient(90deg,#0f3d25 0 12.5%,#0c331f 0 25%)",
                  }}
                />
              );
            }

            return (
              <>
                <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-[#1d2f27] bg-[#050b09]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentPhoto.url}
                    alt={turf.name}
                    className="h-full w-full object-cover"
                  />
                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={() =>
                          setActivePhotoIndex(
                            (prev) => (prev - 1 + gallery.length) % gallery.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full border border-[#1d2f27] bg-[#050b09]/85 text-[#eef5ef] text-lg font-bold flex items-center justify-center hover:border-[#c8ff4d] hover:text-[#c8ff4d] cursor-pointer"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={() =>
                          setActivePhotoIndex((prev) => (prev + 1) % gallery.length)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full border border-[#1d2f27] bg-[#050b09]/85 text-[#eef5ef] text-lg font-bold flex items-center justify-center hover:border-[#c8ff4d] hover:text-[#c8ff4d] cursor-pointer"
                      >
                        ›
                      </button>
                      <span className="absolute bottom-3 right-3 rounded-full border border-[#1d2f27] bg-[#050b09]/85 px-2.5 py-0.5 text-[11px] font-bold text-[#eef5ef]">
                        {activePhotoIndex + 1} / {gallery.length}
                      </span>
                    </>
                  )}
                </div>
                {gallery.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {gallery.map((img, idx) => (
                      <button
                        key={img.id || idx}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        className={`shrink-0 h-16 w-20 rounded-xl overflow-hidden border-2 transition-colors cursor-pointer ${
                          idx === activePhotoIndex
                            ? "border-[#c8ff4d]"
                            : "border-[#1d2f27] opacity-75 hover:opacity-100"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={`${turf.name} photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        <div className="lg:col-span-3 flex flex-col justify-between gap-5">
          <div>
            <span className="inline-block rounded-md border border-[#c8ff4d]/35 bg-[#c8ff4d]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#c8ff4d]">
              {turf.size}
            </span>
            <h1
              className="mt-2 text-4xl sm:text-5xl uppercase text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              {turf.name}
            </h1>
            <p className="mt-2 text-sm text-[#8da397]">
              {turf.area} · Open {String(turf.open_hour).padStart(2, "0")}:00 –{" "}
              {String(turf.close_hour).padStart(2, "0")}:00 (local time)
            </p>
            {turf.owner_name && (
              <p className="mt-1 text-xs text-[#8da397]">
                Managed by {turf.owner_name}
              </p>
            )}
            <p className="mt-4 text-sm text-[#eef5ef]/90 leading-relaxed">
              {turf.description ||
                "Football turf available for hourly booking under the lights."}
            </p>
          </div>

          <div className="pt-4 border-t border-dashed border-[#1d2f27] flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8da397]">
                Rate per hour
              </span>
              <p className="scoreboard-num text-4xl text-[#c8ff4d] leading-none mt-1">
                {formatMoney(turf.price_per_hour)}
              </p>
            </div>
            <span className="rounded-full border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-3.5 py-1.5 text-xs font-semibold text-[#fff4cf]">
              10-min hold · Safe online payment
            </span>
          </div>
        </div>
      </div>

      {/* Floodlight Slot Picker */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8 space-y-6">
        <PitchBackdrop lit={selectedHour !== null} />
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2
                className="text-3xl uppercase text-[#eef5ef]"
                style={{ fontFamily: "Anton, sans-serif" }}
              >
                Pick your slot
              </h2>
              <p className="text-sm text-[#c3d3ca]">
                Tap a free hour to light up the pitch and lock your spot.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slot-date">Match Date</Label>
              <Input
                id="slot-date"
                type="date"
                value={date}
                min={minDate || undefined}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedHour(null);
                  setPendingBooking(null);
                  setActionSuccess(null);
                  setActionError(null);
                }}
                className="bg-[#050b09]/90"
              />
            </div>
          </div>

          {actionError && (
            <div className="rounded-xl border border-red-400/35 bg-[#120b0b]/90 px-4 py-3 text-sm text-red-200">
              {actionError}
            </div>
          )}

          {actionSuccess && pendingBooking && (
            <MatchTicketCard
              stub={
                <>
                  <button
                    type="button"
                    onClick={() => payMutation.mutate(pendingBooking.id)}
                    disabled={bookingBusy}
                    className="w-full rounded-full bg-[#c8ff4d] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a1400] hover:brightness-95 cursor-pointer disabled:opacity-50"
                  >
                    {payMutation.isPending ? "Starting..." : "Pay now"}
                  </button>
                  <Link
                    href="/dashboard/player"
                    className="w-full text-center rounded-full border border-[#1d2f27] px-4 py-2 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d]"
                  >
                    My bookings
                  </Link>
                </>
              }
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#c8ff4d]">
                Time held · Waiting for payment
              </p>
              <p className="mt-1 text-sm font-medium text-[#eef5ef]">
                {actionSuccess}
              </p>
            </MatchTicketCard>
          )}

          {!date || slotsQuery.isLoading ? (
            <LoadingState message="Checking available slots..." />
          ) : slotsQuery.error ? (
            <ErrorState
              message={
                slotsQuery.error instanceof ApiError
                  ? slotsQuery.error.message
                  : "Could not load slots."
              }
              onRetry={() => slotsQuery.refetch()}
            />
          ) : slots.length === 0 ? (
            <EmptyState
              title="No slots available"
              description="No open hours listed for this day yet."
            />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {slots.map((slot) => {
                  const isSelected = selectedHour === slot.hour;
                  return (
                    <button
                      key={slot.hour}
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedHour(slot.hour)}
                      className={`rounded-2xl border p-4 text-left backdrop-blur-sm transition cursor-pointer ${
                        !slot.available
                          ? "border-[#1d2f27] bg-[#050b09]/50 opacity-35 line-through cursor-not-allowed"
                          : isSelected
                            ? "border-[#fff4cf] bg-[#fff4cf] text-[#171300] shadow-[0_0_28px_#fff4cf77]"
                            : "border-[#1d2f27] bg-[#050b09]/80 text-[#eef5ef] hover:border-[#c8ff4d]"
                      }`}
                    >
                      <div className="text-lg font-bold">
                        {String(slot.hour).padStart(2, "0")}:00
                      </div>
                      <div
                        className={`text-xs mt-1 ${
                          isSelected ? "text-[#5c5326]" : "text-[#8da397]"
                        }`}
                      >
                        {slot.available
                          ? formatMoney(slot.price)
                          : slot.status || "Booked"}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-dashed border-[#1d2f27] flex flex-col gap-3">
                {needsProfile && (
                  <div className="rounded-2xl border border-[#fff4cf]/40 bg-[#fff4cf]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#fff4cf]">
                    <span>
                      <strong>Almost ready to play!</strong> Add your phone
                      number and city/area in your profile before booking a slot.
                    </span>
                    <Link
                      href={`/profile?required=booking&next=${encodeURIComponent(`/turfs/${turfId}`)}`}
                      className="shrink-0 inline-flex justify-center rounded-full bg-[#c8ff4d] px-4 py-1.5 text-xs font-bold text-[#081200]"
                    >
                      Complete profile
                    </Link>
                  </div>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#eef5ef]">
                    {isBlockedRole
                      ? `Signed in as ${currentUser?.role} — only player accounts can book a turf.`
                      : needsProfile
                        ? "Complete your profile first to unlock booking."
                        : selectedHour === null
                          ? "Pick a free hour to book your game."
                          : `${date} · ${formatHourRange(selectedHour)} · ${formatMoney(turf.price_per_hour)}`}
                  </p>
                  <Button
                    type="button"
                    size="lg"
                    disabled={selectedHour === null || bookingBusy || isBlockedRole}
                    onClick={() => {
                      if (!currentUser) {
                        router.push(`/login?next=${encodeURIComponent(`/turfs/${turfId}`)}`);
                        return;
                      }
                      if (needsProfile) {
                        router.push(
                          `/profile?required=booking&next=${encodeURIComponent(`/turfs/${turfId}`)}`
                        );
                        return;
                      }
                      setConfirmOpen(true);
                    }}
                  >
                    {isBlockedRole
                      ? "Players only"
                      : needsProfile
                        ? "Complete profile to book"
                        : bookMutation.isPending
                          ? "Booking..."
                          : "Book this slot"}
                  </Button>
                </div>
              </div>

              {/* Booking Confirmation Dialog (shadcn/ui) */}
              <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm your booking</DialogTitle>
                    <DialogDescription>
                      We&apos;ll hold this time for 10 minutes while you complete
                      your quick online payment.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4 text-sm space-y-1.5">
                    <p className="font-bold text-[#c8ff4d]">{turf.name}</p>
                    <p className="text-[#eef5ef]">
                      {date} · {selectedHour !== null ? formatHourRange(selectedHour) : ""}
                    </p>
                    <p className="scoreboard-num text-2xl text-[#fff4cf] pt-1">
                      {formatMoney(turf.price_per_hour)}
                    </p>
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={selectedHour === null || bookMutation.isPending}
                      onClick={() => {
                        if (selectedHour !== null) bookMutation.mutate(selectedHour);
                      }}
                    >
                      {bookMutation.isPending ? "Booking..." : "Confirm & hold slot"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </section>

      {/* Location & Map (renders cleanly when coordinates or address are set) */}
      {(turf.location_address ||
        (turf.latitude !== null &&
          turf.latitude !== undefined &&
          turf.longitude !== null &&
          turf.longitude !== undefined)) && (
        <section className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
                Find the ground
              </p>
              <h2
                className="text-2xl uppercase text-[#eef5ef] mt-1"
                style={{ fontFamily: "Anton, sans-serif" }}
              >
                Location
              </h2>
              <p className="mt-1 text-sm text-[#c3d3ca]">
                {turf.location_address || turf.area}
              </p>
            </div>
            {turf.latitude !== null &&
              turf.latitude !== undefined &&
              turf.longitude !== null &&
              turf.longitude !== undefined && (
                <a
                  href={`https://www.google.com/maps?q=${turf.latitude},${turf.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#c8ff4d] px-5 text-sm font-bold text-[#081200] hover:bg-[#b8f03d] transition-colors"
                >
                  Open in Google Maps →
                </a>
              )}
          </div>

          {turf.latitude !== null &&
            turf.latitude !== undefined &&
            turf.longitude !== null &&
            turf.longitude !== undefined && (() => {
              const lat = Number(turf.latitude);
              const lng = Number(turf.longitude);
              const delta = 0.008;
              const bbox = `${(lng - delta).toFixed(6)},${(lat - delta).toFixed(6)},${(lng + delta).toFixed(6)},${(lat + delta).toFixed(6)}`;
              const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`;
              return (
                <div className="space-y-2">
                  <div className="overflow-hidden rounded-2xl border border-[#1d2f27] bg-[#050b09]">
                    <iframe
                      title={`${turf.name} location map`}
                      src={mapUrl}
                      className="h-72 sm:h-80 w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                  <p className="text-xs text-[#8da397]">
                    Coordinates: {lat.toFixed(6)}, {lng.toFixed(6)}
                  </p>
                </div>
              );
            })()}
        </section>
      )}

      {/* Facilities to check + Booking Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-7">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Facilities to confirm
          </h2>
          <p className="mt-1 text-xs text-[#8da397]">
            Check this turf&apos;s details above to see what&apos;s included.
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#eef5ef]/90">
            {FACILITIES_CHECKLIST.map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5"
              >
                <span className="h-2 w-2 rounded-full bg-[#c8ff4d] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-7">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Booking rules
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-[#8da397]">
            {RULES_LIST.map((rule) => (
              <li
                key={rule}
                className="flex items-start gap-3 border-b border-[#1d2f27]/70 pb-2.5 last:border-b-0 last:pb-0"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#fff4cf] shrink-0" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Similar Turfs */}
      <section className="space-y-4">
        <PitchDivider label={`More in ${turf.area}`} />
        <h2
          className="text-3xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          Similar turfs nearby
        </h2>

        {similarQuery.isLoading ? (
          <LoadingState message="Finding nearby turfs..." />
        ) : similarQuery.error ? (
          <ErrorState
            message="Could not load similar turfs."
            onRetry={() => similarQuery.refetch()}
          />
        ) : similarTurfs.length === 0 ? (
          <EmptyState
            title="No other turfs in this area yet"
            description="Browse all areas to compare other football grounds."
            action={
              <Link
                href="/turfs"
                className="inline-block rounded-full bg-[#c8ff4d] px-5 py-2 text-sm font-bold text-[#0a1400]"
              >
                Browse all turfs
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {similarTurfs.map((item) => (
              <Link
                key={item.id}
                href={`/turfs/${item.id}`}
                className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 hover:border-[#c8ff4d] transition-colors flex flex-col gap-2"
              >
                <p
                  className="text-2xl uppercase text-[#c8ff4d]"
                  style={{ fontFamily: "Anton, sans-serif" }}
                >
                  {item.name}
                </p>
                <p className="text-sm text-[#8da397]">
                  {item.area} · {item.size}
                </p>
                <p className="scoreboard-num text-xl text-[#eef5ef] mt-2">
                  {formatMoney(item.price_per_hour)}
                  <span className="font-sans text-xs font-normal text-[#8da397] ml-1">
                    /hr
                  </span>
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
