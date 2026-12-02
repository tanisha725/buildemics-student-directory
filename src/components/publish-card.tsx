"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, ExternalLink, Loader2 } from "lucide-react";
import { publishAction, unpublishAction } from "@/app/dashboard/actions";
import { Button } from "@/components/button";
import { Notice } from "@/components/form-fields";
import type { DashboardStatus } from "@/lib/profile-status";

export function PublishCard({ status, blockers, slug }: { status: DashboardStatus; blockers: string[]; slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const published = status === "PUBLISHED";

  function run(action: typeof publishAction | typeof unpublishAction) {
    start(async () => {
      const r = await action();
      setResult(r.ok ? { ok: true, text: r.message ?? "Done." } : { ok: false, text: r.error });
      router.refresh();
    });
  }

  if (published) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink/85">Your profile is live in the public directory.</p>
        <Link
          href={`/students/${slug}`}
          className="flex items-center justify-between rounded-2xl border border-success/25 bg-success/5 px-4 py-3 text-sm font-medium text-success hover:underline"
        >
          /students/{slug} <ExternalLink className="size-4" aria-hidden />
        </Link>
        <Button variant="secondary" className="w-full" disabled={pending} onClick={() => run(unpublishAction)}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Unpublish
        </Button>
        {result && <Notice tone={result.ok ? "success" : "error"}>{result.text}</Notice>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {blockers.length > 0 ? (
        <div>
          <p className="text-sm font-medium">Before you can publish:</p>
          <ul className="mt-2 space-y-1.5">
            {blockers.map((b) => (
              <li key={b} className="flex gap-2 text-sm text-muted">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {b}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-ink/85">Everything is ready. Publishing adds your profile to the public directory.</p>
      )}
      <Button className="w-full" disabled={pending || blockers.length > 0} onClick={() => run(publishAction)}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Publish profile
      </Button>
      {result && <Notice tone={result.ok ? "success" : "error"}>{result.text}</Notice>}
    </div>
  );
}
