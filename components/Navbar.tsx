"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { getDashboardPath } from "@/lib/auth";
import type { User } from "@/lib/types";

export function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: User }>("/auth/me")
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Clear local state even if request fails
    }
    setUser(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-[#1d2f27] bg-[#050b09]/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-2xl tracking-wider text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          BOOKMY<span className="text-[#c8ff4d]">TURF</span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-5 text-sm">
          <Link
            href="/turfs"
            className="text-[#8da397] hover:text-[#eef5ef] transition-colors font-medium"
          >
            Turfs
          </Link>

          {checked && user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="text-[#8da397] hover:text-[#c8ff4d] transition-colors font-medium"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-[#1d2f27] px-4 py-1.5 text-[#eef5ef] hover:border-[#c8ff4d] hover:text-[#c8ff4d] transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </>
          ) : checked ? (
            <>
              <Link
                href="/register"
                className="hidden sm:inline text-[#8da397] hover:text-[#eef5ef] transition-colors font-medium"
              >
                Register
              </Link>
              <Link
                href="/login"
                className="rounded-full bg-[#c8ff4d] text-[#0a1400] px-4 py-1.5 font-bold hover:brightness-95 transition"
              >
                Sign in
              </Link>
            </>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
