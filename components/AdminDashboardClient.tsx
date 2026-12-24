"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatHourRange, formatMoney, getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type {
  AdminStats,
  FeatureRequest,
  PaymentRecord,
  Role,
  Turf,
  User,
} from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import {
  PaginationControls,
  useClientPagination,
} from "@/components/PaginationControls";
import { RequestMessagesDialog } from "@/components/RequestMessagesDialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AdminDashboardClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState<string>("stats");
  const [requestsPage, setRequestsPage] = useState(1);
  const [featuredPage, setFeaturedPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [blockTarget, setBlockTarget] = useState<User | null>(null);
  const [flagTarget, setFlagTarget] = useState<User | null>(null);
  const [flagReason, setFlagReason] = useState("");
  const [chatRequest, setChatRequest] = useState<FeatureRequest | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      const map: Record<string, string> = {
        "admin-stats": "stats",
        "admin-requests": "requests",
        "admin-featured": "featured",
        "admin-users": "users",
        "admin-payments": "payments",
      };
      if (map[hash]) setActiveSection(map[hash]);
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

  const adminTurfsQuery = useQuery({
    queryKey: queryKeys.admin.turfs,
    queryFn: () => apiFetch<{ turfs: Turf[] }>("/admin/turfs"),
    enabled: isAdmin,
  });

  const requestsQuery = useQuery({
    queryKey: queryKeys.admin.requests,
    queryFn: () =>
      apiFetch<{ requests: FeatureRequest[] }>("/admin/feature-requests"),
    enabled: isAdmin,
  });

  const toggleTurfFeaturedMutation = useMutation({
    mutationFn: ({ id, is_featured }: { id: number; is_featured: boolean }) =>
      apiFetch(`/admin/turfs/${id}/featured`, {
        method: "PATCH",
        body: JSON.stringify({ is_featured }),
      }),
    onMutate: () => {
      setActionError(null);
      setActionMessage(null);
    },
    onSuccess: (_res, vars) => {
      setActionMessage(
        vars.is_featured
          ? "Turf added to homepage Featured section."
          : "Turf removed from homepage Featured section."
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError ? err.message : "Could not update featured turf."
      );
    },
  });

  const reviewRequestMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: number;
      status: "Approved" | "Rejected";
    }) =>
      apiFetch(`/admin/feature-requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onMutate: () => {
      setActionError(null);
      setActionMessage(null);
    },
    onSuccess: (_res, vars) => {
      setActionMessage(
        vars.status === "Approved"
          ? "Request approved and featured on the homepage!"
          : "Request rejected."
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiError ? err.message : "Could not review request."
      );
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: number;
      patch: {
        role?: Role;
        is_blocked?: boolean;
        is_featured?: boolean;
        is_flagged?: boolean;
        flag_reason?: string | null;
      };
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
      setBlockTarget(null);
      setFlagTarget(null);
      setFlagReason("");
      setActionMessage(`Updated user #${vars.id}.`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    },
    onError: (err) => {
      setBlockTarget(null);
      setFlagTarget(null);
      setActionError(err instanceof ApiError ? err.message : "Could not update user.");
    },
    onSettled: () => {
      setBusyId(null);
    },
  });

  const stats = statsQuery.data?.stats ?? null;
  const users = usersQuery.data?.users ?? [];
  const payments = paymentsQuery.data?.payments ?? [];
  const allTurfs = adminTurfsQuery.data?.turfs ?? [];
  const featureRequests = requestsQuery.data?.requests ?? [];

  const pagedRequests = useClientPagination(featureRequests, requestsPage, 6);
  const pagedFeatured = useClientPagination(allTurfs, featuredPage, 9);
  const pagedUsers = useClientPagination(users, usersPage, 8);
  const pagedPayments = useClientPagination(payments, paymentsPage, 8);
  const showAll = activeSection === "stats";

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

  return (
    <DashboardShell
      role="admin"
      userName={me?.name}
      avatarUrl={me?.avatar_url}
      title="Admin"
      accent="Control"
      subtitle="Manage user roles, flags, featured listings, owner requests, and payments."
      activeId={activeSection}
      onSelectItem={setActiveSection}
    >
      {/* Scoreboard Stats */}
      {showAll && stats && (
        <section id="admin-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ScoreboardStat
            label="Users"
            value={stats.totalUsers}
            sublabel={`${stats.totalOwners} owners · ${stats.flaggedUsers} flagged · ${stats.blockedUsers} blocked`}
            tone="chalk"
          />
          <ScoreboardStat
            label="Featured"
            value={stats.featuredTurfs}
            sublabel={`${stats.totalTurfs} total turfs`}
            tone="lime"
          />
          <ScoreboardStat
            label="Requests"
            value={stats.pendingFeatureRequests}
            sublabel="waiting review"
            tone="chalk"
          />
          <ScoreboardStat
            label="Total Revenue"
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

      {/* Feature Requests from Owners */}
      {(showAll || activeSection === "requests") && (
      <section id="admin-requests" className="space-y-4">
        <div>
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Owner Feature Requests
          </h2>
          <p className="text-sm text-[#8da397] mt-1">
            Review requests from turf owners, reply via messages, or approve to
            spotlight them on the homepage.
          </p>
        </div>

        {requestsQuery.isLoading ? (
          <LoadingState message="Loading requests..." />
        ) : featureRequests.length === 0 ? (
          <EmptyState
            title="No feature requests yet"
            description="When turf owners ask to be featured on the homepage, their requests appear here."
          />
        ) : (
          <div className="space-y-3">
            {pagedRequests.pageItems.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-[#eef5ef]">
                      {req.request_type === "profile"
                        ? `Profile: ${req.owner_name}`
                        : req.turf_name || `Turf #${req.turf_id}`}
                    </span>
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
                    {req.owner_is_flagged && (
                      <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                        Flagged owner
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8da397]">
                    From {req.owner_name} ({req.owner_email})
                    {req.turf_area ? ` · ${req.turf_area}` : ""}
                  </p>
                  <p className="text-sm text-[#c3d3ca] line-clamp-2">
                    {req.last_message || req.message}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setChatRequest(req)}
                  >
                    Reply ({req.message_count ?? 1})
                  </Button>
                  {req.status !== "Approved" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={reviewRequestMutation.isPending}
                      onClick={() =>
                        reviewRequestMutation.mutate({
                          id: req.id,
                          status: "Approved",
                        })
                      }
                    >
                      Approve & Feature
                    </Button>
                  )}
                  {req.status === "Pending" && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={reviewRequestMutation.isPending}
                      onClick={() =>
                        reviewRequestMutation.mutate({
                          id: req.id,
                          status: "Rejected",
                        })
                      }
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <PaginationControls
              page={pagedRequests.safePage}
              totalPages={pagedRequests.totalPages}
              total={pagedRequests.total}
              startIndex={pagedRequests.startIndex}
              endIndex={pagedRequests.endIndex}
              onPageChange={setRequestsPage}
            />
          </div>
        )}
      </section>
      )}

      {/* Manual Homepage Featured Control */}
      {(showAll || activeSection === "featured") && (
      <section id="admin-featured" className="space-y-4">
        <div>
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Homepage Featured Turfs
          </h2>
          <p className="text-sm text-[#8da397] mt-1">
            Full manual control over which turfs appear in the Featured section
            on the homepage.
          </p>
        </div>

        {adminTurfsQuery.isLoading ? (
          <LoadingState message="Loading turfs..." />
        ) : allTurfs.length === 0 ? (
          <EmptyState
            title="No turfs available"
            description="Once owners add turfs, you can pick which ones to feature here."
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pagedFeatured.pageItems.map((turf) => (
              <div
                key={turf.id}
                className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                  turf.is_featured
                    ? "border-[#c8ff4d] bg-[#102016]"
                    : "border-[#1d2f27] bg-[#0c1713]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#eef5ef] truncate">
                      {turf.name}
                    </p>
                    <p className="text-xs text-[#8da397] truncate">
                      {turf.area} · {turf.size} · {turf.owner_name}
                    </p>
                  </div>
                  {turf.is_featured && (
                    <span className="shrink-0 rounded-full bg-[#c8ff4d] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#081200]">
                      Featured
                    </span>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={turf.is_featured ? "outline" : "default"}
                  disabled={toggleTurfFeaturedMutation.isPending}
                  onClick={() =>
                    toggleTurfFeaturedMutation.mutate({
                      id: turf.id,
                      is_featured: !turf.is_featured,
                    })
                  }
                  className="mt-auto"
                >
                  {turf.is_featured ? "Remove from Home" : "Feature on Home"}
                </Button>
              </div>
              ))}
            </div>
            <PaginationControls
              page={pagedFeatured.safePage}
              totalPages={pagedFeatured.totalPages}
              total={pagedFeatured.total}
              startIndex={pagedFeatured.startIndex}
              endIndex={pagedFeatured.endIndex}
              onPageChange={setFeaturedPage}
            />
          </div>
        )}
      </section>
      )}

      {/* Users Table */}
      {(showAll || activeSection === "users") && (
      <section id="admin-users" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            className="text-2xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Users
          </h2>
          <div className="flex flex-wrap gap-2">
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setUsersPage(1);
              }}
              placeholder="Search name or email..."
              className="h-10 w-56"
            />
            <Select
              value={roleFilter || "__all__"}
              onValueChange={(value) => {
                setRoleFilter(value === "__all__" ? "" : value);
                setUsersPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by role" className="h-10 w-36">
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All roles</SelectItem>
                <SelectItem value="player">player</SelectItem>
                <SelectItem value="owner">owner</SelectItem>
                <SelectItem value="admin">admin</SelectItem>
              </SelectContent>
            </Select>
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
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-[#1d2f27] bg-[#0c1713]">
              <table className="w-full text-left text-sm min-w-[780px]">
                <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                  <tr>
                    <th className="p-4 whitespace-nowrap">User</th>
                    <th className="p-4 whitespace-nowrap">Role</th>
                    <th className="p-4 whitespace-nowrap">Status</th>
                    <th className="p-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d2f27]/70">
                  {pagedUsers.pageItems.map((u) => {
                  const isSelf = me?.id === u.id;
                  const isBusy = busyId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-[#10201a]/40 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {u.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={u.avatar_url}
                              alt={u.name}
                              className="h-10 w-10 rounded-full object-cover border border-[#1d2f27] shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-[#162720] border border-[#1d2f27] flex items-center justify-center text-xs font-bold text-[#c8ff4d] shrink-0">
                              {(u.name || "U")
                                .trim()
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((part) => part[0]?.toUpperCase() || "")
                                .join("")}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[#eef5ef]">
                              {u.name}{" "}
                              {isSelf && <span className="text-xs text-[#c8ff4d]">(you)</span>}
                            </div>
                            <div className="text-xs text-[#8da397]">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Select
                          disabled={isSelf || isBusy}
                          value={u.role}
                          onValueChange={(value) =>
                            updateUserMutation.mutate({
                              id: u.id,
                              patch: { role: value as Role },
                            })
                          }
                        >
                          <SelectTrigger
                            aria-label={`Change role for ${u.name}`}
                            className="h-9 w-28 rounded-lg px-3 text-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="player">player</SelectItem>
                            <SelectItem value="owner">owner</SelectItem>
                            <SelectItem value="admin">admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={u.is_blocked ? "Blocked" : "Active"} />
                          {u.is_flagged && (
                            <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                              Flagged
                            </span>
                          )}
                          {u.is_featured && u.role === "owner" && (
                            <span className="rounded-full bg-[#c8ff4d] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#081200]">
                              Featured
                            </span>
                          )}
                        </div>
                        {u.is_flagged && u.flag_reason && (
                          <p className="mt-1 text-[11px] text-amber-200/80 max-w-[200px] truncate">
                            {u.flag_reason}
                          </p>
                        )}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {u.role === "owner" && (
                            <Button
                              type="button"
                              variant={u.is_featured ? "default" : "outline"}
                              size="sm"
                              disabled={isBusy}
                              onClick={() =>
                                updateUserMutation.mutate({
                                  id: u.id,
                                  patch: { is_featured: !u.is_featured },
                                })
                              }
                            >
                              {u.is_featured ? "Unfeature" : "Feature"}
                            </Button>
                          )}
                          {!isSelf && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => {
                                if (u.is_flagged) {
                                  updateUserMutation.mutate({
                                    id: u.id,
                                    patch: { is_flagged: false },
                                  });
                                } else {
                                  setFlagTarget(u);
                                  setFlagReason(u.flag_reason || "");
                                }
                              }}
                              className={
                                u.is_flagged
                                  ? "border-amber-400/50 text-amber-200"
                                  : ""
                              }
                            >
                              {u.is_flagged ? "Unflag" : "Flag"}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant={u.is_blocked ? "outline" : "destructive"}
                            size="sm"
                            disabled={isSelf || isBusy}
                            onClick={() => setBlockTarget(u)}
                          >
                            {u.is_blocked ? "Unblock" : "Block"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                </tbody>
              </table>
            </div>
            <PaginationControls
              page={pagedUsers.safePage}
              totalPages={pagedUsers.totalPages}
              total={pagedUsers.total}
              startIndex={pagedUsers.startIndex}
              endIndex={pagedUsers.endIndex}
              onPageChange={setUsersPage}
            />
          </div>
        )}
      </section>
      )}

      {/* Payments Ledger */}
      {(showAll || activeSection === "payments") && (
      <section id="admin-payments" className="space-y-4">
        <h2
          className="text-2xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          Payments History
        </h2>

        {payments.length === 0 ? (
          <EmptyState
            title="No payments yet"
            description="Online payments will appear here once players start paying."
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-[#1d2f27] bg-[#0c1713]">
              <table className="w-full text-left text-sm min-w-[820px]">
                <thead className="border-b border-[#1d2f27] text-[11px] font-bold uppercase tracking-wider text-[#8da397]">
                  <tr>
                    <th className="p-4 whitespace-nowrap">Tran ID</th>
                    <th className="p-4 whitespace-nowrap">Player</th>
                    <th className="p-4 whitespace-nowrap">Turf & Slot</th>
                    <th className="p-4 whitespace-nowrap">Amount</th>
                    <th className="p-4 whitespace-nowrap">Payment</th>
                    <th className="p-4 whitespace-nowrap">Booking</th>
                    <th className="p-4 text-right whitespace-nowrap">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d2f27]/70">
                  {pagedPayments.pageItems.map((p) => (
                  <tr key={p.id} className="hover:bg-[#10201a]/40 transition-colors">
                    <td
                      className="p-4 font-mono text-xs text-[#eef5ef] max-w-[190px] truncate"
                      title={p.tran_id}
                    >
                      {p.tran_id}
                    </td>
                    <td className="p-4">
                      <div className="text-[#eef5ef] whitespace-nowrap">{p.player_name}</div>
                      <div className="text-xs text-[#8da397]">{p.player_email}</div>
                    </td>
                    <td className="p-4 text-[#eef5ef] whitespace-nowrap">
                      {p.turf_name} · {p.booking_date} ({formatHourRange(p.booking_hour)})
                    </td>
                    <td className="p-4 font-semibold text-[#fff4cf] whitespace-nowrap">
                      {formatMoney(p.amount)}
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <StatusBadge status={p.booking_status} />
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      {p.status === "Paid" && (
                        <a
                          href={`/api/payments/invoice/${p.booking_id}`}
                          className="inline-flex h-8 items-center justify-center rounded-full border border-[#c8ff4d]/45 bg-[#102016] px-4 text-xs font-semibold text-[#c8ff4d] hover:bg-[#162d1f] transition-colors whitespace-nowrap"
                        >
                          PDF
                        </a>
                      )}
                    </td>
                  </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls
              page={pagedPayments.safePage}
              totalPages={pagedPayments.totalPages}
              total={pagedPayments.total}
              startIndex={pagedPayments.startIndex}
              endIndex={pagedPayments.endIndex}
              onPageChange={setPaymentsPage}
            />
          </div>
        )}
      </section>
      )}

      {/* Flag User Dialog */}
      <Dialog
        open={Boolean(flagTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setFlagTarget(null);
            setFlagReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flag {flagTarget?.role}?</DialogTitle>
            <DialogDescription>
              Flag <strong className="text-[#eef5ef]">{flagTarget?.name}</strong>{" "}
              ({flagTarget?.email}) so it&apos;s visible on your admin panel and
              their dashboard.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label
              htmlFor="flag-reason"
              className="text-xs font-semibold uppercase tracking-wider text-[#8da397]"
            >
              Reason (optional)
            </label>
            <Input
              id="flag-reason"
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="e.g. Repeated no-shows or misleading listing info"
              maxLength={300}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFlagTarget(null);
                setFlagReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={updateUserMutation.isPending}
              onClick={() => {
                if (flagTarget) {
                  updateUserMutation.mutate({
                    id: flagTarget.id,
                    patch: {
                      is_flagged: true,
                      flag_reason: flagReason.trim() || null,
                    },
                  });
                }
              }}
            >
              {updateUserMutation.isPending ? "Saving..." : "Flag account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin <-> Owner Messaging Dialog */}
      <RequestMessagesDialog
        role="admin"
        request={chatRequest}
        onClose={() => setChatRequest(null)}
      />

      {/* Block / Unblock Confirmation Dialog (shadcn/ui) */}
      <Dialog
        open={Boolean(blockTarget)}
        onOpenChange={(open) => {
          if (!open) setBlockTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {blockTarget?.is_blocked ? "Unblock user?" : "Block user?"}
            </DialogTitle>
            <DialogDescription>
              {blockTarget?.is_blocked
                ? `Let ${blockTarget.name} (${blockTarget.email}) sign in and use BookMyTurf again.`
                : `Stop ${blockTarget?.name} (${blockTarget?.email}) from signing in until you unblock them.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBlockTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={blockTarget?.is_blocked ? "default" : "destructive"}
              disabled={updateUserMutation.isPending}
              onClick={() => {
                if (blockTarget) {
                  updateUserMutation.mutate({
                    id: blockTarget.id,
                    patch: { is_blocked: !blockTarget.is_blocked },
                  });
                }
              }}
            >
              {blockTarget?.is_blocked ? "Unblock account" : "Block account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
