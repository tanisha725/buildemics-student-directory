"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState
        icon={<AlertTriangle className="size-6" aria-hidden />}
        title="Something went wrong"
        action={<Button onClick={reset}>Try again</Button>}
      >
        This is on our side, not yours. Please try again in a moment.
      </EmptyState>
    </div>
  );
}
