import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <EmptyState
        icon={<SearchX className="size-6" aria-hidden />}
        title="We couldn't find that page"
        action={<ButtonLink href="/students">Browse the directory</ButtonLink>}
      >
        The profile may not exist, or the student may have made it private.
      </EmptyState>
    </div>
  );
}
