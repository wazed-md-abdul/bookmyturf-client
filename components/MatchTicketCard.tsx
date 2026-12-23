import type { ReactNode } from "react";

/**
 * Match-ticket card wrapper with perforated side notches and dashed stub divider.
 */
export function MatchTicketCard({
  children,
  stub,
  className = "",
}: {
  children: ReactNode;
  stub?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`ticket-surface rounded-2xl overflow-hidden transition-colors hover:border-[#c8ff4d]/60 ${className}`}
    >
      <span className="ticket-notch-l hidden sm:block" aria-hidden="true" />
      <span className="ticket-notch-r hidden sm:block" aria-hidden="true" />
      <div className="flex flex-col sm:flex-row">
        <div className="flex-1 p-5">{children}</div>
        {stub && (
          <div className="border-t sm:border-t-0 sm:border-l border-dashed border-[#1d2f27] bg-[#08120e]/70 p-5 sm:w-52 flex flex-col justify-center gap-2">
            {stub}
          </div>
        )}
      </div>
    </div>
  );
}
