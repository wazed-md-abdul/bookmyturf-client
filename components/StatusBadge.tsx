const STYLES: Record<string, string> = {
  Pending: "border-[#fff4cf]/45 text-[#fff4cf] bg-[#fff4cf]/10",
  Paid: "border-[#c8ff4d]/55 text-[#c8ff4d] bg-[#c8ff4d]/10",
  Approved: "border-emerald-400/50 text-emerald-300 bg-emerald-500/10",
  Completed: "border-sky-400/50 text-sky-300 bg-sky-500/10",
  Cancelled: "border-red-400/45 text-red-300 bg-red-500/10",
  Failed: "border-red-400/45 text-red-300 bg-red-500/10",
  Active: "border-emerald-400/50 text-emerald-300 bg-emerald-500/10",
  Blocked: "border-red-400/45 text-red-300 bg-red-500/10",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STYLES[status] || "border-[#1d2f27] text-[#8da397] bg-[#0c1713]";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${cls}`}
    >
      {status}
    </span>
  );
}
