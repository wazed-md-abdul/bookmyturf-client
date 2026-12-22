import type { Role } from "./types";

/**
 * Only allow internal relative paths (prevents open-redirect attacks via ?next=).
 */
export function getSafeNextPath(
  nextParam: string | null | undefined,
  fallback = "/turfs"
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }
  return trimmed;
}

export function getDashboardPath(role: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "owner") return "/dashboard/owner";
  return "/dashboard/player";
}

export function formatHourRange(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00 - ${String(hour + 1).padStart(2, "0")}:00`;
}

export function formatMoney(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

export function getTodayLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
