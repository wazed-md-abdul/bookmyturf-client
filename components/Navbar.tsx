"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";

function NavbarFallback() {
  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 w-full bg-[#050b09] border-b border-[#1d2f27]">
        <div className="w-full h-[76px] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center leading-none shrink-0">
            <span
              className="text-2xl sm:text-[30px] tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-[#1d2f27] bg-[#0c1713] p-1.5">
            <Link
              href="/"
              className="inline-flex items-center rounded-full bg-[#c8ff4d] px-6 py-2.5 text-[15px] font-bold text-[#081200]"
            >
              Home
            </Link>
            <Link
              href="/turfs"
              className="inline-flex items-center rounded-full px-6 py-2.5 text-[15px] font-semibold text-[#eef5ef]"
            >
              Turfs
            </Link>
            <Link
              href="/login"
              className="ml-1 inline-flex items-center rounded-full bg-[#c8ff4d] px-6 py-2.5 text-[15px] font-bold text-[#081200]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>
      <div className="h-[76px]" aria-hidden="true" />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <NavbarContent />
    </Suspense>
  );
}

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(1, y / maxScroll) : 0);
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  // Close account dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  const user = data?.user ?? null;

  const logoutMutation = useMutation({
    mutationFn: () => apiFetch("/auth/logout", { method: "POST" }),
    onSettled: () => {
      queryClient.clear();
      setMenuOpen(false);
      setAccountOpen(false);
      router.push("/login");
      router.refresh();
    },
  });

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const dashboardHref = user ? getDashboardPath(user.role) : null;
  const dashboardActive = dashboardHref ? isActive(dashboardHref) : false;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Account";

  const pillItemClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-full px-6 py-2.5 text-[15px] transition-colors whitespace-nowrap ${
      active
        ? "bg-[#c8ff4d] font-bold text-[#081200]"
        : "font-semibold text-[#eef5ef] hover:bg-[#162720]"
    }`;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 w-full bg-[#050b09] transition-colors duration-200 ${
          scrolled ? "border-b border-[#1d2f27]" : "border-b border-[#1d2f27]/60"
        }`}
      >
        {/* Solid scroll progress bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 bottom-0 h-[2px] w-full origin-left bg-[#c8ff4d]"
          style={{
            transform: `scaleX(${scrollProgress})`,
            opacity: scrollProgress > 0.01 ? 1 : 0,
          }}
        />

        <div className="w-full h-[76px] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            onClick={() => {
              setMenuOpen(false);
              setAccountOpen(false);
            }}
            className="flex items-center leading-none shrink-0"
          >
            <span
              className="text-2xl sm:text-[30px] tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>

          {/* Solid pill dock (desktop, no icons) */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1.5 rounded-full border border-[#1d2f27] bg-[#0c1713] p-1.5"
          >
            <Link href="/" className={pillItemClass(isActive("/"))}>
              Home
            </Link>

            <Link href="/turfs" className={pillItemClass(isActive("/turfs"))}>
              Turfs
            </Link>

            {/* Role-locked dashboard link (only shown when signed in) */}
            {!isLoading && user && dashboardHref && (
              <Link
                href={dashboardHref}
                className={pillItemClass(dashboardActive)}
              >
                {user.role === "player" ? "My Bookings" : "Dashboard"}
              </Link>
            )}

            {/* Right primary solid button */}
            {!isLoading && user && dashboardHref ? (
              <div ref={accountRef} className="relative ml-1">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="inline-flex items-center rounded-full bg-[#162720] border border-[#1d2f27] px-6 py-2.5 text-[15px] font-semibold text-[#eef5ef] hover:border-[#c8ff4d] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="max-w-[120px] truncate">{firstName}</span>
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+12px)] w-56 rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-2"
                  >
                    <div className="px-3.5 py-2.5 border-b border-[#1d2f27] mb-1.5 flex items-center gap-3">
                      {user.avatar_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.avatar_url}
                          alt={user.name}
                          className="h-9 w-9 rounded-full object-cover border border-[#c8ff4d]/40 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#eef5ef] truncate">
                          {user.name}
                        </p>
                        <span className="mt-1 inline-block rounded-full bg-[#c8ff4d] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#081200]">
                          {user.role}
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#eef5ef] hover:bg-[#162720] transition-colors"
                    >
                      Edit profile
                    </Link>
                    <Link
                      href={dashboardHref}
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#eef5ef] hover:bg-[#162720] transition-colors"
                    >
                      {user.role === "player" ? "My Bookings" : "My Dashboard"}
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={logoutMutation.isPending}
                      onClick={() => logoutMutation.mutate()}
                      className="w-full text-left rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-300 hover:bg-[#2a1212] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {logoutMutation.isPending ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                )}
              </div>
            ) : !isLoading ? (
              <Link
                href="/login"
                className="ml-1 inline-flex items-center justify-center rounded-full bg-[#c8ff4d] px-7 py-2.5 text-[15px] font-bold text-[#081200] hover:bg-[#b8f03d] transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
            ) : (
              <div className="ml-1 h-10 w-24 rounded-full bg-[#1d2f27]" />
            )}
          </nav>

          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="md:hidden rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2.5 text-[15px] font-semibold text-[#c8ff4d] cursor-pointer"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden w-full border-t border-[#1d2f27] bg-[#050b09] px-5 py-4 space-y-2.5">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className={`block rounded-2xl px-5 py-3.5 text-base ${
                isActive("/")
                  ? "bg-[#c8ff4d] font-bold text-[#081200]"
                  : "border border-[#1d2f27] bg-[#0c1713] font-semibold text-[#eef5ef]"
              }`}
            >
              Home
            </Link>

            <Link
              href="/turfs"
              onClick={() => setMenuOpen(false)}
              className={`block rounded-2xl px-5 py-3.5 text-base ${
                isActive("/turfs")
                  ? "bg-[#c8ff4d] font-bold text-[#081200]"
                  : "border border-[#1d2f27] bg-[#0c1713] font-semibold text-[#eef5ef]"
              }`}
            >
              Turfs
            </Link>

            {!isLoading && user && dashboardHref && (
              <Link
                href={dashboardHref}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-2xl px-5 py-3.5 text-base ${
                  dashboardActive
                    ? "bg-[#c8ff4d] font-bold text-[#081200]"
                    : "border border-[#1d2f27] bg-[#0c1713] font-semibold text-[#eef5ef]"
                }`}
              >
                {user.role === "player" ? "My Bookings" : "Dashboard"}
              </Link>
            )}

            <div className="pt-3 mt-2 border-t border-[#1d2f27]">
              {!isLoading && user ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-2xl border border-[#1d2f27] bg-[#0c1713] px-5 py-3.5">
                    <span className="text-[15px] font-semibold text-[#eef5ef] truncate">
                      {user.name}
                    </span>
                    <span className="rounded-full bg-[#c8ff4d] px-3 py-0.5 text-xs font-bold capitalize text-[#081200]">
                      {user.role}
                    </span>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full rounded-full border border-[#1d2f27] bg-[#0c1713] py-3.5 text-center text-[15px] font-semibold text-[#eef5ef]"
                  >
                    Edit profile
                  </Link>
                  <button
                    type="button"
                    disabled={logoutMutation.isPending}
                    onClick={() => logoutMutation.mutate()}
                    className="w-full rounded-full border border-red-400/40 bg-[#2a1212] py-3.5 text-[15px] font-bold text-red-200 cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : !isLoading ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-[#1d2f27] bg-[#0c1713] py-3.5 text-center text-[15px] font-semibold text-[#eef5ef]"
                  >
                    Register
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-[#c8ff4d] py-3.5 text-center text-[15px] font-bold text-[#081200]"
                  >
                    Sign in
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </header>

      {/* Spacer matching fixed navbar height */}
      <div className="h-[76px]" aria-hidden="true" />
    </>
  );
}
