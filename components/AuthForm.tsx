"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { getDashboardPath, getSafeNextPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";
  const switchHref = isRegister
    ? `/login${rawNext ? `?next=${encodeURIComponent(getSafeNextPath(rawNext))}` : ""}`
    : `/register${rawNext ? `?next=${encodeURIComponent(getSafeNextPath(rawNext))}` : ""}`;

  const finishAuth = useCallback(
    (user: User, meta?: { isNewUser?: boolean }) => {
      queryClient.setQueryData(queryKeys.auth.me, { user });

      // Redirect brand-new Google users straight to complete their profile
      if (meta?.isNewUser) {
        const nextQuery = rawNext
          ? `&next=${encodeURIComponent(getSafeNextPath(rawNext, getDashboardPath(user.role)))}`
          : "";
        router.push(`/profile?welcome=1${nextQuery}`);
        router.refresh();
        return;
      }

      const target = rawNext
        ? getSafeNextPath(rawNext, getDashboardPath(user.role))
        : getDashboardPath(user.role);
      router.push(target);
      router.refresh();
    },
    [queryClient, rawNext, router]
  );

  const handleGoogleError = useCallback((message: string) => {
    setError(message);
  }, []);

  const authMutation = useMutation({
    mutationFn: (payload: { name?: string; email: string; password: string }) => {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      return apiFetch<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: (res) => {
      finishAuth(res.user);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.details?.length) {
          setError(err.details.map((d) => d.message).join(" · "));
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const payload = isRegister ? { name, email, password } : { email, password };
    authMutation.mutate(payload);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
          {isRegister ? "Join the game" : "Welcome back"}
        </p>
        <CardTitle className="text-4xl">
          {isRegister ? "Create account" : "Sign in"}
        </CardTitle>
        <CardDescription>
          {isRegister
            ? "Create a free account to find a pitch and book your next match."
            : "Log in to book a turf, check your matches, or manage your grounds."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={isRegister ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "At least 8 characters" : "Your password"}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={authMutation.isPending}
            className="w-full"
          >
            {authMutation.isPending
              ? isRegister
                ? "Creating account..."
                : "Signing in..."
              : isRegister
                ? "Create account"
                : "Sign in"}
          </Button>
        </form>

        <GoogleSignInButton
          mode={mode}
          onSuccess={finishAuth}
          onError={handleGoogleError}
        />

        <p className="mt-6 text-center text-sm text-[#8da397]">
          {isRegister ? "Already have an account? " : "New to BookMyTurf? "}
          <Link
            href={switchHref}
            className="font-semibold text-[#c8ff4d] hover:underline"
          >
            {isRegister ? "Sign in" : "Create one"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
