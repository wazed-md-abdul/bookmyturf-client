"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import type { Pagination, Turf } from "@/lib/types";
import { PitchDivider } from "@/components/PitchDivider";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";

const CHECKLIST_NOTES = [
  ["Floodlights", "Check LED brightness and evening backup in each turf description."],
  ["Parking & access", "Verify bike/car parking and nearest main road before kickoff."],
  ["10-minute hold", "Unpaid Pending slots expire automatically after 10 minutes."],
] as const;

export function TurfsListClient() {
  const searchParams = useSearchParams();
  const initialArea = searchParams.get("area") ?? "";
  const initialSize = searchParams.get("size") ?? "";
  const initialSearch = searchParams.get("search") ?? "";
  const hintDate = searchParams.get("date") ?? "";
  const hintHour = searchParams.get("hour") ?? "";

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [area, setArea] = useState(initialArea);
  const [size, setSize] = useState(initialSize);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const filters = {
    search: search.trim(),
    area: area.trim(),
    size,
    sort,
    page,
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
    placeholderData: keepPreviousData,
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
    setPage(1);
    setSearch(searchInput);
  }

  function handleReset() {
    setSearchInput("");
    setSearch("");
    setArea("");
    setSize("");
    setSort("newest");
    setPage(1);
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
            Ground Directory
          </p>
          <h1
            className="text-4xl sm:text-5xl uppercase text-[#eef5ef] mt-1"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Football <span className="text-[#c8ff4d]">Turfs</span>
          </h1>
          <p className="mt-2 text-sm text-[#8da397] max-w-xl">
            Filter by area, pitch format, or price — then open any turf to pick
            a live hourly slot under the lights.
          </p>
          {(hintDate || hintHour) && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#fff4cf]/35 bg-[#fff4cf]/10 px-3 py-1 text-xs font-semibold text-[#fff4cf]">
              Carrying preference:
              {hintDate ? ` ${hintDate}` : ""}
              {hintHour ? ` · ${String(hintHour).padStart(2, "0")}:00` : ""}
            </p>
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
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by turf name, area, or description..."
            className="flex-1 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-[#c8ff4d] px-7 py-3 text-sm font-bold text-[#0a1400] hover:brightness-95 transition cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setPage(1);
            }}
            placeholder="Area (e.g. Mirpur)"
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3.5 py-2.5 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />

          <select
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3.5 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          >
            <option value="">All sizes</option>
            <option value="5-a-side">5-a-side</option>
            <option value="6-a-side">6-a-side</option>
            <option value="7-a-side">7-a-side</option>
            <option value="11-a-side">11-a-side</option>
            <option value="5v5">5v5</option>
            <option value="7v7">7v7</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3.5 py-2.5 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="name_desc">Name: Z to A</option>
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3.5 py-2.5 text-sm font-medium text-[#8da397] hover:border-[#c8ff4d] hover:text-[#eef5ef] transition cursor-pointer"
          >
            Clear filters
          </button>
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
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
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
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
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
