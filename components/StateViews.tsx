export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-8 text-center">
      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#1d2f27] border-t-[#c8ff4d]" />
      <p className="mt-3 text-sm text-[#8da397]">{message}</p>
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
    <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-center">
      <p className="text-sm text-red-200">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-full border border-red-300/40 px-4 py-1.5 text-xs font-semibold text-red-100 hover:bg-red-500/20 cursor-pointer"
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
    <div className="rounded-2xl border border-[#1d2f27] bg-[#0c1713] p-8 text-center">
      <p
        className="text-xl uppercase text-[#eef5ef]"
        style={{ fontFamily: "Anton, sans-serif" }}
      >
        {title}
      </p>
      <p className="mt-2 text-sm text-[#8da397]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
