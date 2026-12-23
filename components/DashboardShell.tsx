"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/types";

interface TeamSheetItem {
  id: string;
  label: string;
  href: string;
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
  action,
  children,
}: {
  role: Role;
  userName?: string;
  avatarUrl?: string | null;
  title: string;
  accent: string;
  subtitle: string;
  items: TeamSheetItem[];
  action?: ReactNode;
  children: ReactNode;
}) {
  const initials = (userName || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 lg:gap-8 page-enter">
      {/* Team-sheet sidebar */}
      <aside className="lg:sticky lg:top-[96px] self-start rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-5 space-y-5">
        <div className="border-b border-dashed border-[#1d2f27] pb-4 flex items-center gap-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={userName || "Profile picture"}
              className="h-11 w-11 rounded-full object-cover border border-[#c8ff4d]/40 shrink-0"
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
          {items.map((item) => {
            const cls =
              "shrink-0 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm font-medium text-[#c3d3ca] hover:border-[#c8ff4d] hover:text-[#c8ff4d] transition-colors";
            return item.href.startsWith("/") ? (
              <Link key={item.id} href={item.href} className={cls}>
                {item.label}
              </Link>
            ) : (
              <a key={item.id} href={item.href} className={cls}>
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
