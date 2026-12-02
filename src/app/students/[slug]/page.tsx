import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProfileView } from "@/components/profile-view";
import { ShareButton } from "@/components/share-button";
import { getPublicProfileBySlug } from "@/server/public-profiles";
import { buildPersonJsonLd, jsonLdScript } from "@/lib/json-ld";
import { siteUrl } from "@/lib/site";

// Rendered on every request from the database: the full profile is in the initial
// HTML for crawlers, and a withdrawn consent takes effect immediately.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicProfileBySlug(slug);
  if (result.kind !== "found") return { title: "Profile not found", robots: { index: false } };

  const p = result.profile;
  const url = siteUrl(`/students/${p.slug}`);
  const description = (p.bio ?? p.headline ?? `${p.name} — student researcher on Buildemics.`).slice(0, 160);
  const title = p.headline ? `${p.name} — ${p.headline}` : `${p.name} — Student researcher`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function StudentProfilePage({ params }: Props) {
  const { slug } = await params;
  const result = await getPublicProfileBySlug(slug);
  if (result.kind === "redirect") permanentRedirect(`/students/${result.slug}`);
  if (result.kind === "not-found") notFound();

  const profile = result.profile;
  const url = siteUrl(`/students/${profile.slug}`);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(buildPersonJsonLd(profile, url)) }} />
      <nav aria-label="Breadcrumb" className="mx-auto mb-6 max-w-4xl">
        <Link href="/students" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-spark">
          <ArrowLeft className="size-4" aria-hidden /> All students
        </Link>
      </nav>
      <ProfileView profile={profile} actions={<ShareButton url={url} title={`${profile.name} on Buildemics`} />} />
    </div>
  );
}
