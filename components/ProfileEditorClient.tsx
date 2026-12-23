"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { getDashboardPath, getSafeNextPath } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { User } from "@/lib/types";
import { DashboardShell } from "@/components/DashboardShell";
import { ErrorState, LoadingState } from "@/components/StateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const POSITIONS = [
  "Flexible",
  "Goalkeeper",
  "Defender",
  "Midfielder",
  "Forward",
] as const;

/**
 * Resize an uploaded image in the browser to a compact 320px JPEG data URL
 * so profile pictures upload quickly with no external storage setup needed.
 */
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file does not look like a valid image."));
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process image in this browser."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileEditorClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isWelcome = searchParams.get("welcome") === "1";
  const isRequiredForBooking = searchParams.get("required") === "booking";
  const rawNext = searchParams.get("next");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [preferredPosition, setPreferredPosition] = useState("Flexible");
  const [businessName, setBusinessName] = useState("");
  const [formInitialized, setFormInitialized] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => apiFetch<{ user: User }>("/auth/me"),
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      router.replace("/login?next=/profile");
    }
  }, [meQuery.error, router]);

  const user = meQuery.data?.user ?? null;

  useEffect(() => {
    if (!user || formInitialized) return;
    setName(user.name || "");
    setPhone(user.phone || "");
    setCity(user.city || "");
    setAvatarUrl(user.avatar_url || "");
    setBio(user.bio || "");
    setPreferredPosition(user.preferred_position || "Flexible");
    setBusinessName(user.business_name || "");
    setFormInitialized(true);
  }, [user, formInitialized]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ user: User; message: string }>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          phone,
          city,
          avatar_url: avatarUrl.trim() || null,
          bio,
          preferred_position: user?.role === "player" ? preferredPosition : null,
          business_name: user?.role === "owner" ? businessName : null,
        }),
      }),
    onMutate: () => {
      setStatusMessage(null);
      setStatusError(null);
    },
    onSuccess: (res) => {
      queryClient.setQueryData(queryKeys.auth.me, { user: res.user });
      setStatusMessage("Profile saved! You're all set.");

      if (rawNext && res.user.profile_completed) {
        const safeTarget = getSafeNextPath(rawNext, getDashboardPath(res.user.role));
        router.push(safeTarget);
        router.refresh();
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setStatusError(
          err.details?.length
            ? err.details.map((d) => d.message).join(" · ")
            : err.message
        );
      } else {
        setStatusError("Could not save your profile. Please try again.");
      }
    },
  });

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusError(null);

    if (!file.type.startsWith("image/")) {
      setStatusError("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatusError("Please pick an image smaller than 5 MB.");
      return;
    }

    try {
      const resized = await resizeImageToDataUrl(file);
      setAvatarUrl(resized);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : "Could not process that photo."
      );
    } finally {
      e.target.value = "";
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    saveMutation.mutate();
  }

  if (meQuery.isLoading) {
    return <LoadingState message="Loading your profile..." />;
  }

  if (meQuery.error) {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      return <LoadingState message="Redirecting to sign in..." />;
    }
    return (
      <ErrorState
        message={
          meQuery.error instanceof ApiError
            ? meQuery.error.message
            : "Could not load your profile."
        }
        onRetry={() => meQuery.refetch()}
      />
    );
  }

  if (!user) return null;

  const dashboardHref = getDashboardPath(user.role);
  const initials = (name || user.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const isDataUrlAvatar = avatarUrl.startsWith("data:image/");

  return (
    <DashboardShell
      role={user.role}
      userName={user.name}
      avatarUrl={avatarUrl || user.avatar_url}
      title="Your"
      accent="Profile"
      subtitle="Keep your photo, contact number, and details up to date."
      items={[
        {
          id: "dashboard",
          label: user.role === "player" ? "My Bookings" : "Dashboard",
          href: dashboardHref,
        },
        { id: "profile", label: "Edit profile", href: "/profile" },
      ]}
      action={
        <Link
          href={rawNext ? getSafeNextPath(rawNext, dashboardHref) : dashboardHref}
          className="inline-flex justify-center rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2.5 text-sm font-semibold text-[#eef5ef] hover:border-[#c8ff4d]"
        >
          ← Back
        </Link>
      }
    >
      {/* Welcome / Required Notices */}
      {isWelcome && !user.profile_completed && (
        <div className="rounded-2xl border border-[#c8ff4d]/45 bg-[#c8ff4d]/10 px-5 py-4 text-sm text-[#eef5ef]">
          <strong>Welcome to BookMyTurf!</strong> Add your phone number and area
          below to finish setting up your profile before you book a pitch.
        </div>
      )}
      {(isRequiredForBooking || (!isWelcome && user.role === "player" && !user.profile_completed)) && (
        <div className="rounded-2xl border border-[#fff4cf]/40 bg-[#fff4cf]/10 px-5 py-4 text-sm text-[#fff4cf]">
          <strong>Complete your profile to book a game.</strong> Just add your
          name, phone number, and city/area so ground owners can reach you.
        </div>
      )}

      {statusMessage && (
        <div className="rounded-xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-4 py-3 text-sm text-[#eef5ef]">
          {statusMessage}
        </div>
      )}
      {statusError && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-3 text-sm text-red-200"
        >
          {statusError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8 space-y-8"
      >
        {/* Profile Picture Section */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-7 border-b border-dashed border-[#1d2f27]">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt="Profile preview"
              className="h-24 w-24 rounded-full object-cover border-2 border-[#c8ff4d]/60 shrink-0"
            />
          ) : (
            <div className="h-24 w-24 rounded-full bg-[#162720] border-2 border-[#1d2f27] flex items-center justify-center text-3xl font-bold text-[#c8ff4d] shrink-0">
              {initials || "U"}
            </div>
          )}

          <div className="flex-1 space-y-3">
            <div>
              <h2
                className="text-xl uppercase text-[#eef5ef]"
                style={{ fontFamily: "Anton, sans-serif" }}
              >
                Profile picture
              </h2>
              <p className="text-xs text-[#8da397] mt-0.5">
                Upload a photo from your device or paste an image link.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                Upload photo
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAvatarUrl("")}
                  className="text-red-300 hover:text-red-200 hover:bg-[#2a1212]"
                >
                  Remove photo
                </Button>
              )}
            </div>

            <div className="max-w-md space-y-1">
              <Label htmlFor="avatar-url" className="text-[11px]">
                Or image link (optional)
              </Label>
              <Input
                id="avatar-url"
                type="url"
                placeholder="https://example.com/your-photo.jpg"
                value={isDataUrlAvatar ? "" : avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
              {isDataUrlAvatar && (
                <p className="text-[11px] text-[#c8ff4d]">
                  Photo uploaded — click Save profile to keep it.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full name *</Label>
            <Input
              id="profile-name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              value={user.email}
              disabled
              className="opacity-65 cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Phone number *</Label>
            <Input
              id="profile-phone"
              type="tel"
              required
              minLength={7}
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 01700-000000"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-city">City / Area *</Label>
            <Input
              id="profile-city"
              required
              minLength={2}
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mirpur, Dhaka"
            />
          </div>

          {user.role === "player" && (
            <div className="space-y-1.5">
              <Label htmlFor="profile-position">Favorite position</Label>
              <Select
                value={preferredPosition}
                onValueChange={setPreferredPosition}
              >
                <SelectTrigger id="profile-position">
                  <SelectValue placeholder="Choose position" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((pos) => (
                    <SelectItem key={pos} value={pos}>
                      {pos}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {user.role === "owner" && (
            <div className="space-y-1.5">
              <Label htmlFor="profile-business">Turf group / Business name</Label>
              <Input
                id="profile-business"
                maxLength={120}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Green Arena Sports"
              />
            </div>
          )}

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="profile-bio">Short bio (optional)</Label>
            <Textarea
              id="profile-bio"
              rows={3}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                user.role === "owner"
                  ? "Tell players a bit about your grounds or opening hours."
                  : user.role === "admin"
                    ? "Optional note about your role."
                    : "Share your playing style or favorite match time."
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-dashed border-[#1d2f27]">
          <p className="text-xs text-[#8da397]">
            Fields marked with <strong className="text-[#eef5ef]">*</strong> are
            required before booking a turf.
          </p>
          <Button type="submit" size="lg" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save profile"}
          </Button>
        </div>
      </form>
    </DashboardShell>
  );
}
