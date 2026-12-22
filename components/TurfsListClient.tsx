"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/auth";
import type { Pagination, Turf } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";

export function TurfsListClient() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [size, setSize] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTurfs = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (area.trim()) params.set("area", area.trim());
    if (size) params.set("size", size);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "9");

    try {
      const res = await apiFetch<{ turfs: Turf[]; pagination: Pagination }>(
        `/turfs?${params.toString()}`
      );
      setTurfs(res.turfs);
      setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load turfs."
      );
    } finally {
      setLoading(false);
    }
  }, [search, area, size, sort, page]);

  useEffect(() => {
    loadTurfs();
  }, [loadTurfs]);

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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="text-4xl sm:text-5xl uppercase text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            Football <span className="text-[#c8ff4d]">Turfs</span>
          </h1>
          <p className="mt-2 text-sm text-[#8da397]">
            Browse grounds, filter by area or pitch size, and pick your hour.
          </p>
        </div>
        <p className="text-sm text-[#8da397]">
          {pagination.total} {pagination.total === 1 ? "turf" : "turfs"} found
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by turf name, area, or description..."
            className="flex-1 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-2.5 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-[#c8ff4d] px-6 py-2.5 text-sm font-bold text-[#0a1400] hover:brightness-95 cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setPage(1);
            }}
            placeholder="Area (e.g. Mirpur)"
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3 py-2 text-sm text-[#eef5ef] placeholder:text-[#8da397]/60 focus:border-[#c8ff4d] focus:outline-none"
          />

          <select
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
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
            className="rounded-xl border border-[#1d2f27] bg-[#050b09] px-3 py-2 text-sm text-[#eef5ef] focus:border-[#c8ff4d] focus:outline-none"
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
            className="rounded-xl border border-[#1d2f27] px-3 py-2 text-sm text-[#8da397] hover:border-[#c8ff4d] hover:text-[#eef5ef] cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      </div>

      {/* States */}
      {loading ? (
        <LoadingState message="Loading football turfs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTurfs} />
      ) : turfs.length === 0 ? (
        <EmptyState
          title="No turfs found"
          description="Try clearing your filters or searching a different area."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full bg-[#c8ff4d] px-5 py-2 text-sm font-bold text-[#0a1400] cursor-pointer"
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
                href={`/turfs/${turf.id}`}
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

                <h2
                  className="text-2xl uppercase text-[#c8ff4d]"
                  style={{ fontFamily: "Anton, sans-serif" }}
                >
                  {turf.name}
                </h2>
                <p className="mt-1 text-sm text-[#8da397]">
                  {turf.area} · {turf.size}
                </p>
                <p className="mt-1 text-xs text-[#8da397]">
                  Open {String(turf.open_hour).padStart(2, "0")}:00 –{" "}
                  {String(turf.close_hour).padStart(2, "0")}:00
                </p>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#1d2f27]/70">
                  <span className="font-bold text-[#eef5ef]">
                    {formatMoney(turf.price_per_hour)}
                    <span className="text-xs font-normal text-[#8da397]">/hr</span>
                  </span>
                  <span className="text-sm font-semibold text-[#c8ff4d] group-hover:translate-x-1 transition-transform">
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
                className="rounded-full border border-[#1d2f27] px-4 py-2 text-sm text-[#eef5ef] disabled:opacity-40 hover:border-[#c8ff4d] cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-[#8da397]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full border border-[#1d2f27] px-4 py-2 text-sm text-[#eef5ef] disabled:opacity-40 hover:border-[#c8ff4d] cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
