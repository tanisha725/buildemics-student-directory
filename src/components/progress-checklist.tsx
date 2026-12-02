import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

export function ProgressChecklist({ steps }: { steps: { label: string; done: boolean }[] }) {
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  return (
    <section aria-label="Profile completion" className="mt-8 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">Profile completion</span>
        <span className="font-semibold text-spark">{pct}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-chalk" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full brand-gradient transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-5">
        {steps.map((s) => (
          <li key={s.label} className={cn("flex items-center gap-2 text-sm", s.done ? "text-ink" : "text-muted")}>
            <span
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border",
                s.done ? "border-spark bg-spark text-white" : "border-line bg-white",
              )}
            >
              {s.done && <Check className="size-3" aria-hidden />}
            </span>
            {s.label}
            <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
