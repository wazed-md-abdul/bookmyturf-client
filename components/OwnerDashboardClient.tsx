"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Booking, OwnerStats, Turf, User } from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import { ScoreboardStat } from "@/components/ScoreboardStat";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { StatusBadge } from "@/components/StatusBadge";

const EMPTY_FORM = {
  name: "",
  area: "",
  size: "5-a-side",
  price_per_hour: "1200",
  open_hour: "6",
  close_hour: "23",
  description: "",
  image_url: "",
};

interface TurfPayload {
  name: string;
  area: string;
  size: string;
  price_per_hour: number;
  open_hour: number;
  close_hour: number;
  description: string;
  image_url: string | null;
}

export function OwnerDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login?next=/dashboard/owner");
    }
  }, [meQuery.error, router]);

  const user = meQuery.data?.user ?? null;
  const isOwner = user?.role === "owner";

  const statsQuery = useQuery({
    queryKey: queryKeys.owner.stats,
    queryFn: () => apiFetch<{ stats: OwnerStats }>("/owner/stats"),
    enabled: isOwner,
  });

  const turfsQuery = useQuery({
    queryKey: queryKeys.owner.turfs,
    queryFn: () => apiFetch<{ turfs: Turf[] }>("/owner/turfs"),
    enabled: isOwner,
  });

  const bookingsQuery = useQuery({
    queryKey: queryKeys.owner.bookings(statusFilter),
    queryFn: () =>
      apiFetch<{ bookings: Booking[] }>(
        `/owner/bookings${statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : ""}`
      ),
    enabled: isOwner,
  });

  function startEdit(turf: Turf) {
    setEditingId(turf.id);
    setForm({
      name: turf.name,
      area: turf.area,
      size: turf.size,
      price_per_hour: String(turf.price_per_hour),
      open_hour: String(turf.open_hour),
      close_hour: String(turf.close_hour),
      description: turf.description || "",
      image_url: turf.image_url || "",
    });
    setActionError(null);
    setActionMessage(null);
    document.getElementById("owner-form")?.scrollIntoView({ behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  const saveTurfMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number | null; payload: TurfPayload }) =>
      id
        ? apiFetch(`/turfs/${id}`, { method: "PATCH", body: JSON.stringify(payload) })
        : apiFetch("/turfs", { method: "POST", body: JSON.stringify(payload) }),
    onMutate: () => {
      setActionError(null);
      setActionMessage(null);
    },
    onSuccess: (_res, vars) => {
      setActionMessage(
        vars.id ? "Turf updated successfully." : "Turf created successfully."
      );
      resetForm();
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? err.details?.map((d) => d.message).join(" · ") || err.message
          : "Could not save turf."
      );
    },
  });

  const deleteTurfMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/turfs/${id}`, { method: "DELETE" }),
    onMutate: (id) => {
      setActionError(null);
      setActionMessage(null);
      setBusyId(id);
    },
    onSuccess: () => {
      setActionMessage("Turf deleted.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Could not delete turf.");
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  const bookingStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "Approved" | "Completed" }) =>
      apiFetch(`/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onMutate: ({ id }) => {
      setActionError(null);
      setActionMessage(null);
      setBusyId(id);
    },
    onSuccess: (_res, vars) => {
      setActionMessage(`Booking #${vars.id} marked as ${vars.status}.`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.all });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Could not update booking.");
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  function handleSaveTurf(e: FormEvent) {
    e.preventDefault();
    const payload: TurfPayload = {
      name: form.name,
      area: form.area,
      size: form.size,
      price_per_hour: Number(form.price_per_hour),
      open_hour: Number(form.open_hour),
      close_hour: Number(form.close_hour),
      description: form.description,
      image_url: form.image_url.trim() === "" ? null : form.image_url.trim(),
    };
    saveTurfMutation.mutate({ id: editingId, payload });
  }

  if (meQuery.isLoading || (isOwner && (statsQuery.isLoading || turfsQuery.isLoading))) {
    return <LoadingState message="Loading owner dashboard..." />;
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
            : "Could not load owner dashboard."
        }
        onRetry={() => meQuery.refetch()}
      />
    );
  }

  if (user && !isOwner) {
    return (
      <EmptyState
        title="Owner access required"
        description={`You are signed in as a ${user.role}. Ask an admin to grant owner access.`}
        action={
          <Link
            href={getDashboardPath(user.role)}
            className="inline-block rounded-full bg-[#c8ff4d] px-5 py-2 text-sm font-bold text-[#0a1400]"
          >
            Go to your dashboard
          </Link>
        }
      />
    );
  }

  const queryError = statsQuery.error || turfsQuery.error || bookingsQuery.error;
  if (queryError) {
    return (
      <ErrorState
        message={
          queryError instanceof ApiError
            ? queryError.message
            : "Could not load owner data."
        }
        onRetry={() => {
          void statsQuery.refetch();
          void turfsQuery.refetch();
          void bookingsQuery.refetch();
        }}
      />
    );
  }

  const stats = statsQuery.data?.stats ?? null;
  const turfs = turfsQuery.data?.turfs ?? [];
  const bookings = bookingsQuery.data?.bookings ?? [];

  return (
    <DashboardShell
      role="owner"
      userName={user?.name}
      title="Owner"
      accent="Dashboard"
      subtitle="Manage your football grounds, approve paid bookings, and track revenue."
      items={[
        { id: "stats", label: "Overview", href: "#owner-stats" },
        { id: "form", label: editingId ? "Edit turf" : "Add turf", href: "#owner-form" },
        { id: "turfs", label: "My turfs", href: "#owner-turfs" },
        { id: "bookings", label: "Bookings", href: "#owner-bookings" },
      ]}
    >
      {/* Scoreboard Stats */}
      {stats && (
        <section id="owner-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ScoreboardStat label="My Turfs" value={stats.totalTurfs} tone="chalk" />
          <ScoreboardStat label="Needs Approval" value={stats.pendingApprovals} tone="lime" />
          <ScoreboardStat label="Completed" value={stats.completedBookings} tone="chalk" />
          <ScoreboardStat label="Revenue" value={stats.revenue} prefix="৳" tone="flood" />
        </section>
      )}

      {actionMessage && (
        <div className="rounded-xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-4 py-3 text-sm text-[#eef5ef]">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-3 text-sm text-red-200">
          {actionError}
        </div>
      )}

      {/* Add / Edit Turf Form */}
      <section
        id="owner-form"
        className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 sm:p-7"
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            {editingId ? "Edit Turf" : "Add a Turf"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#8da397] hover:text-[#eef5ef] cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        <form
          onSubmit={handleSaveTurf}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Turf name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <input
            required
            placeholder="Area (e.g. Mirpur)"
            value={form.area}
            onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <select
            value={form.size}
            onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          >
            <option value="5-a-side">5-a-side</option>
            <option value="6-a-side">6-a-side</option>
            <option value="7-a-side">7-a-side</option>
            <option value="11-a-side">11-a-side</option>
          </select>
          <input
            required
            type="number"
            min="0"
            placeholder="Price per hour (BDT)"
            value={form.price_per_hour}
            onChange={(e) => setForm((f) => ({ ...f, price_per_hour: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <input
            required
            type="number"
            min="0"
            max="23"
            placeholder="Open hour (0-23)"
            value={form.open_hour}
            onChange={(e) => setForm((f) => ({ ...f, open_hour: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <input
            required
            type="number"
            min="1"
            max="24"
            placeholder="Close hour (1-24)"
            value={form.close_hour}
            onChange={(e) => setForm((f) => ({ ...f, close_hour: e.target.value }))}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <input
            placeholder="Image URL (optional, https://...)"
            value={form.image_url}
            onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
            className="sm:col-span-2 lg:col-span-3 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <textarea
            rows={2}
            placeholder="Short description (mention lights, parking, washrooms)"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="sm:col-span-2 lg:col-span-3 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          />
          <div>
            <button
              type="submit"
              disabled={saveTurfMutation.isPending}
              className="rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] hover:brightness-95 disabled:opacity-50 cursor-pointer"
            >
              {saveTurfMutation.isPending
                ? "Saving..."
                : editingId
                  ? "Update turf"
                  : "Create turf"}
            </button>
          </div>
        </form>
      </section>

      {/* Owner Turfs List */}
      <section id="owner-turfs" className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          Your Turfs
        </h2>

        {turfs.length === 0 ? (
          <EmptyState
            title="No turfs listed yet"
            description="Use the form above to add your first football pitch."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {turfs.map((turf) => (
              <div
                key={turf.id}
                className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3
                      className="text-2xl uppercase text-[#c8ff4d]"
                      style={{ fontFamily: "Anton, sans-serif" }}
                    >
                      {turf.name}
                    </h3>
                    <p className="text-sm text-[#8da397]">
                      {turf.area} · {turf.size}
                    </p>
                  </div>
                  <p className="scoreboard-num text-2xl text-[#fff4cf]">
                    {formatMoney(turf.price_per_hour)}
                  </p>
                </div>
                <p className="text-xs text-[#8da397]">
                  Hours: {String(turf.open_hour).padStart(2, "0")}:00 –{" "}
                  {String(turf.close_hour).padStart(2, "0")}:00
                </p>
                <div className="mt-auto flex gap-2 pt-3 border-t border-dashed border-[#1d2f27]">
                  <button
                    type="button"
                    onClick={() => startEdit(turf)}
                    className="rounded-full border border-[#1d2f27] px-4 py-1.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === turf.id}
                    onClick={() => deleteTurfMutation.mutate(turf.id)}
                    className="rounded-full border border-red-400/40 px-4 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Incoming Bookings Table */}
      <section id="owner-bookings" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Incoming Bookings
          </h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#1d2f27] bg-[#0c1713] px-3.5 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          >
            <option value="">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
            <option value="Approved">Approved</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {bookingsQuery.isLoading ? (
          <LoadingState message="Loading bookings..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="Paid player bookings will appear here for your approval."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#1d2f27] bg-[#0c1713]">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                <tr>
                  <th className="p-4">Turf</th>
                  <th className="p-4">Player</th>
                  <th className="p-4">Slot</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1d2f27]/70">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#10201a]/40 transition-colors">
                    <td className="p-4 font-semibold text-[#eef5ef]">{b.turf_name}</td>
                    <td className="p-4">
                      <div className="text-[#eef5ef]">{b.player_name}</div>
                      <div className="text-xs text-[#8da397]">{b.player_email}</div>
                    </td>
                    <td className="p-4 text-[#eef5ef]">
                      {b.date} · {formatHourRange(b.hour)}
                    </td>
                    <td className="p-4 font-semibold text-[#fff4cf]">
                      {formatMoney(b.amount)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {b.status === "Paid" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() =>
                            bookingStatusMutation.mutate({
                              id: b.id,
                              status: "Approved",
                            })
                          }
                          className="rounded-full bg-[#c8ff4d] px-4 py-1.5 text-xs font-bold text-[#0a1400] hover:brightness-95 disabled:opacity-50 cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {b.status === "Approved" && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() =>
                            bookingStatusMutation.mutate({
                              id: b.id,
                              status: "Completed",
                            })
                          }
                          className="rounded-full border border-sky-400/50 bg-sky-500/10 px-4 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
