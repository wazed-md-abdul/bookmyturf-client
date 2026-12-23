"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";

interface GoogleAccountsId {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      shape?: "rectangular" | "pill" | "circle" | "square";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      width?: number;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Google script.")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google script."));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  mode,
  onSuccess,
  onError,
}: {
  mode: "login" | "register";
  onSuccess: (user: User, meta?: { isNewUser?: boolean }) => void;
  onError: (message: string) => void;
}) {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null;

  // Fall back to the server's public /auth/config endpoint so GOOGLE_CLIENT_ID
  // only needs to live in server/.env.
  const { data: config } = useQuery({
    queryKey: queryKeys.auth.config,
    queryFn: () => apiFetch<{ googleClientId: string | null }>("/auth/config"),
    enabled: !envClientId,
    staleTime: 5 * 60 * 1000,
  });

  const clientId = envClientId ?? config?.googleClientId ?? null;

  const googleMutation = useMutation({
    mutationFn: (idToken: string) =>
      apiFetch<{ user: User; isNewUser?: boolean }>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ idToken }),
      }),
    onSuccess: (res) => {
      onSuccess(res.user, { isNewUser: res.isNewUser });
    },
    onError: (err) => {
      onError(
        err instanceof ApiError
          ? err.message
          : "Google sign-in failed. Please try again."
      );
    },
  });

  const mutateRef = useRef(googleMutation.mutate);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    mutateRef.current = googleMutation.mutate;
    onErrorRef.current = onError;
  }, [googleMutation.mutate, onError]);

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;
    let cancelled = false;
    const container = buttonRef.current;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              onErrorRef.current("Google sign-in didn't go through. Please try again.");
              return;
            }
            mutateRef.current(response.credential);
          },
        });

        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: mode === "register" ? "signup_with" : "signin_with",
          width: Math.min(360, container.parentElement?.clientWidth || 320),
        });
      })
      .catch(() => {
        if (!cancelled) {
          onErrorRef.current(
            "Could not load Google Sign-In. Check your internet connection."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, mode]);

  if (!clientId) return null;

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-px flex-1 bg-[#1d2f27]" />
        <span className="text-xs uppercase tracking-wider text-[#8da397]">or</span>
        <div className="h-px flex-1 bg-[#1d2f27]" />
      </div>

      <div
        className={`flex justify-center ${
          googleMutation.isPending ? "opacity-50 pointer-events-none" : ""
        }`}
      >
        <div ref={buttonRef} />
      </div>

      {googleMutation.isPending && (
        <p className="mt-2 text-center text-xs text-[#8da397]">
          Signing in with Google...
        </p>
      )}
    </div>
  );
}
