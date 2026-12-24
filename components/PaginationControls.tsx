"use client";

import { useMemo } from "react";

/**
 * Simple client-side pagination helper: slices an array for the active page
 * and clamps the page safely when filters shrink the list.
 */
export function useClientPagination<T>(
  items: readonly T[],
  page: number,
  pageSize: number
) {
  return useMemo(() => {
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    const end = start + pageSize;
    return {
      pageItems: items.slice(start, end),
      safePage,
      total,
      totalPages,
      startIndex: total === 0 ? 0 : start + 1,
      endIndex: Math.min(end, total),
    };
  }, [items, page, pageSize]);
}

/**
 * Sleek solid-color pagination bar shared across all dashboard lists & tables.
 */
export function PaginationControls({
  page,
  totalPages,
  total,
  startIndex,
  endIndex,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
      <p className="text-xs text-[#8da397]">
        Showing <strong className="text-[#eef5ef]">{startIndex}</strong>–
        <strong className="text-[#eef5ef]">{endIndex}</strong> of{" "}
        <strong className="text-[#eef5ef]">{total}</strong>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-4 py-1.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d] hover:text-[#c8ff4d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Previous
        </button>
        <span className="px-2 text-xs font-semibold text-[#8da397]">
          Page <strong className="text-[#eef5ef]">{page}</strong> of{" "}
          <strong className="text-[#eef5ef]">{totalPages}</strong>
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-full border border-[#1d2f27] bg-[#0c1713] px-4 py-1.5 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d] hover:text-[#c8ff4d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
