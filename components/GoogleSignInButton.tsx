"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api";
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
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script.")), {
        once: true,
      });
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
  onSuccess: (user: User) => void;
  onError: (message: string) => void;
}) {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [clientId, setClientId] = useState<string | null>(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  // Fall back to the server's public /auth/config endpoint so GOOGLE_CLIENT_ID
  // only needs to live in server/.env.
  useEffect(() => {
    if (clientId) return;
    let active = true;
    apiFetch<{ googleClientId: string | null }>("/auth/config")
      .then((res) => {
        if (active && res.googleClientId) {
          setClientId(res.googleClientId);
        }
      })
      .catch(() => {
        // Hide button silently if config cannot be fetched
      });
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;
    let cancelled = false;
    const container = buttonRef.current;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) {
              onErrorRef.current("Google did not return a valid sign-in token.");
              return;
            }
            setBusy(true);
            try {
              const res = await apiFetch<{ user: User }>("/auth/google", {
                method: "POST",
                body: JSON.stringify({ idToken: response.credential }),
              });
              onSuccessRef.current(res.user);
            } catch (err) {
              onErrorRef.current(
                err instanceof ApiError
                  ? err.message
                  : "Google sign-in failed. Please try again."
              );
            } finally {
              setBusy(false);
            }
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
          onErrorRef.current("Could not load Google Sign-In. Check your internet connection.");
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

      <div className={`flex justify-center ${busy ? "opacity-50 pointer-events-none" : ""}`}>
        <div ref={buttonRef} />
      </div>

      {busy && (
        <p className="mt-2 text-center text-xs text-[#8da397]">
          Signing in with Google...
        </p>
      )}
    </div>
  );
}
