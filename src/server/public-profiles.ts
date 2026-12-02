import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { buildDirectoryWhere, PUBLIC_WHERE, type DirectoryFilters } from "@/server/directory-query";
import {
  parseAchievements,
  parseLinks,
  parseResearch,
  type Achievement,
  type ProfileLinks,
  type ResearchExperience,
} from "@/lib/profile-schema";
import type { AcademicLevelValue } from "@/lib/taxonomy";

// THE ONLY place public profile data is read. Every query below is filtered by
// PUBLIC_WHERE (consent given AND published), and only public-safe fields are selected.

export const DIRECTORY_PAGE_SIZE = 12;

const cardSelect = {
  slug: true,
  name: true,
  headline: true,
  school: true,
  showSchool: true,
  grade: true,
  academicLevel: true,
  skills: true,
  researchInterests: true,
  subjects: true,
  isFeatured: true,
  isDemo: true,
  _count: { select: { projects: true } },
} satisfies Prisma.StudentProfileSelect;

const profileSelect = {
  ...cardSelect,
  bio: true,
  research: true,
  achievements: true,
  links: true,
  showEmail: true,
  publishedAt: true,
  updatedAt: true,
  user: { select: { email: true } },
  projects: {
    orderBy: { position: "asc" },
    select: { title: true, description: true, technologies: true, url: true },
  },
} satisfies Prisma.StudentProfileSelect;

type CardRow = Prisma.StudentProfileGetPayload<{ select: typeof cardSelect }>;
type ProfileRow = Prisma.StudentProfileGetPayload<{ select: typeof profileSelect }>;

export type PublicProfileCard = {
  slug: string;
  name: string;
  headline: string | null;
  school: string | null;
  grade: string | null;
  academicLevel: AcademicLevelValue | null;
  skills: string[];
  researchInterests: string[];
  subjects: string[];
  projectCount: number;
  isFeatured: boolean;
  isDemo: boolean;
};

export type PublicProfile = PublicProfileCard & {
  bio: string | null;
  email: string | null;
  research: ResearchExperience[];
  achievements: Achievement[];
  links: ProfileLinks;
  projects: { title: string; description: string | null; technologies: string[]; url: string | null }[];
  publishedAt: Date | null;
  updatedAt: Date;
};

/** Applies field-level visibility. Hidden fields are removed here, on the server. */
export function toPublicCard(row: CardRow): PublicProfileCard {
  return {
    slug: row.slug,
    name: row.name,
    headline: row.headline,
    school: row.showSchool ? row.school : null,
    grade: row.grade,
    academicLevel: row.academicLevel,
    skills: row.skills,
    researchInterests: row.researchInterests,
    subjects: row.subjects,
    projectCount: row._count.projects,
    isFeatured: row.isFeatured,
    isDemo: row.isDemo,
  };
}

export function toPublicProfile(row: ProfileRow): PublicProfile {
  return {
    ...toPublicCard(row),
    bio: row.bio,
    email: row.showEmail ? row.user.email : null,
    research: parseResearch(row.research),
    achievements: parseAchievements(row.achievements),
    links: parseLinks(row.links),
    projects: row.projects,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  };
}

// Featured researchers first, then most recently published.
const DIRECTORY_ORDER: Prisma.StudentProfileOrderByWithRelationInput[] = [
  { isFeatured: "desc" },
  { publishedAt: "desc" },
  { id: "asc" },
];

export async function searchPublicProfiles(filters: DirectoryFilters) {
  const where = buildDirectoryWhere(filters);
  const page = Math.max(1, filters.page ?? 1);
  const [total, rows] = await prisma.$transaction([
    prisma.studentProfile.count({ where }),
    prisma.studentProfile.findMany({
      where,
      orderBy: DIRECTORY_ORDER,
      skip: (page - 1) * DIRECTORY_PAGE_SIZE,
      take: DIRECTORY_PAGE_SIZE,
      select: cardSelect,
    }),
  ]);
  return {
    profiles: rows.map(toPublicCard),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / DIRECTORY_PAGE_SIZE)),
  };
}

export async function getFeaturedProfiles(limit = 6): Promise<PublicProfileCard[]> {
  const rows = await prisma.studentProfile.findMany({
    where: PUBLIC_WHERE,
    orderBy: DIRECTORY_ORDER,
    take: limit,
    select: cardSelect,
  });
  return rows.map(toPublicCard);
}

export type PublicProfileLookup =
  | { kind: "found"; profile: PublicProfile }
  | { kind: "redirect"; slug: string }
  | { kind: "not-found" };

/**
 * Looks up a profile for /students/[slug]. Unpublished or non-consented profiles
 * return "not-found" — indistinguishable from a slug that never existed.
 */
export async function getPublicProfileBySlug(slug: string): Promise<PublicProfileLookup> {
  const row = await prisma.studentProfile.findFirst({
    where: { ...PUBLIC_WHERE, slug },
    select: profileSelect,
  });
  if (row) return { kind: "found", profile: toPublicProfile(row) };

  const redirect = await prisma.slugRedirect.findUnique({
    where: { oldSlug: slug },
    select: { profile: { select: { slug: true, consentGiven: true, status: true } } },
  });
  if (redirect && redirect.profile.consentGiven && redirect.profile.status === "PUBLISHED") {
    return { kind: "redirect", slug: redirect.profile.slug };
  }
  return { kind: "not-found" };
}

/** Every public profile, for sitemap.xml and llms.txt. */
export async function listAllPublicProfiles() {
  return prisma.studentProfile.findMany({
    where: PUBLIC_WHERE,
    orderBy: DIRECTORY_ORDER,
    select: { slug: true, name: true, headline: true, subjects: true, isFeatured: true, updatedAt: true },
  });
}

/** Values for the directory filter dropdowns, computed from public profiles only. */
export async function getDirectoryFacets() {
  const rows = await prisma.studentProfile.findMany({
    where: PUBLIC_WHERE,
    select: { skills: true, subjects: true, academicLevel: true },
  });
  const skillCounts = new Map<string, { label: string; count: number }>();
  const subjectCounts = new Map<string, number>();
  const levels = new Set<AcademicLevelValue>();
  for (const r of rows) {
    for (const s of r.skills) {
      const key = s.toLowerCase();
      const entry = skillCounts.get(key) ?? { label: s, count: 0 };
      entry.count++;
      skillCounts.set(key, entry);
    }
    for (const s of r.subjects) subjectCounts.set(s, (subjectCounts.get(s) ?? 0) + 1);
    if (r.academicLevel) levels.add(r.academicLevel);
  }
  return {
    skills: [...skillCounts.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 60)
      .map((s) => s.label),
    subjects: [...subjectCounts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s),
    levels: [...levels],
    totalProfiles: rows.length,
  };
}

/** The owner's own profile in public shape, for the dashboard preview (any status). */
export async function getOwnerPreview(userId: string): Promise<PublicProfile | null> {
  const row = await prisma.studentProfile.findUnique({ where: { userId }, select: profileSelect });
  return row ? toPublicProfile(row) : null;
}
