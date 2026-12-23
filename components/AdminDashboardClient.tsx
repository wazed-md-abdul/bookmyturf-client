"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { AdminStats, PaymentRecord, Role, User } from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import { ScoreboardStat } from "@/components/ScoreboardStat";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { StatusBadge } from "@/components/StatusBadge";

export function AdminDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login?next=/dashboard/admin");
    }
  }, [meQuery.error, router]);

  const me = meQuery.data?.user ?? null;
  const isAdmin = me?.role === "admin";

  const statsQuery = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => apiFetch<{ stats: AdminStats }>("/admin/stats"),
    enabled: isAdmin,
  });

  const userFilters = { role: roleFilter, search: search.trim() };

  const usersQuery = useQuery({
    queryKey: queryKeys.admin.users(userFilters),
    queryFn: () => {
      const params = new URLSearchParams();
      if (userFilters.role) params.set("role", userFilters.role);
      if (userFilters.search) params.set("search", userFilters.search);
      return apiFetch<{ users: User[] }>(`/admin/users?${params.toString()}`);
    },
    enabled: isAdmin,
    placeholderData: keepPreviousData,
  });

  const paymentsQuery = useQuery({
    queryKey: queryKeys.admin.payments,
    queryFn: () => apiFetch<{ payments: PaymentRecord[] }>("/admin/payments"),
    enabled: isAdmin,
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: number;
      patch: { role?: Role; is_blocked?: boolean };
    }) =>
      apiFetch(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onMutate: ({ id }) => {
      setActionError(null);
      setActionMessage(null);
      setBusyId(id);
    },
    onSuccess: (_res, vars) => {
      setActionMessage(`Updated user #${vars.id}.`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Could not update user.");
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  if (meQuery.isLoading || (isAdmin && (statsQuery.isLoading || paymentsQuery.isLoading))) {
    return <LoadingState message="Loading admin dashboard..." />;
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
            : "Could not load admin dashboard."
        }
        onRetry={() => meQuery.refetch()}
      />
    );
  }

  if (me && !isAdmin) {
    return (
      <EmptyState
        title="Admin access required"
        description={`You are signed in as a ${me.role}.`}
        action={
          <Link
            href={getDashboardPath(me.role)}
            className="inline-block rounded-full bg-[#c8ff4d] px-5 py-2 text-sm font-bold text-[#0a1400]"
          >
            Go to your dashboard
          </Link>
        }
      />
    );
  }

  const queryError = statsQuery.error || usersQuery.error || paymentsQuery.error;
  if (queryError) {
    return (
      <ErrorState
        message={
          queryError instanceof ApiError
            ? queryError.message
            : "Could not load admin data."
        }
        onRetry={() => {
          void statsQuery.refetch();
          void usersQuery.refetch();
          void paymentsQuery.refetch();
        }}
      />
    );
  }

  const stats = statsQuery.data?.stats ?? null;
  const users = usersQuery.data?.users ?? [];
  const payments = paymentsQuery.data?.payments ?? [];

  return (
    <DashboardShell
      role="admin"
      userName={me?.name}
      title="Admin"
      accent="Control"
      subtitle="Manage user roles, block accounts, and audit verified payments."
      items={[
        { id: "stats", label: "Overview", href: "#admin-stats" },
        { id: "users", label: "Users", href: "#admin-users" },
        { id: "payments", label: "Payments", href: "#admin-payments" },
      ]}
    >
      {/* Scoreboard Stats */}
      {stats && (
        <section id="admin-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ScoreboardStat
            label="Users"
            value={stats.totalUsers}
            sublabel={`${stats.totalOwners} owners · ${stats.blockedUsers} blocked`}
            tone="chalk"
          />
          <ScoreboardStat label="Turfs" value={stats.totalTurfs} tone="chalk" />
          <ScoreboardStat
            label="Bookings"
            value={stats.totalBookings}
            sublabel={`${stats.activeBookings} active`}
            tone="lime"
          />
          <ScoreboardStat
            label="Verified Revenue"
            value={stats.totalRevenue}
            prefix="৳"
            sublabel={`${stats.paidPayments} paid`}
            tone="flood"
          />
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

      {/* Users Table */}
      <section id="admin-users" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Users
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="rounded-xl border border-[#1d2f27] bg-[#0c1713] px-3.5 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-[#1d2f27] bg-[#0c1713] px-3.5 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
            >
              <option value="">All roles</option>
              <option value="player">player</option>
              <option value="owner">owner</option>
              <option value="admin">admin</option>
            </select>
          </div>
        </div>

        {usersQuery.isLoading ? (
          <LoadingState message="Loading users..." />
        ) : users.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try a different search or role filter."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#1d2f27] bg-[#0c1713]">
            <table className="w-full text-left text-sm min-w-[660px]">
              <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1d2f27]/70">
                {users.map((u) => {
                  const isSelf = me?.id === u.id;
                  const isBusy = busyId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#10201a]/40 transition-colors">
                      <td className="p-4">
                        <div className="font-semibold text-[#eef5ef]">
                          {u.name}{" "}
                          {isSelf && <span className="text-xs text-[#c8ff4d]">(you)</span>}
                        </div>
                        <div className="text-xs text-[#8da397]">{u.email}</div>
                      </td>
                      <td className="p-4">
                        <select
                          disabled={isSelf || isBusy}
                          value={u.role}
                          onChange={(e) =>
                            updateUserMutation.mutate({
                              id: u.id,
                              patch: { role: e.target.value as Role },
                            })
                          }
                          className="rounded-lg border border-[#1d2f27] bg-[#050b09] px-2.5 py-1.5 text-xs text-[#eef5ef] disabled:opacity-50"
                        >
                          <option value="player">player</option>
                          <option value="owner">owner</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <StatusBadge status={u.is_blocked ? "Blocked" : "Active"} />
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            updateUserMutation.mutate({
                              id: u.id,
                              patch: { is_blocked: !u.is_blocked },
                            })
                          }
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold border disabled:opacity-40 cursor-pointer ${
                            u.is_blocked
                              ? "border-[#c8ff4d]/50 text-[#c8ff4d] hover:bg-[#c8ff4d]/10"
                              : "border-red-400/40 text-red-200 hover:bg-red-500/10"
                          }`}
                        >
                          {u.is_blocked ? "Unblock" : "Block"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payments Ledger */}
      <section id="admin-payments" className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          Verified Payments Ledger
        </h2>

        {payments.length === 0 ? (
          <EmptyState
            title="No payments yet"
            description="Online payments will appear here once players start paying."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#1d2f27] bg-[#0c1713]">
            <table className="w-full text-left text-sm min-w-[740px]">
              <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                <tr>
                  <th className="p-4">Tran ID</th>
                  <th className="p-4">Player</th>
                  <th className="p-4">Turf & Slot</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Booking</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1d2f27]/70">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#10201a]/40 transition-colors">
                    <td className="p-4 font-mono text-xs text-[#eef5ef]">{p.tran_id}</td>
                    <td className="p-4">
                      <div className="text-[#eef5ef]">{p.player_name}</div>
                      <div className="text-xs text-[#8da397]">{p.player_email}</div>
                    </td>
                    <td className="p-4 text-[#eef5ef]">
                      {p.turf_name} · {p.booking_date} ({formatHourRange(p.booking_hour)})
                    </td>
                    <td className="p-4 font-semibold text-[#fff4cf]">
                      {formatMoney(p.amount)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-4">
                      <StatusBadge status={p.booking_status} />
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
