"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getTodayLocalDate } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Booking, Turf, TurfSlot, User } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";

export function TurfDetailClient({ turfId }: { turfId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [date, setDate] = useState(getTodayLocalDate());
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null);

  const turfQuery = useQuery({
    queryKey: queryKeys.turfs.detail(turfId),
    queryFn: () => apiFetch<{ turf: Turf }>(`/turfs/${turfId}`),
  });

  const turf = turfQuery.data?.turf ?? null;

  const slotsQuery = useQuery({
    queryKey: queryKeys.turfs.slots(turfId, date),
    queryFn: () =>
      apiFetch<{ slots: TurfSlot[] }>(
        `/turfs/${turfId}/slots?date=${encodeURIComponent(date)}`
      ),
    enabled: Boolean(turf),
  });

  const slots = slotsQuery.data?.slots ?? [];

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
      setPendingBooking(res.booking);
      setSelectedHour(null);
      setActionError(null);
      setActionSuccess(
        `Slot reserved for ${date} (${formatHourRange(hour)}). Complete payment within 10 minutes.`
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.turfs.slots(turfId, date),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.mine });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/turfs/${turfId}`)}`);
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
          : "Could not start payment session."
      );
    },
  });

  const bookingBusy = bookMutation.isPending || payMutation.isPending;

  if (turfQuery.isLoading) return <LoadingState message="Loading turf details..." />;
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
    <div className="space-y-8">
      <Link
        href="/turfs"
        className="inline-flex items-center text-sm text-[#8da397] hover:text-[#c8ff4d]"
      >
        ← Back to all turfs
      </Link>

      {/* Turf Header */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 sm:p-7">
        <div className="lg:col-span-2">
          {turf.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={turf.image_url}
              alt={turf.name}
              className="h-64 w-full rounded-2xl object-cover border border-[#1d2f27]"
            />
          ) : (
            <div
              className="h-64 w-full rounded-2xl border border-[#1d2f27]"
              style={{
                background:
                  "radial-gradient(circle,transparent 40px,#eef5ef88 41px 43px,transparent 44px),linear-gradient(90deg,transparent calc(50% - 1px),#eef5ef88 0 calc(50% + 1px),transparent 0),repeating-linear-gradient(90deg,#0f3d25 0 12.5%,#0c331f 0 25%)",
              }}
            />
          )}
        </div>

        <div className="lg:col-span-3 flex flex-col justify-between gap-4">
          <div>
            <h1
              className="text-4xl sm:text-5xl uppercase text-[#c8ff4d]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              {turf.name}
            </h1>
            <p className="mt-2 text-sm text-[#8da397]">
              {turf.area} · {turf.size} · Open{" "}
              {String(turf.open_hour).padStart(2, "0")}:00 –{" "}
              {String(turf.close_hour).padStart(2, "0")}:00
            </p>
            {turf.owner_name && (
              <p className="mt-1 text-xs text-[#8da397]">
                Managed by {turf.owner_name}
              </p>
            )}
            <p className="mt-4 text-sm text-[#eef5ef]/90 leading-relaxed">
              {turf.description || "Football turf available for hourly booking."}
            </p>
          </div>

          <div className="pt-4 border-t border-[#1d2f27] flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-xs uppercase tracking-wide text-[#8da397]">
                Price per hour
              </span>
              <p className="text-2xl font-bold text-[#eef5ef]">
                {formatMoney(turf.price_per_hour)}
              </p>
            </div>
            <span className="rounded-full border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-3 py-1 text-xs font-semibold text-[#c8ff4d]">
              Local time · 10 min unpaid hold
            </span>
          </div>
        </div>
      </div>

      {/* Slots Picker */}
      <section className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2
              className="text-3xl uppercase text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              Pick your slot
            </h2>
            <p className="text-sm text-[#8da397]">
              Booked and active holds are locked automatically by the server.
            </p>
          </div>

          <div>
            <label htmlFor="slot-date" className="block text-xs uppercase text-[#8da397] mb-1">
              Date
            </label>
            <input
              id="slot-date"
              type="date"
              value={date}
              min={getTodayLocalDate()}
              onChange={(e) => {
                setDate(e.target.value);
                setSelectedHour(null);
                setPendingBooking(null);
                setActionSuccess(null);
                setActionError(null);
              }}
              className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
            />
          </div>
        </div>

        {actionError && (
          <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {actionError}
          </div>
        )}

        {actionSuccess && (
          <div className="rounded-xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-4 py-4 text-sm text-[#eef5ef] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{actionSuccess}</span>
            <div className="flex flex-wrap gap-2">
              {pendingBooking && (
                <button
                  type="button"
                  onClick={() => payMutation.mutate(pendingBooking.id)}
                  disabled={bookingBusy}
                  className="rounded-full bg-[#c8ff4d] px-5 py-2 text-xs font-bold text-[#0a1400] hover:brightness-95 cursor-pointer disabled:opacity-50"
                >
                  Pay now
                </button>
              )}
              <Link
                href="/dashboard/player"
                className="rounded-full border border-[#1d2f27] px-4 py-2 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d]"
              >
                My bookings
              </Link>
            </div>
          </div>
        )}

        {slotsQuery.isLoading ? (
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
            description="This turf has no opening hours configured for this day."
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
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                      !slot.available
                        ? "border-[#1d2f27] opacity-35 line-through cursor-not-allowed"
                        : isSelected
                          ? "border-[#fff4cf] bg-[#fff4cf] text-[#171300] shadow-[0_0_24px_#fff4cf55]"
                          : "border-[#1d2f27] bg-[#050b09] text-[#eef5ef] hover:border-[#c8ff4d]"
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
                      {slot.available ? formatMoney(slot.price) : slot.status || "Booked"}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#1d2f27] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#8da397]">
                {selectedHour === null
                  ? "Select a free hour to reserve your slot."
                  : `${date} · ${formatHourRange(selectedHour)} · ${formatMoney(turf.price_per_hour)}`}
              </p>
              <button
                type="button"
                disabled={selectedHour === null || bookingBusy}
                onClick={() => {
                  if (selectedHour !== null) bookMutation.mutate(selectedHour);
                }}
                className="rounded-full bg-[#c8ff4d] px-7 py-3 text-sm font-bold text-[#0a1400] hover:brightness-95 transition disabled:opacity-35 cursor-pointer"
              >
                {bookingBusy ? "Reserving..." : "Book this slot"}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
