"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { generateProfileAction } from "@/app/dashboard/actions";
import { Button, ButtonLink } from "@/components/button";
import { Notice } from "@/components/form-fields";

const STAGES = ["Reading your resume and projects…", "Drafting your profile…", "Checking the result…"];

export function GenerateCard({
  hasSources,
  hasExistingContent,
  lastGeneratedAt,
  isPublished,
}: {
  hasSources: boolean;
  hasExistingContent: boolean;
  lastGeneratedAt: string | null;
  isPublished: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!pending) return;
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 4000);
    return () => clearInterval(t);
  }, [pending]);

  function generate() {
    if (
      hasExistingContent &&
      !window.confirm(
        `Generating again replaces your current draft with a new one${isPublished ? " and unpublishes your profile until you review it" : ""}. Continue?`,
      )
    )
      return;
    setResult(null);
    setStage(0);
    start(async () => {
      const r = await generateProfileAction();
      setResult(r.ok ? { ok: true, text: r.message ?? "Done." } : { ok: false, text: r.error });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-1.5 text-sm text-muted">
        <li>• Uses only what&apos;s in your resume and projects — it won&apos;t invent achievements.</li>
        <li>• Missing details are left blank for you to fill in.</li>
        <li>• Saved as a private draft. Nothing is published automatically.</li>
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={generate} disabled={pending || !hasSources}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {pending ? STAGES[stage] : lastGeneratedAt ? "Regenerate profile" : "Generate my profile"}
        </Button>
        {lastGeneratedAt && !pending && (
          <span className="text-xs text-muted">Last generated {new Date(lastGeneratedAt).toLocaleString()}</span>
        )}
      </div>
      {!hasSources && <p className="text-sm text-muted">Upload a resume or add a project above to enable this.</p>}
      {result && (
        <Notice tone={result.ok ? "success" : "error"}>
          {result.text}
          {result.ok && (
            <div className="mt-3">
              <ButtonLink href="/dashboard/profile" size="sm">
                Review and edit
              </ButtonLink>
            </div>
          )}
        </Notice>
      )}
    </div>
  );
}
