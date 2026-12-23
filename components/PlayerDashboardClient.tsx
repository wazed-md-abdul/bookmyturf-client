"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Booking, User } from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import { MatchTicketCard } from "@/components/MatchTicketCard";
import { ScoreboardStat } from "@/components/ScoreboardStat";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { StatusBadge } from "@/components/StatusBadge";

export function PlayerDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const paymentQuery = searchParams.get("payment");
  const tranId = searchParams.get("tran_id");

  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login?next=/dashboard/player");
    }
  }, [meQuery.error, router]);

  const user = meQuery.data?.user ?? null;

  const bookingsQuery = useQuery({
    queryKey: queryKeys.bookings.mine,
    queryFn: () => apiFetch<{ bookings: Booking[] }>("/bookings/mine"),
    enabled: Boolean(user),
  });

  const payMutation = useMutation({
    mutationFn: (bookingId: number) =>
      apiFetch<{ gatewayUrl: string }>("/payments/init", {
        method: "POST",
        body: JSON.stringify({ booking_id: bookingId }),
      }),
    onMutate: (bookingId) => {
      setActionError(null);
      setBusyId(bookingId);
    },
    onSuccess: (res) => {
      window.location.href = res.gatewayUrl;
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError ? err.message : "Could not start payment."
      );
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: number) =>
      apiFetch(`/bookings/${bookingId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Cancelled" }),
      }),
    onMutate: (bookingId) => {
      setActionError(null);
      setBusyId(bookingId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.mine });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError ? err.message : "Could not cancel booking."
      );
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  if (meQuery.isLoading || (user && bookingsQuery.isLoading)) {
    return <LoadingState message="Loading your dashboard..." />;
  }

  if (meQuery.error) {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      return <LoadingState message="Redirecting to sign in..." />;
    }
    return (
      <ErrorState
        message={
          meQuery.error instanceof ApiError
            ? meQuery.error.message
            : "Could not load your account."
        }
        onRetry={() => meQuery.refetch()}
      />
    );
  }

  if (bookingsQuery.error) {
    return (
      <ErrorState
        message={
          bookingsQuery.error instanceof ApiError
            ? bookingsQuery.error.message
            : "Could not load your bookings."
        }
        onRetry={() => bookingsQuery.refetch()}
      />
    );
  }

  const bookings = bookingsQuery.data?.bookings ?? [];
  const activeCount = bookings.filter((b) =>
    ["Pending", "Paid", "Approved"].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const totalSpent = bookings
    .filter((b) => ["Paid", "Approved", "Completed"].includes(b.status))
    .reduce((sum, b) => sum + b.amount, 0);

  return (
    <DashboardShell
      role={user?.role ?? "player"}
      userName={user?.name}
      title="Player"
      accent="Dashboard"
      subtitle="Track your match tickets, pending holds, and verified payments."
      items={[
        { id: "stats", label: "Overview", href: "#player-stats" },
        { id: "tickets", label: "Match tickets", href: "#player-tickets" },
      ]}
      action={
        <Link
          href="/turfs"
          className="inline-flex justify-center rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] hover:brightness-95"
        >
          Book a turf
        </Link>
      }
    >
      {paymentQuery === "success" && (
        <div className="rounded-2xl border border-[#c8ff4d]/45 bg-[#c8ff4d]/10 px-5 py-4 text-sm text-[#eef5ef]">
          <strong>Payment verified!</strong> Your booking is now Paid and waiting
          for owner approval.{tranId ? ` (Ref: ${tranId})` : ""}
        </div>
      )}
      {paymentQuery === "failed" && (
        <div className="rounded-2xl border border-red-400/35 bg-[#120b0b] px-5 py-4 text-sm text-red-200">
          Payment was not completed or could not be verified. Pending holds
          expire after 10 minutes.{tranId ? ` (Ref: ${tranId})` : ""}
        </div>
      )}

      {/* Scoreboard Stats */}
      <section id="player-stats" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ScoreboardStat label="Total Bookings" value={bookings.length} tone="chalk" />
        <ScoreboardStat label="Active / Upcoming" value={activeCount} tone="lime" />
        <ScoreboardStat
          label="Total Paid"
          value={totalSpent}
          prefix="৳"
          sublabel={`${completedCount} matches completed`}
          tone="flood"
        />
      </section>

      {actionError && (
        <div className="rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-3 text-sm text-red-200">
          {actionError}
        </div>
      )}

      {/* Match-ticket Bookings */}
      <section id="player-tickets" className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          My match tickets
        </h2>

        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Pick a football turf and lock your first hour under the lights."
            action={
              <Link
                href="/turfs"
                className="inline-block rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400]"
              >
                Browse turfs
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const canPay = booking.status === "Pending";
              const canCancel = ["Pending", "Paid", "Approved"].includes(booking.status);
              const isBusy = busyId === booking.id;

              return (
                <MatchTicketCard
                  key={booking.id}
                  stub={
                    <>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8da397]">
                        Match fee
                      </p>
                      <p className="scoreboard-num text-3xl text-[#fff4cf] leading-none">
                        {formatMoney(booking.amount)}
                      </p>
                      <div className="pt-2 flex flex-col gap-2">
                        {canPay && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => payMutation.mutate(booking.id)}
                            className="w-full rounded-full bg-[#c8ff4d] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0a1400] hover:brightness-95 disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy && payMutation.isPending ? "Starting..." : "Pay now"}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => cancelMutation.mutate(booking.id)}
                            className="w-full rounded-full border border-red-400/40 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </>
                  }
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <Link
                      href={`/turfs/${booking.turf_id}`}
                      className="text-2xl uppercase text-[#c8ff4d] hover:underline"
                      style={{ fontFamily: "Anton, sans-serif" }}
                    >
                      {booking.turf_name || `Turf #${booking.turf_id}`}
                    </Link>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="mt-2 text-sm font-medium text-[#eef5ef]">
                    {booking.date} · {formatHourRange(booking.hour)}
                  </p>
                  <p className="mt-1 text-xs text-[#8da397]">
                    {booking.turf_area}
                    {booking.turf_size ? ` · ${booking.turf_size}` : ""}
                    {booking.payment_status ? ` · Payment: ${booking.payment_status}` : ""}
                  </p>
                  {booking.payment_tran_id && (
                    <p className="mt-2 font-mono text-[11px] text-[#8da397]/90">
                      Ref: {booking.payment_tran_id}
                    </p>
                  )}
                </MatchTicketCard>
              );
            })}
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
