type SearchableProfile = {
  name: string;
  headline?: string | null;
  school?: string | null;
  showSchool: boolean;
  skills: string[];
  researchInterests: string[];
  subjects: string[];
  research: { title: string; organization?: string | null }[];
  projects: { title: string; description?: string | null; technologies: string[] }[];
};

/**
 * Builds the lower-cased text that keyword search runs against.
 * Only fields that may appear publicly are included (school only if shown).
 */
export function buildSearchText(p: SearchableProfile): string {
  return [
    p.name,
    p.headline,
    p.showSchool ? p.school : null,
    ...p.skills,
    ...p.researchInterests,
    ...p.subjects,
    ...p.research.flatMap((r) => [r.title, r.organization]),
    ...p.projects.flatMap((pr) => [pr.title, pr.description, ...pr.technologies]),
  ]
    .filter(Boolean)
    .join(" • ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 20000);
}

/** Splits a search box query into lower-case tokens (max 6). */
export function tokenizeQuery(q: string | undefined | null): string[] {
  if (!q) return [];
  return q
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 50)
    .slice(0, 6);
}
