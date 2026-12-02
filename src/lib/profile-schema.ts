import { z } from "zod";
import { ACADEMIC_LEVELS, SUBJECTS } from "@/lib/taxonomy";
import { isValidSlug } from "@/lib/slug";

// ───────────── Shared pieces ─────────────

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

/** Only http(s) URLs are allowed — this blocks `javascript:` links in user content. */
export const safeUrl = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "Enter a valid web address (https://…)");

const optionalUrl = safeUrl.nullish().transform((v) => (v ? v : null));

const tagList = (maxItems: number, maxLen = 60) =>
  z
    .array(z.string().trim().min(1).max(maxLen))
    .max(maxItems)
    .transform((items) => dedupeCaseInsensitive(items));

export function dedupeCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

export const researchExperienceSchema = z.object({
  title: trimmed(160).min(1, "Give this research entry a title"),
  organization: optionalText(160),
  role: optionalText(120),
  period: optionalText(60),
  description: optionalText(1200),
});

export const achievementSchema = z.object({
  title: trimmed(200).min(1, "Give this achievement a title"),
  description: optionalText(600),
  year: optionalText(20),
});

export const profileLinksSchema = z.object({
  github: optionalUrl,
  linkedin: optionalUrl,
  portfolio: optionalUrl,
  other: z.array(safeUrl.pipe(z.string().min(1))).max(5).default([]),
});

export const profileProjectSchema = z.object({
  title: trimmed(160).min(1, "Every project needs a title"),
  description: optionalText(1500),
  technologies: tagList(15, 40),
  url: optionalUrl,
});

export type ResearchExperience = z.infer<typeof researchExperienceSchema>;
export type Achievement = z.infer<typeof achievementSchema>;
export type ProfileLinks = z.infer<typeof profileLinksSchema>;
export type ProfileProjectInput = z.infer<typeof profileProjectSchema>;

// ───────────── What the student can save from the editor ─────────────

export const profileEditSchema = z.object({
  name: trimmed(100).min(2, "Enter your full name"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidSlug, "Use 3–60 lowercase letters, numbers and single hyphens"),
  headline: optionalText(140),
  bio: optionalText(1500),
  school: optionalText(160),
  grade: optionalText(60),
  academicLevel: z.enum(ACADEMIC_LEVELS).nullish().transform((v) => v ?? null),
  skills: tagList(30, 40),
  researchInterests: tagList(15, 80),
  subjects: z.array(z.enum(SUBJECTS)).max(4),
  research: z.array(researchExperienceSchema).max(10),
  achievements: z.array(achievementSchema).max(15),
  projects: z.array(profileProjectSchema).max(12),
  links: profileLinksSchema,
  showSchool: z.boolean(),
  showEmail: z.boolean(),
});

export type ProfileEditInput = z.input<typeof profileEditSchema>;
export type ProfileEditData = z.output<typeof profileEditSchema>;

// ───────────── Parsing JSON columns safely ─────────────

export function parseResearch(value: unknown): ResearchExperience[] {
  const r = z.array(researchExperienceSchema).safeParse(value);
  return r.success ? r.data : [];
}
export function parseAchievements(value: unknown): Achievement[] {
  const r = z.array(achievementSchema).safeParse(value);
  return r.success ? r.data : [];
}
export function parseLinks(value: unknown): ProfileLinks {
  const r = profileLinksSchema.safeParse(value ?? {});
  return r.success ? r.data : { github: null, linkedin: null, portfolio: null, other: [] };
}
