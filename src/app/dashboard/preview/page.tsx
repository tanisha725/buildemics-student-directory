import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, EyeOff } from "lucide-react";
import { requireUser } from "@/server/session";
import { getOrCreateOwnProfile } from "@/server/profile-service";
import { getOwnerPreview } from "@/server/public-profiles";
import { isPubliclyVisible } from "@/lib/profile-status";
import { ProfileView } from "@/components/profile-view";
import { ButtonLink } from "@/components/button";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PreviewPage() {
  const user = await requireUser("/dashboard/preview");
  const own = await getOrCreateOwnProfile(user);
  const profile = await getOwnerPreview(user.id);
  if (!profile) return null;
  const live = isPubliclyVisible(own);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto mb-6 flex max-w-4xl flex-col gap-3 rounded-2xl border border-spark/20 bg-lavender px-5 py-4 sm:flex-row sm:items-center">
        <EyeOff className="hidden size-5 text-spark sm:block" aria-hidden />
        <p className="flex-1 text-sm text-deep">
          <strong>Preview.</strong>{" "}
          {live
            ? "This is how your public profile looks."
            : "Only you can see this. It becomes public after you give consent and publish."}{" "}
          Hidden fields (like a private school or email) are already removed.
        </p>
        <div className="flex gap-2">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-spark">
            <ArrowLeft className="size-4" aria-hidden /> Dashboard
          </Link>
          <ButtonLink href="/dashboard/profile" size="sm">
            Edit
          </ButtonLink>
        </div>
      </div>
      <ProfileView profile={profile} />
    </div>
  );
}
