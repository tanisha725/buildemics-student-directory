import { cn } from "@/lib/cn";

export const inputClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20 aria-[invalid=true]:border-danger";

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <span className="mt-1.5 block text-sm text-danger" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function Notice({ tone, children }: { tone: "success" | "error" | "info" | "warning"; children: React.ReactNode }) {
  const tones = {
    success: "border-success/25 bg-success/5 text-success",
    error: "border-danger/25 bg-danger/5 text-danger",
    warning: "border-warning/25 bg-warning/5 text-warning",
    info: "border-spark/20 bg-lavender text-deep",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}>
      {children}
    </div>
  );
}
