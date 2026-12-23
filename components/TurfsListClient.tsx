"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Pagination, Turf } from "@/lib/types";
import { PitchDivider } from "@/components/PitchDivider";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CHECKLIST_NOTES = [
  ["Floodlights", "Check the turf details to make sure lights and backup power are included."],
  ["Parking & location", "See if bike or car parking is available near the entrance."],
  ["10-minute hold", "We hold your chosen time for 10 minutes while you pay."],
] as const;

export function TurfsListClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlArea = searchParams.get("area") ?? "";
  const urlSize = searchParams.get("size") ?? "";
  const urlSearch = searchParams.get("search") ?? "";
  const urlSort = searchParams.get("sort") || "newest";
  const urlPage = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const hintDate = searchParams.get("date") ?? "";
  const hintHour = searchParams.get("hour") ?? "";

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [areaInput, setAreaInput] = useState(urlArea);

  // Keep input boxes synced whenever URL params change from navigation
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setAreaInput(urlArea);
  }, [urlArea]);

  const updateUrl = useCallback(
    (patch: {
      search?: string;
      area?: string;
      size?: string;
      sort?: string;
      page?: number;
      clearDateHint?: boolean;
    }) => {
      const next = new URLSearchParams(searchParams.toString());

      const setOrDelete = (key: string, value: string | undefined) => {
        if (value === undefined) return;
        const trimmed = value.trim();
        if (trimmed) next.set(key, trimmed);
        else next.delete(key);
      };

      setOrDelete("search", patch.search);
      setOrDelete("area", patch.area);
      setOrDelete("size", patch.size);

      if (patch.sort !== undefined) {
        if (patch.sort && patch.sort !== "newest") next.set("sort", patch.sort);
        else next.delete("sort");
      }

      if (patch.page !== undefined) {
        if (patch.page > 1) next.set("page", String(patch.page));
        else next.delete("page");
      }

      if (patch.clearDateHint) {
        next.delete("date");
        next.delete("hour");
      }

      const qs = next.toString();
      router.replace(qs ? `/turfs?${qs}` : "/turfs", { scroll: false });
    },
    [router, searchParams]
  );

  // Query always reads directly from URL params so links like /turfs?size=5-a-side
  // never show stale state when navigating back and forth.
  const filters = {
    search: urlSearch.trim(),
    area: urlArea.trim(),
    size: urlSize.trim(),
    sort: urlSort,
    page: urlPage,
  };

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: queryKeys.turfs.list(filters),
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.area) params.set("area", filters.area);
      if (filters.size) params.set("size", filters.size);
      params.set("sort", filters.sort);
      params.set("page", String(filters.page));
      params.set("limit", "9");
      return apiFetch<{ turfs: Turf[]; pagination: Pagination }>(
        `/turfs?${params.toString()}`
      );
    },
  });

  const turfs = data?.turfs ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  };

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    updateUrl({ search: searchInput, area: areaInput, page: 1 });
  }

  function handleReset() {
    setSearchInput("");
    setAreaInput("");
    router.replace("/turfs", { scroll: false });
  }

  function buildTurfHref(turfId: number): string {
    const params = new URLSearchParams();
    if (hintDate) params.set("date", hintDate);
    if (hintHour) params.set("hour", hintHour);
    const qs = params.toString();
    return qs ? `/turfs/${turfId}?${qs}` : `/turfs/${turfId}`;
  }

  return (
    <div className="space-y-8 page-enter">
      {/* Header */}
      <div className="rounded-3xl border border-[#1d2f27] bg-[#0c1713] p-6 sm:p-8 stadium-grid flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
            Find a pitch
          </p>
          <h1
            className="text-4xl sm:text-5xl uppercase text-[#eef5ef] mt-1"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Football <span className="text-[#c8ff4d]">Turfs</span>
          </h1>
          <p className="mt-2 text-sm text-[#8da397] max-w-xl">
            Filter by area, pitch size, or price — then pick any turf to choose
            your match time.
          </p>
          {(filters.size || filters.area || hintDate || hintHour) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {filters.size && (
                <span className="inline-flex items-center rounded-full border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-3 py-1 text-xs font-semibold text-[#c8ff4d]">
                  Size: {filters.size}
                </span>
              )}
              {filters.area && (
                <span className="inline-flex items-center rounded-full border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-3 py-1 text-xs font-semibold text-[#c8ff4d]">
                  Area: {filters.area}
                </span>
              )}
              {(hintDate || hintHour) && (
                <span className="inline-flex items-center gap-2 rounded-full border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-3 py-1 text-xs font-semibold text-[#fff4cf]">
                  Looking for:
                  {hintDate ? ` ${hintDate}` : ""}
                  {hintHour ? ` · ${String(hintHour).padStart(2, "0")}:00` : ""}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="text-left sm:text-right">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8da397]">
            Results
          </p>
          <p className="scoreboard-num text-4xl text-[#c8ff4d] leading-none mt-1">
            {pagination.total}
          </p>
          {isFetching && !isLoading && (
            <p className="text-xs text-[#8da397] mt-1">Updating...</p>
          )}
        </div>
      </div>

      {/* Filters Console */}
      <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-4 sm:p-5 space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by turf name, area, or description..."
            className="flex-1"
          />
          <Button type="submit" size="lg" className="h-11 px-7">
            Search
          </Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Input
            type="text"
            value={areaInput}
            onChange={(e) => {
              const nextArea = e.target.value;
              setAreaInput(nextArea);
              updateUrl({ area: nextArea, page: 1 });
            }}
            placeholder="Area (e.g. Mirpur)"
          />

          <Select
            value={filters.size || "__all__"}
            onValueChange={(value) => {
              updateUrl({
                size: value === "__all__" ? "" : value,
                page: 1,
              });
            }}
          >
            <SelectTrigger aria-label="Filter by size">
              <SelectValue placeholder="All sizes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All sizes</SelectItem>
              <SelectItem value="5-a-side">5-a-side</SelectItem>
              <SelectItem value="6-a-side">6-a-side</SelectItem>
              <SelectItem value="7-a-side">7-a-side</SelectItem>
              <SelectItem value="11-a-side">11-a-side</SelectItem>
              <SelectItem value="5v5">5v5</SelectItem>
              <SelectItem value="7v7">7v7</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.sort}
            onValueChange={(value) => {
              updateUrl({ sort: value, page: 1 });
            }}
          >
            <SelectTrigger aria-label="Sort turfs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="price_asc">Price: low to high</SelectItem>
              <SelectItem value="price_desc">Price: high to low</SelectItem>
              <SelectItem value="name_asc">Name: A to Z</SelectItem>
              <SelectItem value="name_desc">Name: Z to A</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="h-11 rounded-xl"
          >
            Clear filters
          </Button>
        </div>
      </div>

      {/* Turf Cards */}
      {isLoading ? (
        <LoadingState message="Loading football turfs..." />
      ) : error ? (
        <ErrorState
          message={
            error instanceof ApiError ? error.message : "Could not load turfs."
          }
          onRetry={() => refetch()}
        />
      ) : turfs.length === 0 ? (
        <EmptyState
          title="No turfs found"
          description="Try clearing your filters or searching a different neighborhood."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] cursor-pointer"
            >
              Show all turfs
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {turfs.map((turf) => (
              <Link
                key={turf.id}
                href={buildTurfHref(turf.id)}
                className="group rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5 hover:border-[#c8ff4d] hover:-translate-y-1 transition-all flex flex-col"
              >
                {turf.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={turf.image_url}
                    alt={turf.name}
                    className="h-44 w-full rounded-xl object-cover mb-4 border border-[#1d2f27]"
                  />
                ) : (
                  <div
                    className="h-44 w-full rounded-xl mb-4 border border-[#1d2f27]"
                    style={{
                      background:
                        "radial-gradient(circle,transparent 30px,#eef5ef88 31px 33px,transparent 34px),linear-gradient(90deg,transparent calc(50% - 1px),#eef5ef88 0 calc(50% + 1px),transparent 0),repeating-linear-gradient(90deg,#0f3d25 0 12.5%,#0c331f 0 25%)",
                    }}
                  />
                )}

                <div className="flex items-start justify-between gap-2">
                  <h2
                    className="text-2xl uppercase text-[#c8ff4d]"
                    style={{ fontFamily: "Anton, sans-serif" }}
                  >
                    {turf.name}
                  </h2>
                  <span className="shrink-0 rounded-md border border-[#1d2f27] bg-[#050b09] px-2 py-0.5 text-[11px] font-bold uppercase text-[#fff4cf]">
                    {turf.size}
                  </span>
                </div>

                <p className="mt-1 text-sm text-[#8da397]">
                  {turf.area} · Open{" "}
                  {String(turf.open_hour).padStart(2, "0")}:00 –{" "}
                  {String(turf.close_hour).padStart(2, "0")}:00
                </p>

                {turf.description && (
                  <p className="mt-2 text-xs text-[#8da397]/90 line-clamp-2">
                    {turf.description}
                  </p>
                )}

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-dashed border-[#1d2f27]">
                  <span className="scoreboard-num text-2xl text-[#eef5ef]">
                    {formatMoney(turf.price_per_hour)}
                    <span className="font-sans text-xs font-normal text-[#8da397] ml-1">
                      /hr
                    </span>
                  </span>
                  <span className="text-sm font-bold text-[#c8ff4d] group-hover:translate-x-1 transition-transform">
                    View slots →
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={filters.page <= 1}
                onClick={() => updateUrl({ page: filters.page - 1 })}
                className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2 text-sm font-semibold text-[#eef5ef] disabled:opacity-40 hover:border-[#c8ff4d] cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-[#8da397]">
                Page <strong className="text-[#eef5ef]">{pagination.page}</strong>{" "}
                of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={filters.page >= pagination.totalPages}
                onClick={() => updateUrl({ page: filters.page + 1 })}
                className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-5 py-2 text-sm font-semibold text-[#eef5ef] disabled:opacity-40 hover:border-[#c8ff4d] cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Honest Match-day & Rules Footer Strip */}
      <PitchDivider label="Before you book" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CHECKLIST_NOTES.map(([title, text]) => (
          <div
            key={title}
            className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-5"
          >
            <p
              className="text-xl uppercase text-[#c8ff4d]"
              style={{ fontFamily: "Anton, sans-serif" }}
            >
              {title}
            </p>
            <p className="mt-2 text-sm text-[#8da397]">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
