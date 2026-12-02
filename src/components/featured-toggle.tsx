"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { setFeaturedAction } from "@/app/admin/actions";

export function FeaturedToggle({ profileId, featured, name }: { profileId: string; featured: boolean; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      {pending ? <Loader2 className="size-4 animate-spin text-spark" aria-hidden /> : null}
      <input
        type="checkbox"
        className="size-4 accent-spark"
        checked={featured}
        disabled={pending}
        aria-label={`Buildemics Researcher badge for ${name}`}
        onChange={(e) =>
          start(async () => {
            const r = await setFeaturedAction(profileId, e.target.checked);
            if (!r.ok) alert(r.error);
            router.refresh();
          })
        }
      />
      Researcher badge
    </label>
  );
}
