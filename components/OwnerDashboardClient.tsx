"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type {
  Booking,
  FeatureRequest,
  FeatureRequestType,
  OwnerStats,
  Turf,
  User,
} from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import { RequestMessagesDialog } from "@/components/RequestMessagesDialog";
import { TurfImageManager } from "@/components/TurfImageManager";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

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
  const [deleteTarget, setDeleteTarget] = useState<Turf | null>(null);
  const [photosTarget, setPhotosTarget] = useState<Turf | null>(null);

  const [reqType, setReqType] = useState<FeatureRequestType>("turf");
  const [reqTurfId, setReqTurfId] = useState<string>("");
  const [reqMessage, setReqMessage] = useState("");
  const [chatRequest, setChatRequest] = useState<FeatureRequest | null>(null);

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

  const requestsQuery = useQuery({
    queryKey: queryKeys.owner.requests,
    queryFn: () =>
      apiFetch<{ requests: FeatureRequest[] }>("/owner/feature-requests"),
    enabled: isOwner,
  });

  const createRequestMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ request: FeatureRequest }>("/owner/feature-requests", {
        method: "POST",
        body: JSON.stringify({
          request_type: reqType,
          turf_id: reqType === "turf" ? Number(reqTurfId) : null,
          message: reqMessage,
        }),
      }),
    onMutate: () => {
      setActionError(null);
      setActionMessage(null);
    },
    onSuccess: () => {
      setReqMessage("");
      setActionMessage("Feature request sent to the admin!");
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.requests });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError
          ? err.details?.map((d) => d.message).join(" · ") || err.message
          : "Could not send request."
      );
    },
  });

  const cancelRequestMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/owner/feature-requests/${id}`, { method: "DELETE" }),
    onMutate: () => {
      setActionError(null);
      setActionMessage(null);
    },
    onSuccess: () => {
      setActionMessage("Feature request cancelled.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.requests });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError ? err.message : "Could not cancel request."
      );
    },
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
      setDeleteTarget(null);
      setActionMessage("Turf deleted.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.owner.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setDeleteTarget(null);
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
        description={`You're signed in as a ${user.role}. Ask an admin to switch your account to owner.`}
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
  const featureRequests = requestsQuery.data?.requests ?? [];

  return (
    <DashboardShell
      role="owner"
      userName={user?.name}
      avatarUrl={user?.avatar_url}
      title="Owner"
      accent="Dashboard"
      subtitle="Manage your football grounds, approve paid bookings, and track revenue."
      activeId="stats"
    >
      {user?.is_flagged && (
        <div className="rounded-2xl border border-amber-400/45 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">
          <strong>Account notice:</strong> Your account has been flagged by an
          admin.{user.flag_reason ? ` Reason: ${user.flag_reason}` : ""}
        </div>
      )}
      {user?.is_featured && (
        <div className="rounded-2xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-5 py-3.5 text-sm text-[#eef5ef]">
          <strong>Featured owner:</strong> Your profile is currently spotlighted
          on the homepage.
        </div>
      )}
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
          <div className="space-y-1.5">
            <Label htmlFor="turf-name">Turf name</Label>
            <Input
              id="turf-name"
              required
              placeholder="Turf name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="turf-area">Area</Label>
            <Input
              id="turf-area"
              required
              placeholder="Area (e.g. Mirpur)"
              value={form.area}
              onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="turf-size">Pitch size</Label>
            <Select
              value={form.size}
              onValueChange={(value) => setForm((f) => ({ ...f, size: value }))}
            >
              <SelectTrigger id="turf-size">
                <SelectValue placeholder="Select size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5-a-side">5-a-side</SelectItem>
                <SelectItem value="6-a-side">6-a-side</SelectItem>
                <SelectItem value="7-a-side">7-a-side</SelectItem>
                <SelectItem value="11-a-side">11-a-side</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="turf-price">Price per hour (BDT)</Label>
            <Input
              id="turf-price"
              required
              type="number"
              min="0"
              placeholder="1200"
              value={form.price_per_hour}
              onChange={(e) => setForm((f) => ({ ...f, price_per_hour: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="turf-open">Open hour (0–23)</Label>
            <Input
              id="turf-open"
              required
              type="number"
              min="0"
              max="23"
              value={form.open_hour}
              onChange={(e) => setForm((f) => ({ ...f, open_hour: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="turf-close">Close hour (1–24)</Label>
            <Input
              id="turf-close"
              required
              type="number"
              min="1"
              max="24"
              value={form.close_hour}
              onChange={(e) => setForm((f) => ({ ...f, close_hour: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
            <Label htmlFor="turf-image">Image URL (optional)</Label>
            <Input
              id="turf-image"
              placeholder="https://..."
              value={form.image_url}
              onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
            <Label htmlFor="turf-desc">Description</Label>
            <Textarea
              id="turf-desc"
              rows={2}
              placeholder="Short description (mention lights, parking, washrooms)"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <Button type="submit" disabled={saveTurfMutation.isPending}>
              {saveTurfMutation.isPending
                ? "Saving..."
                : editingId
                  ? "Update turf"
                  : "Create turf"}
            </Button>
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
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className="text-2xl uppercase text-[#c8ff4d]"
                        style={{ fontFamily: "Anton, sans-serif" }}
                      >
                        {turf.name}
                      </h3>
                      {turf.is_featured && (
                        <span className="rounded-full bg-[#c8ff4d] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#081200]">
                          Featured
                        </span>
                      )}
                    </div>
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
                <div className="mt-auto flex flex-wrap gap-2 pt-3 border-t border-dashed border-[#1d2f27]">
                  <button
                    type="button"
                    onClick={() => startEdit(turf)}
                    className="rounded-full border border-[#1d2f27] px-4 py-1.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotosTarget(turf)}
                    className="rounded-full border border-[#c8ff4d]/40 bg-[#102016] px-4 py-1.5 text-xs font-semibold text-[#c8ff4d] hover:bg-[#162d1f] cursor-pointer"
                  >
                    Photos ({turf.images?.length ?? 0})
                  </button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={busyId === turf.id}
                    onClick={() => setDeleteTarget(turf)}
                  >
                    Delete
                  </Button>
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
          <Select
            value={statusFilter || "__all__"}
            onValueChange={(value) =>
              setStatusFilter(value === "__all__" ? "" : value)
            }
          >
            <SelectTrigger aria-label="Filter bookings by status" className="h-10 w-44">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All statuses</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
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
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                <tr>
                  <th className="p-4 whitespace-nowrap">Turf</th>
                  <th className="p-4 whitespace-nowrap">Player</th>
                  <th className="p-4 whitespace-nowrap">Slot</th>
                  <th className="p-4 whitespace-nowrap">Amount</th>
                  <th className="p-4 whitespace-nowrap">Status</th>
                  <th className="p-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1d2f27]/70">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#10201a]/40 transition-colors">
                    <td className="p-4 font-semibold text-[#eef5ef] whitespace-nowrap">
                      {b.turf_name}
                    </td>
                    <td className="p-4">
                      <div className="text-[#eef5ef] whitespace-nowrap">{b.player_name}</div>
                      <div className="text-xs text-[#8da397]">{b.player_email}</div>
                    </td>
                    <td className="p-4 text-[#eef5ef] whitespace-nowrap">
                      {b.date} · {formatHourRange(b.hour)}
                    </td>
                    <td className="p-4 font-semibold text-[#fff4cf] whitespace-nowrap">
                      {formatMoney(b.amount)}
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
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
                            className="inline-flex h-8 items-center justify-center rounded-full bg-[#c8ff4d] px-4 text-xs font-bold text-[#0a1400] hover:bg-[#b8f03d] disabled:opacity-50 cursor-pointer whitespace-nowrap"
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
                            className="inline-flex h-8 items-center justify-center rounded-full border border-sky-400/50 bg-sky-500/10 px-4 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            Complete
                          </button>
                        )}
                        {["Paid", "Approved", "Completed"].includes(b.status) && (
                          <a
                            href={`/api/payments/invoice/${b.id}`}
                            className="inline-flex h-8 items-center justify-center rounded-full border border-[#c8ff4d]/45 bg-[#102016] px-4 text-xs font-semibold text-[#c8ff4d] hover:bg-[#162d1f] transition-colors whitespace-nowrap"
                          >
                            Invoice
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Request Featured Spot + Admin Messaging */}
      <section
        id="owner-featured"
        className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 sm:p-7 space-y-6"
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
            Homepage Spotlight
          </p>
          <h2
            className="text-2xl uppercase text-[#eef5ef] mt-1"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Request Featured Spot
          </h2>
          <p className="mt-1 text-sm text-[#8da397]">
            Ask the admin to feature one of your turfs or your owner profile on
            the homepage, and chat directly through the message box.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createRequestMutation.mutate();
          }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4 sm:p-5"
        >
          <div className="space-y-1.5">
            <Label htmlFor="req-type">What should be featured?</Label>
            <Select
              value={reqType}
              onValueChange={(v) => setReqType(v as FeatureRequestType)}
            >
              <SelectTrigger id="req-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="turf">One of my turfs</SelectItem>
                <SelectItem value="profile">My owner profile</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {reqType === "turf" && (
            <div className="space-y-1.5">
              <Label htmlFor="req-turf">Choose turf</Label>
              <Select value={reqTurfId} onValueChange={setReqTurfId}>
                <SelectTrigger id="req-turf">
                  <SelectValue placeholder="Pick a turf" />
                </SelectTrigger>
                <SelectContent>
                  {turfs.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name} ({t.area})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="md:col-span-2 space-y-1.5">
            <Label htmlFor="req-message">Message to admin</Label>
            <Textarea
              id="req-message"
              required
              rows={2}
              minLength={5}
              maxLength={1000}
              value={reqMessage}
              onChange={(e) => setReqMessage(e.target.value)}
              placeholder="Tell the admin why players will love your pitch (e.g. new floodlights, fresh grass, weekend availability)."
            />
          </div>

          <div>
            <Button
              type="submit"
              disabled={
                createRequestMutation.isPending ||
                (reqType === "turf" && !reqTurfId) ||
                reqMessage.trim().length < 5
              }
            >
              {createRequestMutation.isPending ? "Sending..." : "Send request"}
            </Button>
          </div>
        </form>

        {/* Submitted Requests */}
        {requestsQuery.isLoading ? (
          <LoadingState message="Loading your requests..." />
        ) : featureRequests.length === 0 ? (
          <EmptyState
            title="No feature requests yet"
            description="Send a request above to pitch your turf or profile for the homepage spotlight."
          />
        ) : (
          <div className="space-y-3">
            {featureRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="font-bold text-[#eef5ef]">
                      {req.request_type === "profile"
                        ? "Owner Profile Spotlight"
                        : req.turf_name || `Turf #${req.turf_id}`}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        req.status === "Approved"
                          ? "bg-[#c8ff4d] text-[#081200]"
                          : req.status === "Rejected"
                            ? "bg-[#2a1212] text-red-200 border border-red-400/40"
                            : "bg-[#162720] text-[#fff4cf] border border-[#fff4cf]/35"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#c3d3ca] line-clamp-2">
                    {req.last_message || req.message}
                  </p>
                  {req.admin_note && (
                    <p className="text-xs text-[#c8ff4d]">
                      Admin note: {req.admin_note}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setChatRequest(req)}
                  >
                    Messages ({req.message_count ?? 1})
                  </Button>
                  {req.status === "Pending" && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={cancelRequestMutation.isPending}
                      onClick={() => cancelRequestMutation.mutate(req.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Turf Multi-Image Cloudinary Gallery Manager */}
      <TurfImageManager
        turf={
          photosTarget
            ? turfs.find((t) => t.id === photosTarget.id) ?? photosTarget
            : null
        }
        onClose={() => setPhotosTarget(null)}
      />

      {/* Owner <-> Admin Messaging Dialog */}
      <RequestMessagesDialog
        role="owner"
        request={chatRequest}
        onClose={() => setChatRequest(null)}
      />

      {/* Delete Turf Confirmation Dialog (shadcn/ui) */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete turf?</DialogTitle>
            <DialogDescription>
              This permanently removes{" "}
              <strong className="text-[#eef5ef]">{deleteTarget?.name}</strong>.
              Turfs with existing bookings cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              Keep turf
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteTurfMutation.isPending}
              onClick={() => {
                if (deleteTarget) deleteTurfMutation.mutate(deleteTarget.id);
              }}
            >
              {deleteTurfMutation.isPending ? "Deleting..." : "Yes, delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
