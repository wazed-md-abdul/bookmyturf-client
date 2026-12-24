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
import {
  PaginationControls,
  useClientPagination,
} from "@/components/PaginationControls";
import { ScoreboardStat } from "@/components/ScoreboardStat";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PlayerDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const paymentQuery = searchParams.get("payment");
  const tranId = searchParams.get("tran_id");

  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [activeSection, setActiveSection] = useState<string>("stats");
  const [bookingsPage, setBookingsPage] = useState(1);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash === "player-tickets") setActiveSection("bookings");
      else if (hash === "player-stats") setActiveSection("stats");
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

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
      setCancelTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.mine });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setCancelTarget(null);
      setActionError(
        err instanceof ApiError ? err.message : "Could not cancel booking."
      );
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  const bookings = bookingsQuery.data?.bookings ?? [];
  const pagedBookings = useClientPagination(bookings, bookingsPage, 5);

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

  const activeCount = bookings.filter((b) =>
    ["Pending", "Paid", "Approved"].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === "Completed").length;
  const totalSpent = bookings
    .filter((b) => ["Paid", "Approved", "Completed"].includes(b.status))
    .reduce((sum, b) => sum + b.amount, 0);
  const showAll = activeSection === "stats";

  return (
    <DashboardShell
      role={user?.role ?? "player"}
      userName={user?.name}
      avatarUrl={user?.avatar_url}
      title="Player"
      accent="Dashboard"
      subtitle="See all your upcoming games, past matches, and payments."
      activeId={activeSection}
      onSelectItem={setActiveSection}
      action={
        <Link
          href="/turfs"
          className="inline-flex justify-center rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] hover:brightness-95"
        >
          Book a turf
        </Link>
      }
    >
      {user && user.is_flagged && (
        <div className="rounded-2xl border border-amber-400/45 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">
          <strong>Account notice:</strong> Your account has been flagged by an
          admin.{user.flag_reason ? ` Reason: ${user.flag_reason}` : ""}
        </div>
      )}
      {user && !user.profile_completed && (
        <div className="rounded-2xl border border-[#fff4cf]/40 bg-[#fff4cf]/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#fff4cf]">
          <span>
            <strong>Finish your profile to book a game.</strong> Add your phone
            number and area so ground owners can reach you.
          </span>
          <Link
            href="/profile?required=booking"
            className="shrink-0 inline-flex justify-center rounded-full bg-[#c8ff4d] px-5 py-2 text-xs font-bold text-[#081200]"
          >
            Complete profile
          </Link>
        </div>
      )}
      {paymentQuery === "success" && (
        <div className="rounded-2xl border border-[#c8ff4d]/45 bg-[#c8ff4d]/10 px-5 py-4 text-sm text-[#eef5ef]">
          <strong>Payment received!</strong> Your booking is now Paid and waiting
          for the owner to confirm your match.{tranId ? ` (Ref: ${tranId})` : ""}
        </div>
      )}
      {paymentQuery === "failed" && (
        <div className="rounded-2xl border border-red-400/35 bg-[#120b0b] px-5 py-4 text-sm text-red-200">
          Your payment didn&apos;t go through. You can try again within 10 minutes
          before the time opens back up.{tranId ? ` (Ref: ${tranId})` : ""}
        </div>
      )}

      {/* Scoreboard Stats */}
      {showAll && (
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
      )}

      {actionError && (
        <div className="rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-3 text-sm text-red-200">
          {actionError}
        </div>
      )}

      {/* Match-ticket Bookings */}
      {(showAll || activeSection === "bookings") && (
      <section id="player-tickets" className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          My Bookings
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
            {pagedBookings.pageItems.map((booking) => {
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
                            className="w-full h-9 inline-flex items-center justify-center rounded-full bg-[#c8ff4d] px-4 text-xs font-bold uppercase tracking-wider text-[#0a1400] hover:bg-[#b8f03d] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {isBusy && payMutation.isPending ? "Starting..." : "Pay now"}
                          </button>
                        )}
                        {["Paid", "Approved", "Completed"].includes(booking.status) && (
                          <a
                            href={`/api/payments/invoice/${booking.id}`}
                            className="w-full h-9 inline-flex items-center justify-center rounded-full border border-[#c8ff4d]/45 bg-[#102016] px-4 text-xs font-bold uppercase tracking-wider text-[#c8ff4d] hover:bg-[#162d1f] transition-colors whitespace-nowrap"
                          >
                            Invoice PDF
                          </a>
                        )}
                        {canCancel && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setCancelTarget(booking)}
                            className="w-full h-9 whitespace-nowrap"
                          >
                            Cancel
                          </Button>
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
            <PaginationControls
              page={pagedBookings.safePage}
              totalPages={pagedBookings.totalPages}
              total={pagedBookings.total}
              startIndex={pagedBookings.startIndex}
              endIndex={pagedBookings.endIndex}
              onPageChange={setBookingsPage}
            />
          </div>
        )}
      </section>
      )}

      {/* Cancel Booking Confirmation Dialog (shadcn/ui) */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this booking?</DialogTitle>
            <DialogDescription>
              This frees the slot so other teams can book it. This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          {cancelTarget && (
            <div className="rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4 text-sm space-y-1">
              <p className="font-bold text-[#c8ff4d]">
                {cancelTarget.turf_name || `Turf #${cancelTarget.turf_id}`}
              </p>
              <p className="text-[#eef5ef]">
                {cancelTarget.date} · {formatHourRange(cancelTarget.hour)}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelTarget(null)}
            >
              Keep booking
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() => {
                if (cancelTarget) cancelMutation.mutate(cancelTarget.id);
              }}
            >
              {cancelMutation.isPending ? "Cancelling..." : "Yes, cancel booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
