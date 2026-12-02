import type { Prisma } from "@/generated/prisma/client";
import { tokenizeQuery } from "@/lib/search-text";
import { isAcademicLevel, isSubject } from "@/lib/taxonomy";

/** A profile is public only with explicit consent AND an explicit publish. */
export const PUBLIC_WHERE = {
  consentGiven: true,
  status: "PUBLISHED",
} as const satisfies Prisma.StudentProfileWhereInput;

export type DirectoryFilters = {
  q?: string;
  skill?: string;
  subject?: string;
  level?: string;
  project?: string;
  featured?: boolean;
  page?: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  const t = s?.trim();
  return t ? t.slice(0, 100) : undefined;
}

export function parseDirectoryFilters(sp: SearchParams): DirectoryFilters {
  const page = Number.parseInt(first(sp.page) ?? "1", 10);
  return {
    q: first(sp.q),
    skill: first(sp.skill),
    subject: first(sp.subject),
    level: first(sp.level),
    project: first(sp.project),
    featured: first(sp.featured) === "1",
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 1000) : 1,
  };
}

/** Builds the WHERE clause. PUBLIC_WHERE is always included and cannot be overridden. */
export function buildDirectoryWhere(f: DirectoryFilters): Prisma.StudentProfileWhereInput {
  const and: Prisma.StudentProfileWhereInput[] = [];

  for (const token of tokenizeQuery(f.q)) {
    and.push({ searchText: { contains: token } });
  }
  if (f.skill) and.push({ skillTags: { has: f.skill.toLowerCase() } });
  if (f.subject && isSubject(f.subject)) and.push({ subjects: { has: f.subject } });
  if (f.level && isAcademicLevel(f.level)) and.push({ academicLevel: f.level });
  if (f.featured) and.push({ isFeatured: true });
  if (f.project) {
    const p = f.project;
    and.push({
      projects: {
        some: {
          OR: [
            { title: { contains: p, mode: "insensitive" } },
            { description: { contains: p, mode: "insensitive" } },
            { technologies: { has: p } },
          ],
        },
      },
    });
  }

  return { ...PUBLIC_WHERE, AND: and };
}

export function hasActiveFilters(f: DirectoryFilters): boolean {
  return Boolean(f.q || f.skill || f.subject || f.level || f.project || f.featured);
}
