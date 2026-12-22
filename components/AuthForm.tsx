"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { getDashboardPath, getSafeNextPath } from "@/lib/auth";
import type { User } from "@/lib/types";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";
  const switchHref = isRegister
    ? `/login${rawNext ? `?next=${encodeURIComponent(getSafeNextPath(rawNext))}` : ""}`
    : `/register${rawNext ? `?next=${encodeURIComponent(getSafeNextPath(rawNext))}` : ""}`;

  const finishAuth = useCallback(
    (user: User) => {
      const target = rawNext
        ? getSafeNextPath(rawNext, getDashboardPath(user.role))
        : getDashboardPath(user.role);
      router.push(target);
      router.refresh();
    },
    [rawNext, router]
  );

  const handleGoogleError = useCallback((message: string) => {
    setError(message);
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };
      const res = await apiFetch<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      finishAuth(res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details?.length) {
          setError(err.details.map((d) => d.message).join(" · "));
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8">
      <h1
        className="text-4xl uppercase text-[#eef5ef]"
        style={{ fontFamily: "Anton, sans-serif" }}
      >
        {isRegister ? "Create account" : "Welcome back"}
      </h1>
      <p className="mt-2 text-sm text-[#8da397]">
        {isRegister
          ? "Join BookMyTurf to reserve football pitches by the hour."
          : "Sign in to book slots or manage your dashboard."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isRegister && (
          <div>
            <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wide text-[#8da397]">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1.5 w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wide text-[#8da397]">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wide text-[#8da397]">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={isRegister ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? "At least 8 characters" : "Your password"}
            className="mt-1.5 w-full rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-[#c8ff4d] py-3 text-sm font-bold text-[#0a1400] hover:brightness-95 transition disabled:opacity-50 cursor-pointer"
        >
          {submitting
            ? isRegister
              ? "Creating account..."
              : "Signing in..."
            : isRegister
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <GoogleSignInButton
        mode={mode}
        onSuccess={finishAuth}
        onError={handleGoogleError}
      />

      <p className="mt-6 text-center text-sm text-[#8da397]">
        {isRegister ? "Already have an account? " : "New to BookMyTurf? "}
        <Link href={switchHref} className="font-semibold text-[#c8ff4d] hover:underline">
          {isRegister ? "Sign in" : "Create one"}
        </Link>
      </p>
    </div>
  );
}
