import { BadgeCheck, FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";

export function ResearcherBadge({ size = "sm", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full brand-gradient font-semibold text-white shadow-sm",
        size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
        className,
      )}
      title="Completed a Buildemics research programme"
    >
      <BadgeCheck className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden />
      Buildemics Researcher
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-muted",
        className,
      )}
      title="Fictional sample profile for demonstration — not a real student"
    >
      <FlaskConical className="size-3" aria-hidden />
      Sample profile
    </span>
  );
}

export function Tag({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "brand" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "brand" ? "bg-lavender text-spark" : "bg-chalk text-ink/80",
      )}
    >
      {children}
    </span>
  );
}
