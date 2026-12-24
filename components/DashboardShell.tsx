"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/lib/types";

export interface TeamSheetItem {
  id: string;
  label: string;
  href: string;
}

/**
 * Single source of truth for dashboard sidebar items so every dashboard view
 * and /profile show the exact same navigation links and labels.
 */
export function getDashboardNavItems(role: Role): TeamSheetItem[] {
  if (role === "admin") {
    return [
      { id: "stats", label: "Overview", href: "/dashboard/admin#admin-stats" },
      { id: "requests", label: "Feature requests", href: "/dashboard/admin#admin-requests" },
      { id: "featured", label: "Featured turfs", href: "/dashboard/admin#admin-featured" },
      { id: "users", label: "Users", href: "/dashboard/admin#admin-users" },
      { id: "payments", label: "Payments", href: "/dashboard/admin#admin-payments" },
      { id: "profile", label: "Edit profile", href: "/profile" },
    ];
  }
  if (role === "owner") {
    return [
      { id: "stats", label: "Overview", href: "/dashboard/owner#owner-stats" },
      { id: "form", label: "Add / Edit turf", href: "/dashboard/owner#owner-form" },
      { id: "turfs", label: "My turfs", href: "/dashboard/owner#owner-turfs" },
      { id: "bookings", label: "Bookings", href: "/dashboard/owner#owner-bookings" },
      { id: "featured", label: "Get featured", href: "/dashboard/owner#owner-featured" },
      { id: "profile", label: "Edit profile", href: "/profile" },
    ];
  }
  return [
    { id: "stats", label: "Overview", href: "/dashboard/player#player-stats" },
    { id: "bookings", label: "My Bookings", href: "/dashboard/player#player-tickets" },
    { id: "profile", label: "Edit profile", href: "/profile" },
  ];
}

/**
 * Calm, readable team-sheet shell shared by player, owner, and admin dashboards.
 * Designed with less motion than the home page for fast daily management.
 */
export function DashboardShell({
  role,
  userName,
  avatarUrl,
  title,
  accent,
  subtitle,
  items,
  activeId,
  onSelectItem,
  action,
  children,
}: {
  role: Role;
  userName?: string;
  avatarUrl?: string | null;
  title: string;
  accent: string;
  subtitle: string;
  items?: TeamSheetItem[];
  activeId?: string;
  onSelectItem?: (itemId: string) => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  const navItems = items ?? getDashboardNavItems(role);
  const [liveActiveId, setLiveActiveId] = useState<string>(
    activeId ?? navItems[0]?.id ?? ""
  );

  // When controlled by a dashboard tab switcher, mirror activeId directly
  const effectiveActiveId = onSelectItem && activeId ? activeId : liveActiveId;

  // Sync active sidebar highlight from URL hash (and scroll only in uncontrolled mode)
  useEffect(() => {
    if (onSelectItem) return;
    if (activeId === "profile") {
      setLiveActiveId("profile");
      return;
    }

    const hashItems = navItems
      .map((item) => {
        const hashIdx = item.href.indexOf("#");
        return hashIdx >= 0
          ? { id: item.id, sectionId: item.href.slice(hashIdx + 1) }
          : null;
      })
      .filter((x): x is { id: string; sectionId: string } => x !== null);

    const syncFromHash = () => {
      const currentHash = window.location.hash.replace(/^#/, "");
      if (!currentHash) return;
      const match = hashItems.find((x) => x.sectionId === currentHash);
      if (match) setLiveActiveId(match.id);
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);

    return () => {
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, [activeId, onSelectItem, role]); // eslint-disable-line react-hooks/exhaustive-deps

  const initials = (userName || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 lg:gap-8 page-enter">
      {/* Team-sheet sidebar */}
      <aside className="lg:sticky lg:top-[116px] self-start rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 space-y-5">
        <div className="border-b border-dashed border-[#1d2f27] pb-4 flex items-center gap-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={userName || "Profile picture"}
              className="h-11 w-11 rounded-full object-cover border border-[#c8ff4d] shrink-0"
            />
          ) : (
            <div className="h-11 w-11 rounded-full bg-[#162720] border border-[#1d2f27] flex items-center justify-center text-sm font-bold text-[#c8ff4d] shrink-0">
              {initials || "U"}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#c8ff4d]">
              Team Sheet · {role}
            </p>
            <p className="mt-1 text-base font-bold text-[#eef5ef] truncate">
              {userName || "Account"}
            </p>
          </div>
        </div>

        <nav aria-label="Dashboard sections" className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => {
            const isActive = item.id === effectiveActiveId;
            const cls = isActive
              ? "shrink-0 text-left rounded-xl border border-[#c8ff4d] bg-[#c8ff4d] px-4 py-2.5 text-sm font-bold text-[#081200] transition-colors cursor-pointer"
              : "shrink-0 text-left rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm font-medium text-[#c3d3ca] hover:border-[#c8ff4d] hover:text-[#c8ff4d] transition-colors cursor-pointer";

            const isRouteOnly = item.href === "/profile" || !item.href.includes("#");

            if (onSelectItem && !isRouteOnly) {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    onSelectItem(item.id);
                    const hashIdx = item.href.indexOf("#");
                    if (hashIdx >= 0) {
                      const nextHash = item.href.slice(hashIdx);
                      window.history.replaceState(null, "", nextHash);
                    }
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={cls}
                >
                  {item.label}
                </button>
              );
            }

            return item.href.startsWith("/") ? (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setLiveActiveId(item.id)}
                className={cls}
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setLiveActiveId(item.id)}
                className={cls}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="pt-2 border-t border-[#1d2f27] flex flex-col gap-2">
          <Link
            href="/turfs"
            className="text-xs font-semibold text-[#8da397] hover:text-[#eef5ef] transition-colors"
          >
            ← Browse turfs
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-[#8da397] hover:text-[#eef5ef] transition-colors"
          >
            ← Home page
          </Link>
        </div>
      </aside>

      {/* Main dashboard column */}
      <div className="min-w-0 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1d2f27] pb-5">
          <div>
            <h1
              className="text-4xl sm:text-5xl uppercase text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              {title} <span className="text-[#c8ff4d]">{accent}</span>
            </h1>
            <p className="mt-1.5 text-sm text-[#8da397]">{subtitle}</p>
          </div>
          {action}
        </div>

        {children}
      </div>
    </div>
  );
}
