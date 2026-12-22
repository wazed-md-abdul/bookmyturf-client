"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney } from "@/lib/auth";
import type { Booking, User } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { StatusBadge } from "@/components/StatusBadge";

export function PlayerDashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentQuery = searchParams.get("payment");

  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const me = await apiFetch<{ user: User }>("/auth/me");
      setUser(me.user);
      const res = await apiFetch<{ bookings: Booking[] }>("/bookings/mine");
      setBookings(res.bookings);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login?next=/dashboard/player");
        return;
      }
      setError(
        err instanceof ApiError ? err.message : "Could not load your bookings."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePay(bookingId: number) {
    setActionError(null);
    setBusyId(bookingId);
    try {
      const res = await apiFetch<{ gatewayUrl: string }>("/payments/init", {
        method: "POST",
        body: JSON.stringify({ booking_id: bookingId }),
      });
      window.location.href = res.gatewayUrl;
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Could not start payment."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(bookingId: number) {
    setActionError(null);
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Cancelled" }),
      });
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Could not cancel booking."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <LoadingState message="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const activeCount = bookings.filter((b) =>
    ["Pending", "Paid", "Approved"].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const totalSpent = bookings
    .filter((b) => ["Paid", "Approved", "Completed"].includes(b.status))
    .reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-4xl sm:text-5xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Player <span className="text-[#c8ff4d]">Dashboard</span>
          </h1>
          <p className="mt-1 text-sm text-[#8da397]">
            Welcome, {user?.name}. Track your bookings and payments here.
          </p>
        </div>
        <Link
          href="/turfs"
          className="inline-flex justify-center rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] hover:brightness-95"
        >
          Book a turf
        </Link>
      </div>

      {paymentQuery === "success" && (
        <div className="rounded-2xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-5 py-4 text-sm text-[#eef5ef]">
          Payment verified by the server! Your booking is now marked Paid and waiting for owner approval.
        </div>
      )}
      {paymentQuery === "failed" && (
        <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-5 py-4 text-sm text-red-200">
          Payment was not completed or could not be verified. Pending slots stay held for 10 minutes.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5">
          <p className="text-xs uppercase tracking-wide text-[#8da397]">Total Bookings</p>
          <p className="mt-2 text-3xl font-bold text-[#eef5ef]">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5">
          <p className="text-xs uppercase tracking-wide text-[#8da397]">Active / Upcoming</p>
          <p className="mt-2 text-3xl font-bold text-[#c8ff4d]">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5">
          <p className="text-xs uppercase tracking-wide text-[#8da397]">Total Paid ({completedCount} played)</p>
          <p className="mt-2 text-3xl font-bold text-[#fff4cf]">{formatMoney(totalSpent)}</p>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {actionError}
        </div>
      )}

      {/* Bookings list */}
      <section className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          My Bookings
        </h2>

        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Pick a football turf and reserve your first hour."
            action={
              <Link
                href="/turfs"
                className="inline-block rounded-full bg-[#c8ff4d] px-5 py-2 text-sm font-bold text-[#0a1400]"
              >
                Browse turfs
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4">
            {bookings.map((booking) => {
              const canPay = booking.status === "Pending";
              const canCancel = ["Pending", "Paid", "Approved"].includes(booking.status);
              const isBusy = busyId === booking.id;

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <Link
                        href={`/turfs/${booking.turf_id}`}
                        className="text-xl uppercase text-[#c8ff4d] hover:underline"
                        style={{ fontFamily: "Anton, sans-serif" }}
                      >
                        {booking.turf_name || `Turf #${booking.turf_id}`}
                      </Link>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="text-sm text-[#eef5ef]">
                      {booking.date} · {formatHourRange(booking.hour)} · {formatMoney(booking.amount)}
                    </p>
                    <p className="text-xs text-[#8da397]">
                      {booking.turf_area}
                      {booking.turf_size ? ` · ${booking.turf_size}` : ""}
                      {booking.payment_status ? ` · Payment: ${booking.payment_status}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canPay && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePay(booking.id)}
                        className="rounded-full bg-[#c8ff4d] px-5 py-2 text-xs font-bold text-[#0a1400] hover:brightness-95 disabled:opacity-50 cursor-pointer"
                      >
                        {isBusy ? "Starting..." : "Pay now"}
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCancel(booking.id)}
                        className="rounded-full border border-red-400/40 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
