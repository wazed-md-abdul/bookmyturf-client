"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { getDashboardPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";

export function Navbar() {
  const router = useRouter();
  const queryClient = useQueryClient();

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
      router.push("/login");
      router.refresh();
    },
  });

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

          {!isLoading && user ? (
            <>
              <Link
                href={getDashboardPath(user.role)}
                className="text-[#8da397] hover:text-[#c8ff4d] transition-colors font-medium"
              >
                Dashboard
              </Link>
              <button
                type="button"
                disabled={logoutMutation.isPending}
                onClick={() => logoutMutation.mutate()}
                className="rounded-full border border-[#1d2f27] px-4 py-1.5 text-[#eef5ef] hover:border-[#c8ff4d] hover:text-[#c8ff4d] transition-colors disabled:opacity-50 cursor-pointer"
              >
                Sign out
              </button>
            </>
          ) : !isLoading ? (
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
