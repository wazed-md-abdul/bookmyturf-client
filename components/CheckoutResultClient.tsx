"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MatchTicketCard } from "@/components/MatchTicketCard";
import { StatusBadge } from "@/components/StatusBadge";

/**
 * Dedicated match-ticket checkout result screen.
 * Reads ?payment=success|failed and optional ?tran_id=.
 */
export function CheckoutResultClient() {
  const searchParams = useSearchParams();
  const payment = searchParams.get("payment");
  const tranId = searchParams.get("tran_id");

  const isSuccess = payment === "success";
  const isFailed = payment === "failed";

  return (
    <div className="max-w-2xl mx-auto page-enter">
      <MatchTicketCard
        stub={
          <>
            <StatusBadge status={isSuccess ? "Paid" : isFailed ? "Failed" : "Pending"} />
            <Link
              href="/dashboard/player"
              className="mt-2 inline-flex justify-center rounded-full bg-[#c8ff4d] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a1400] hover:brightness-95"
            >
              My bookings
            </Link>
            <Link
              href="/turfs"
              className="inline-flex justify-center rounded-full border border-[#1d2f27] px-5 py-2 text-xs font-semibold text-[#eef5ef] hover:border-[#c8ff4d]"
            >
              Browse turfs
            </Link>
          </>
        }
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#c8ff4d]">
          Match Ticket · Payment Status
        </p>
        <h1
          className="mt-2 text-4xl sm:text-5xl uppercase text-[#eef5ef]"
          style={{ fontFamily: "Anton, sans-serif" }}
        >
          {isSuccess ? (
            <>
              Payment <span className="text-[#c8ff4d]">confirmed</span>
            </>
          ) : isFailed ? (
            <>
              Payment <span className="text-red-300">not completed</span>
            </>
          ) : (
            <>
              Payment <span className="text-[#fff4cf]">status</span>
            </>
          )}
        </h1>

        <p className="mt-3 text-sm text-[#8da397] leading-relaxed">
          {isSuccess
            ? "Thanks! Your payment went through cleanly. Your booking is now Paid and waiting for the turf owner to confirm your match."
            : isFailed
              ? "Your payment wasn't completed. If you still want this time, head to your bookings to try again within 10 minutes."
              : "Check your bookings anytime to see the latest status of your match and payment."}
        </p>

        {tranId && (
          <div className="mt-5 rounded-xl border border-[#1d2f27] bg-[#050b09] px-4 py-3 space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8da397]">
                Transaction ID
              </p>
              <p className="mt-1 font-mono text-xs text-[#eef5ef] break-all">
                {tranId}
              </p>
            </div>
            {isSuccess && (
              <a
                href={`/api/payments/invoice/by-tran/${encodeURIComponent(tranId)}`}
                className="inline-flex items-center justify-center rounded-full bg-[#c8ff4d] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#081200] hover:bg-[#b8f03d] transition-colors"
              >
                Download Invoice (PDF)
              </a>
            )}
          </div>
        )}
      </MatchTicketCard>
    </div>
  );
}
