"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { setConsentAction } from "@/app/dashboard/actions";
import { Notice } from "@/components/form-fields";
import { CONSENT_STATEMENT } from "@/lib/site";

export function ConsentCard({ consentGiven, consentUpdatedAt }: { consentGiven: boolean; consentUpdatedAt: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  // Show the new state immediately; it reverts automatically if the server call fails.
  const [checked, setChecked] = useOptimistic(consentGiven);

  function change(granted: boolean) {
    if (!granted && !window.confirm("Withdraw consent? Your profile will be removed from the public directory immediately.")) return;
    start(async () => {
      setChecked(granted);
      const r = await setConsentAction(granted);
      setResult(r.ok ? { ok: true, text: r.message ?? "Saved." } : { ok: false, text: r.error });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer gap-3 rounded-2xl border border-line bg-chalk/50 p-4 has-[:checked]:border-spark/40 has-[:checked]:bg-lavender">
        <input
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(e) => change(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-spark"
        />
        <span>
          <span className="block text-[15px] font-semibold">{CONSENT_STATEMENT}</span>
          <span className="mt-1 block text-sm text-muted">
            Off by default. Your resume and email are never shown publicly. You can withdraw at any time.
          </span>
        </span>
      </label>
      <p className="flex items-center gap-2 text-xs text-muted">
        {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
        {consentUpdatedAt
          ? `${checked ? "Consent given" : "Consent withdrawn"} on ${new Date(consentUpdatedAt).toLocaleString()}`
          : "You haven't given consent yet — your profile is private."}
      </p>
      {result && <Notice tone={result.ok ? "success" : "error"}>{result.text}</Notice>}
    </div>
  );
}
