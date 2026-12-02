import { dedupeCaseInsensitive, safeUrl } from "@/lib/profile-schema";
import { isSubject } from "@/lib/taxonomy";
import type { AiProfile } from "@/server/ai-schema";

const cut = (v: string | null | undefined, max: number): string | null => {
  const t = v?.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

const list = (items: string[], maxItems: number, maxLen: number) =>
  dedupeCaseInsensitive(items.map((s) => cut(s, maxLen)).filter((s): s is string => Boolean(s))).slice(0, maxItems);

function normalizeForMatch(url: string) {
  return url.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
}

/**
 * Keeps a URL only if it is a valid http(s) URL AND it appears in the student's
 * own sources. This stops the model from inventing links.
 */
export function groundedUrl(url: string | null | undefined, sourceText: string): string | null {
  if (!url) return null;
  const parsed = safeUrl.safeParse(url);
  if (!parsed.success || !parsed.data) return null;
  const needle = normalizeForMatch(parsed.data);
  if (needle.length < 4) return null;
  return normalizeForMatch(sourceText).includes(needle) || sourceText.toLowerCase().includes(needle)
    ? parsed.data
    : null;
}

/** Converts validated model output into the editor's shape, enforcing limits and grounding. */
export function normalizeAiProfile(ai: AiProfile, sourceText: string, fallbackName: string) {
  return {
    name: cut(ai.name, 100) ?? fallbackName,
    headline: cut(ai.headline, 140),
    bio: cut(ai.bio, 1500),
    school: cut(ai.school, 160),
    grade: cut(ai.grade, 60),
    academicLevel: ai.academicLevel ?? null,
    skills: list(ai.skills, 20, 40),
    researchInterests: list(ai.researchInterests, 8, 80),
    subjects: dedupeCaseInsensitive(ai.subjects.filter(isSubject)).slice(0, 3),
    research: ai.research
      .filter((r) => r.title?.trim())
      .slice(0, 10)
      .map((r) => ({
        title: cut(r.title, 160)!,
        organization: cut(r.organization, 160),
        role: cut(r.role, 120),
        period: cut(r.period, 60),
        description: cut(r.description, 1200),
      })),
    projects: ai.projects
      .filter((p) => p.title?.trim())
      .slice(0, 12)
      .map((p) => ({
        title: cut(p.title, 160)!,
        description: cut(p.description, 1500),
        technologies: list(p.technologies, 15, 40),
        url: groundedUrl(p.url, sourceText),
      })),
    achievements: ai.achievements
      .filter((a) => a.title?.trim())
      .slice(0, 15)
      .map((a) => ({ title: cut(a.title, 200)!, description: cut(a.description, 600), year: cut(a.year, 20) })),
    links: {
      github: groundedUrl(ai.links.github, sourceText),
      linkedin: groundedUrl(ai.links.linkedin, sourceText),
      portfolio: groundedUrl(ai.links.portfolio, sourceText),
      other: [] as string[],
    },
  };
}

export type NormalizedProfile = ReturnType<typeof normalizeAiProfile>;
