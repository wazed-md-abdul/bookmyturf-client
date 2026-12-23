"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";

function NavbarFallback() {
  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 w-full border-b border-[#1d2f27]/90 bg-[#060f0b]/85 backdrop-blur-2xl">
        <div className="w-full h-[72px] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
          <Link href="/" className="flex flex-col leading-none">
            <span
              className="text-2xl sm:text-3xl tracking-wider text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-[#1d2f27] bg-[#050b09]/80 p-1.5">
            <Link
              href="/"
              className="rounded-full px-5 py-2 text-[15px] font-semibold text-[#8da397]"
            >
              Home
            </Link>
            <Link
              href="/turfs"
              className="rounded-full px-5 py-2 text-[15px] font-semibold text-[#8da397]"
            >
              Turfs
            </Link>
          </div>
          <div className="w-28" />
        </div>
      </header>
      <div className="h-[72px]" aria-hidden="true" />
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
      router.push("/login");
      router.refresh();
    },
  });

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const dashboardHref = user ? getDashboardPath(user.role) : null;

  const links: Array<{ href: string; label: string }> = [
    { href: "/", label: "Home" },
    { href: "/turfs", label: "Turfs" },
    ...(dashboardHref ? [{ href: dashboardHref, label: "Dashboard" }] : []),
  ];

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 w-full border-b backdrop-blur-2xl transition-all duration-300 ${
          scrolled
            ? "border-[#c8ff4d]/35 bg-[#060f0b]/94 shadow-[0_14px_45px_rgba(0,0,0,0.72),0_0_24px_rgba(200,255,77,0.1)]"
            : "border-[#1d2f27]/90 bg-[#07110d]/78 shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
        }`}
      >
        {/* Subtle top specular glass highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#fff4cf]/30 to-transparent"
        />

        {/* Live scroll progress laser */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 bottom-0 h-[2px] w-full origin-left bg-gradient-to-r from-[#c8ff4d]/40 via-[#c8ff4d] to-[#fff4cf] transition-transform duration-100"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />

        <div className="w-full h-[72px] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
          {/* Brand */}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex flex-col leading-none shrink-0"
          >
            <span
              className="text-2xl sm:text-3xl tracking-wider text-[#eef5ef]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              BOOKMY<span className="text-[#c8ff4d]">TURF</span>
            </span>
          </Link>

          {/* Centered futuristic command dock */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1.5 rounded-full border border-[#1d2f27] bg-[#050b09]/85 p-1.5 shadow-[inset_0_1px_12px_rgba(0,0,0,0.65)]"
          >
            {links.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-6 py-2 text-[15px] font-semibold transition-all duration-200 ${
                    active
                      ? "bg-[#c8ff4d] text-[#081200] shadow-[0_0_22px_rgba(200,255,77,0.45)]"
                      : "text-[#c3d3ca] hover:text-[#eef5ef] hover:bg-[#10201a]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Auth Controls */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {!isLoading && user ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-[#c8ff4d]/25 bg-[#050b09]/85 pl-4 pr-2 py-1.5">
                  <span className="text-sm font-semibold text-[#eef5ef] max-w-[140px] truncate">
                    {user.name}
                  </span>
                  <span className="rounded-full border border-[#c8ff4d]/30 bg-[#c8ff4d]/10 px-2.5 py-0.5 text-xs font-bold capitalize text-[#c8ff4d]">
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={logoutMutation.isPending}
                  onClick={() => logoutMutation.mutate()}
                  className="rounded-full border border-[#1d2f27] bg-[#0c1713]/85 px-5 py-2.5 text-[15px] font-semibold text-[#eef5ef] hover:border-red-400/50 hover:text-red-200 hover:bg-red-500/10 transition-all disabled:opacity-50 cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : !isLoading ? (
              <>
                <Link
                  href="/register"
                  className="rounded-full border border-[#1d2f27] bg-[#0c1713]/80 px-5 py-2.5 text-[15px] font-semibold text-[#eef5ef] hover:border-[#c8ff4d]/50 hover:text-[#c8ff4d] transition-all"
                >
                  Register
                </Link>
                <Link
                  href="/login"
                  className="rounded-full bg-[#c8ff4d] px-6 py-2.5 text-[15px] font-bold text-[#081200] shadow-[0_0_24px_rgba(200,255,77,0.35)] hover:shadow-[0_0_32px_rgba(200,255,77,0.6)] hover:scale-[1.02] transition-all"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <div className="h-10 w-32 rounded-full bg-[#1d2f27]/50 animate-pulse" />
            )}
          </div>

          {/* Mobile text toggle (no icon) */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="md:hidden rounded-full border border-[#c8ff4d]/30 bg-[#050b09]/85 px-4 py-2 text-sm font-semibold text-[#c8ff4d] cursor-pointer"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>

        {/* Full-width mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden w-full border-t border-[#1d2f27] bg-[#060f0b]/97 backdrop-blur-2xl px-5 py-4 space-y-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
            {links.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-2xl px-4 py-3 text-base font-semibold transition-all ${
                    active
                      ? "bg-[#c8ff4d] text-[#081200] shadow-[0_0_20px_rgba(200,255,77,0.35)]"
                      : "border border-[#1d2f27] bg-[#0c1713]/60 text-[#eef5ef]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-[#1d2f27]">
              {!isLoading && user ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-2xl border border-[#c8ff4d]/20 bg-[#050b09]/70 px-4 py-3">
                    <span className="text-sm font-semibold text-[#eef5ef] truncate">
                      {user.name}
                    </span>
                    <span className="rounded-full bg-[#c8ff4d]/15 px-3 py-0.5 text-xs font-bold capitalize text-[#c8ff4d]">
                      {user.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={logoutMutation.isPending}
                    onClick={() => logoutMutation.mutate()}
                    className="w-full rounded-full border border-red-400/40 bg-red-500/10 py-3 text-sm font-bold text-red-200 cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : !isLoading ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full border border-[#1d2f27] bg-[#0c1713] py-3 text-center text-sm font-semibold text-[#eef5ef]"
                  >
                    Register
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-[#c8ff4d] py-3 text-center text-sm font-bold text-[#081200] shadow-[0_0_20px_rgba(200,255,77,0.3)]"
                  >
                    Sign in
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </header>

      {/* Spacer matching full-width navbar height */}
      <div className="h-[72px]" aria-hidden="true" />
    </>
  );
}
