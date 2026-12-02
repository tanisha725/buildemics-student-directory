import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/session";
import { listProfilesForAdmin } from "@/server/profile-service";
import { FeaturedToggle } from "@/components/featured-toggle";
import { DemoBadge, ResearcherBadge } from "@/components/badges";
import { isPubliclyVisible } from "@/lib/profile-status";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const profiles = await listProfilesForAdmin();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-sm font-medium text-muted">Administration</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">Buildemics Researcher badges</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Grant the badge to students who have completed a Buildemics research programme. Badged students are listed first in
        the directory. Students cannot change this themselves.
      </p>

      <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <ul className="divide-y divide-line">
          {profiles.map((p) => {
            const live = isPubliclyVisible(p);
            return (
              <li key={p.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {live ? (
                      <Link href={`/students/${p.slug}`} className="font-semibold hover:text-spark">
                        {p.name || "(no name)"}
                      </Link>
                    ) : (
                      <span className="font-semibold">{p.name || "(no name)"}</span>
                    )}
                    {p.isFeatured && <ResearcherBadge />}
                    {p.isDemo && <DemoBadge />}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted">{p.headline ?? "No headline yet"}</p>
                </div>
                <span className={`text-xs font-semibold ${live ? "text-success" : "text-muted"}`}>
                  {live ? "Public" : p.consentGiven ? "Consented, not published" : "Private"}
                </span>
                <FeaturedToggle profileId={p.id} featured={p.isFeatured} name={p.name} />
              </li>
            );
          })}
          {profiles.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted">No profiles yet.</li>}
        </ul>
      </div>
    </div>
  );
}
