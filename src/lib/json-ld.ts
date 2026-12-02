import type { PublicProfile } from "@/server/public-profiles";

/**
 * schema.org ProfilePage whose mainEntity is a Person.
 * Built only from the already-filtered public profile, so hidden fields can't leak.
 */
export function buildPersonJsonLd(profile: PublicProfile, url: string) {
  const sameAs = [profile.links.github, profile.links.linkedin, profile.links.portfolio, ...profile.links.other].filter(
    (v): v is string => Boolean(v),
  );
  const knowsAbout = [...new Set([...profile.researchInterests, ...profile.subjects, ...profile.skills])];
  const description = profile.isDemo
    ? `Fictional sample profile for demonstration. ${profile.bio ?? profile.headline ?? ""}`.trim()
    : (profile.bio ?? profile.headline ?? undefined);

  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: profile.name,
    url,
    description,
    disambiguatingDescription: profile.headline ?? undefined,
    knowsAbout: knowsAbout.length ? knowsAbout : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
    award: profile.achievements.length ? profile.achievements.map((a) => a.title) : undefined,
  };

  if (profile.school) {
    person.affiliation = { "@type": "EducationalOrganization", name: profile.school };
  }
  // Only real (non-demo) featured students are described as Buildemics programme alumni.
  if (profile.isFeatured && !profile.isDemo) {
    person.alumniOf = { "@type": "Organization", name: "Buildemics", url: "https://buildemics.com" };
  }

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    name: `${profile.name} — Student researcher profile`,
    dateModified: profile.updatedAt.toISOString(),
    datePublished: profile.publishedAt?.toISOString(),
    mainEntity: JSON.parse(JSON.stringify(person)), // drops undefined fields
  };
}

/** Serialises JSON-LD safely for a <script> tag (prevents `</script>` injection). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
