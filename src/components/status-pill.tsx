import { cn } from "@/lib/cn";
import { STATUS_LABELS, type DashboardStatus } from "@/lib/profile-status";

const tones: Record<DashboardStatus, string> = {
  NOT_STARTED: "bg-chalk text-muted border-line",
  AWAITING_GENERATION: "bg-warning/10 text-warning border-warning/20",
  DRAFT: "bg-lavender text-spark border-spark/20",
  READY_TO_PUBLISH: "bg-spark/10 text-deep border-spark/30",
  PUBLISHED: "bg-success/10 text-success border-success/25",
};

export function StatusPill({ status }: { status: DashboardStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold", tones[status])}>
      <span className={cn("size-1.5 rounded-full bg-current")} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}
