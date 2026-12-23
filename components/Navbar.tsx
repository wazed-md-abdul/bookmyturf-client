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
        {/* Mobile bar */}
        <div className="md:hidden h-[68px] px-5 flex items-center justify-between">
          <Link href="/" className="leading-none">
            <span
              className="text-2xl tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>
          <span className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2 text-sm font-semibold text-[#c8ff4d]">
            Menu
          </span>
        </div>

        {/* Desktop split header */}
        <div className="hidden md:grid grid-cols-[auto_1fr] h-[104px]">
          <Link
            href="/"
            className="flex items-center px-8 lg:px-12 border-r border-[#1d2f27] bg-[#050b09] shrink-0"
          >
            <span
              className="text-[32px] lg:text-[38px] leading-none tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>
          <div className="flex flex-col min-w-0">
            <div className="h-[38px] bg-[#0c1713] border-b border-[#1d2f27] px-6 lg:px-10 flex items-center justify-between">
              <span className="text-xs font-medium text-[#8da397]">
                Book hourly · Online payment
              </span>
              <div className="flex items-center gap-4">
                <Link href="/login" className="text-xs font-semibold text-[#eef5ef]">
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-[#c8ff4d] px-4 py-1 text-xs font-bold text-[#081200]"
                >
                  Register
                </Link>
              </div>
            </div>
            <div className="h-[66px] bg-[#050b09] px-6 lg:px-10 py-2 flex items-center justify-end gap-2">
              <Link
                href="/"
                className="rounded-full bg-[#c8ff4d] px-5 py-2 text-[13px] font-bold uppercase tracking-[0.06em] text-[#081200]"
              >
                Home
              </Link>
              <Link
                href="/turfs"
                className="rounded-full px-5 py-2 text-[13px] font-bold uppercase tracking-[0.06em] text-[#eef5ef]"
              >
                Turfs
              </Link>
              <Link
                href="/#how-it-works"
                className="rounded-full px-5 py-2 text-[13px] font-bold uppercase tracking-[0.06em] text-[#eef5ef]"
              >
                How it works
              </Link>
              <Link
                href="/#faq"
                className="rounded-full px-5 py-2 text-[13px] font-bold uppercase tracking-[0.06em] text-[#eef5ef]"
              >
                FAQ
              </Link>
            </div>
          </div>
        </div>
      </header>
      <div className="h-[68px] md:h-[104px]" aria-hidden="true" />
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

  const [scrollProgress, setScrollProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(maxScroll > 0 ? Math.min(1, y / maxScroll) : 0);
    };
    const syncHash = () => setActiveHash(window.location.hash || "");
    updateScroll();
    syncHash();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    window.addEventListener("hashchange", syncHash);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
      window.removeEventListener("hashchange", syncHash);
    };
  }, [pathname]);

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAccountOpen(false);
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

  const dashboardHref = user ? getDashboardPath(user.role) : null;
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Account";
  const initials = (user?.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const isHomeActive = pathname === "/" && activeHash !== "#how-it-works" && activeHash !== "#faq";
  const isTurfsActive = pathname === "/turfs" || pathname.startsWith("/turfs/");
  const isHowActive = pathname === "/" && activeHash === "#how-it-works";
  const isFaqActive = pathname === "/" && activeHash === "#faq";
  const isDashboardActive = dashboardHref
    ? pathname === dashboardHref || pathname.startsWith(`${dashboardHref}/`)
    : false;

  const navItems: Array<{ href: string; label: string; active: boolean; hash?: string }> = [
    { href: "/", label: "Home", active: isHomeActive, hash: "" },
    { href: "/turfs", label: "Turfs", active: isTurfsActive },
    { href: "/#how-it-works", label: "How it works", active: isHowActive, hash: "#how-it-works" },
    { href: "/#faq", label: "FAQ", active: isFaqActive, hash: "#faq" },
    ...(!isLoading && user && dashboardHref
      ? [
          {
            href: dashboardHref,
            label: user.role === "player" ? "My Bookings" : "Dashboard",
            active: isDashboardActive,
          },
        ]
      : []),
  ];

  const mainLinkClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-full px-5 py-2 my-1 text-[13px] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap ${
      active
        ? "bg-[#c8ff4d] text-[#081200]"
        : "text-[#eef5ef] hover:bg-[#0f1f18] hover:text-[#c8ff4d]"
    }`;

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 w-full bg-[#050b09] border-b border-[#1d2f27]">
        {/* Mobile topbar (collapses utility row cleanly into dropdown) */}
        <div className="md:hidden h-[68px] px-5 flex items-center justify-between gap-4">
          <Link
            href="/"
            onClick={() => {
              setMenuOpen(false);
              setActiveHash("");
            }}
            className="leading-none shrink-0"
          >
            <span
              className="text-2xl tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2 text-sm font-semibold text-[#c8ff4d] cursor-pointer"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>

        {/* Desktop split sports-site header (brand spans both rows vertically) */}
        <div className="hidden md:grid grid-cols-[auto_1fr] h-[104px]">
          <Link
            href="/"
            onClick={() => {
              setAccountOpen(false);
              setActiveHash("");
            }}
            className="flex items-center px-8 lg:px-12 border-r border-[#1d2f27] bg-[#050b09] shrink-0"
          >
            <span
              className="text-[32px] lg:text-[38px] leading-none tracking-wide text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>

          <div className="flex flex-col min-w-0">
            {/* Compact top utility row */}
            <div className="h-[38px] bg-[#0c1713] border-b border-[#1d2f27] px-6 lg:px-10 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[#8da397] whitespace-nowrap">
                Book hourly · Online payment
              </span>

              <div className="flex items-center gap-4 shrink-0">
                {!isLoading && user && dashboardHref ? (
                  <div ref={accountRef} className="relative">
                    <button
                      type="button"
                      aria-expanded={accountOpen}
                      aria-haspopup="menu"
                      onClick={() => setAccountOpen((v) => !v)}
                      className="inline-flex items-center gap-2 rounded-full border border-[#1d2f27] bg-[#050b09] pl-1 pr-3 py-0.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {user.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.avatar_url}
                          alt={user.name}
                          className="h-5 w-5 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span className="h-5 w-5 rounded-full bg-[#162720] flex items-center justify-center text-[10px] font-bold text-[#c8ff4d] shrink-0">
                          {initials || "U"}
                        </span>
                      )}
                      <span className="max-w-[120px] truncate">{firstName}</span>
                    </button>

                    {accountOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 top-[calc(100%+10px)] w-56 rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-2 z-50"
                      >
                        <div className="px-3 py-2.5 border-b border-[#1d2f27] mb-1.5">
                          <p className="text-sm font-semibold text-[#eef5ef] truncate">
                            {user.name}
                          </p>
                          <span className="mt-1 inline-block rounded-full bg-[#c8ff4d] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#081200]">
                            {user.role}
                          </span>
                        </div>
                        <Link
                          href="/profile"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-[#eef5ef] hover:bg-[#162720] transition-colors"
                        >
                          Edit profile
                        </Link>
                        <Link
                          href={dashboardHref}
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-[#eef5ef] hover:bg-[#162720] transition-colors"
                        >
                          {user.role === "player" ? "My Bookings" : "My Dashboard"}
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={logoutMutation.isPending}
                          onClick={() => logoutMutation.mutate()}
                          className="w-full text-left rounded-xl px-3 py-2 text-sm font-semibold text-red-300 hover:bg-[#2a1212] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {logoutMutation.isPending ? "Signing out..." : "Sign out"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : !isLoading ? (
                  <>
                    <Link
                      href="/login"
                      className="text-xs font-semibold text-[#eef5ef] hover:text-[#c8ff4d] transition-colors whitespace-nowrap"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex items-center justify-center rounded-full bg-[#c8ff4d] px-4 py-1 text-xs font-bold text-[#081200] hover:bg-[#b8f03d] transition-colors whitespace-nowrap"
                    >
                      Register
                    </Link>
                  </>
                ) : (
                  <div className="h-5 w-28 rounded-full bg-[#1d2f27]" />
                )}
              </div>
            </div>

            {/* Bold uppercase main navigation row (right-aligned) */}
            <nav
              aria-label="Primary"
              className="h-[66px] bg-[#050b09] px-6 lg:px-10 py-2 flex items-center justify-end gap-1.5 lg:gap-2 overflow-x-auto"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    if (item.hash !== undefined) setActiveHash(item.hash);
                  }}
                  className={mainLinkClass(item.active)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Thin solid lime scroll progress line along the very bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 bottom-0 h-[2px] w-full origin-left bg-[#c8ff4d]"
          style={{
            transform: `scaleX(${scrollProgress})`,
            opacity: scrollProgress > 0.01 ? 1 : 0,
          }}
        />

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden w-full border-t border-[#1d2f27] bg-[#050b09] px-5 py-4 space-y-2">
            <p className="px-2 pb-2 text-xs font-medium text-[#8da397] border-b border-[#1d2f27]">
              Book hourly · Online payment
            </p>

            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.hash !== undefined) setActiveHash(item.hash);
                  setMenuOpen(false);
                }}
                className={`block rounded-full px-5 py-3 text-sm font-bold uppercase tracking-[0.06em] ${
                  item.active
                    ? "bg-[#c8ff4d] text-[#081200]"
                    : "border border-[#1d2f27] bg-[#0c1713] text-[#eef5ef]"
                }`}
              >
                {item.label}
              </Link>
            ))}

            <div className="pt-3 mt-2 border-t border-[#1d2f27]">
              {!isLoading && user && dashboardHref ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-3">
                    <span className="text-sm font-semibold text-[#eef5ef] truncate">
                      {user.name}
                    </span>
                    <span className="rounded-full bg-[#c8ff4d] px-3 py-0.5 text-xs font-bold capitalize text-[#081200]">
                      {user.role}
                    </span>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full rounded-full border border-[#1d2f27] bg-[#0c1713] py-3 text-center text-sm font-semibold text-[#eef5ef]"
                  >
                    Edit profile
                  </Link>
                  <button
                    type="button"
                    disabled={logoutMutation.isPending}
                    onClick={() => logoutMutation.mutate()}
                    className="w-full rounded-full border border-red-400/40 bg-[#2a1212] py-3 text-sm font-bold text-red-200 cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : !isLoading ? (
                <div className="flex items-center gap-3">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full border border-[#1d2f27] bg-[#0c1713] py-3 text-center text-sm font-semibold text-[#eef5ef]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full bg-[#c8ff4d] py-3 text-center text-sm font-bold text-[#081200]"
                  >
                    Register
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </header>

      {/* Spacer matching fixed navbar height */}
      <div className="h-[68px] md:h-[104px]" aria-hidden="true" />
    </>
  );
}
