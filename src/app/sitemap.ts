import type { MetadataRoute } from "next";
import { listAllPublicProfiles } from "@/server/public-profiles";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// Only consented + published profiles (listAllPublicProfiles applies PUBLIC_WHERE).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await listAllPublicProfiles();
  const latest = profiles.reduce<Date | undefined>((d, p) => (!d || p.updatedAt > d ? p.updatedAt : d), undefined);
  return [
    { url: siteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: siteUrl("/students"), lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    ...profiles.map((p) => ({
      url: siteUrl(`/students/${p.slug}`),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.isFeatured ? 0.8 : 0.7,
    })),
  ];
}
