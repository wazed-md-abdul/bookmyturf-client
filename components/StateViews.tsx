export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-10 text-center stadium-grid"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#c8ff4d]/30 bg-[#050b09]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#1d2f27] border-t-[#c8ff4d]" />
      </div>
      <p className="mt-4 text-sm font-medium text-[#eef5ef]">{message}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#8da397]">
        Warming up the lights
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-400/35 bg-[#120b0b] p-8 text-center"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-red-300">
        Play paused
      </p>
      <p className="mt-2 text-sm text-red-100">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-full border border-red-300/45 bg-red-500/10 px-5 py-2 text-xs font-bold uppercase tracking-wider text-red-100 hover:bg-red-500/20 cursor-pointer"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#1d2f27] bg-[#0c1713]/80 p-10 text-center stadium-grid">
      <div
        aria-hidden="true"
        className="mx-auto mb-4 h-10 w-10 rounded-full border-2 border-[#1d2f27] flex items-center justify-center"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#c8ff4d]/50" />
      </div>
      <p
        className="text-2xl uppercase text-[#eef5ef]"
        style={{ fontFamily: "Anton, sans-serif" }}
      >
        {title}
      </p>
      <p className="mt-2 text-sm text-[#8da397] max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
