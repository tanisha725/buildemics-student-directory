import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { CONSENT_STATEMENT } from "@/lib/site";
import { isValidSlug, slugify } from "@/lib/slug";
import { buildSearchText } from "@/lib/search-text";
import { getPublishBlockers, type StatusInput } from "@/lib/profile-status";
import { parseResearch, type ProfileEditData } from "@/lib/profile-schema";

// Every function here takes the *session* user's id, never an id from the
// request body, so a student can only ever read or change their own profile.

export class ProfileError extends Error {}

const ownProfileInclude = {
  projects: { orderBy: { position: "asc" } },
} satisfies Prisma.StudentProfileInclude;

export type OwnProfile = Prisma.StudentProfileGetPayload<{ include: typeof ownProfileInclude }>;

/** Finds a free slug based on `base`, appending -2, -3… when taken. */
async function findFreeSlug(base: string, excludeProfileId?: string): Promise<string> {
  let root = slugify(base);
  if (!isValidSlug(root)) root = `student-${root}`.replace(/-+$/, "");
  if (!isValidSlug(root)) root = "student";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    if (await isSlugAvailable(candidate, excludeProfileId)) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

async function isSlugAvailable(slug: string, profileId?: string): Promise<boolean> {
  const [taken, redirect] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { slug }, select: { id: true } }),
    prisma.slugRedirect.findUnique({ where: { oldSlug: slug }, select: { profileId: true } }),
  ]);
  if (taken && taken.id !== profileId) return false;
  if (redirect && redirect.profileId !== profileId) return false;
  return true;
}

export async function getOrCreateOwnProfile(user: { id: string; name: string }): Promise<OwnProfile> {
  const existing = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    include: ownProfileInclude,
  });
  if (existing) return existing;

  const slug = await findFreeSlug(user.name || "student");
  try {
    return await prisma.studentProfile.create({
      data: { userId: user.id, name: user.name || "", slug },
      include: ownProfileInclude,
    });
  } catch {
    // Two tabs racing to create the profile: return the one that won.
    const again = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      include: ownProfileInclude,
    });
    if (again) return again;
    throw new ProfileError("Could not create your profile. Please refresh the page.");
  }
}

export async function getOwnSources(userId: string) {
  const [resumes, sourceProjects] = await Promise.all([
    prisma.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        pageCount: true,
        charCount: true,
        createdAt: true,
        file: { select: { originalName: true, sizeBytes: true } },
      },
    }),
    prisma.sourceProject.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        links: true,
        createdAt: true,
        file: { select: { originalName: true, sizeBytes: true } },
      },
    }),
  ]);
  return { resumes, sourceProjects };
}

export function toStatusInput(profile: OwnProfile, hasSources: boolean): StatusInput {
  return {
    hasSources,
    aiGeneratedAt: profile.aiGeneratedAt,
    name: profile.name,
    headline: profile.headline,
    bio: profile.bio,
    skills: profile.skills,
    researchInterests: profile.researchInterests,
    consentGiven: profile.consentGiven,
    status: profile.status,
  };
}

/** Saves the editor form. If the slug changes, the old URL keeps redirecting. */
export async function saveOwnProfile(userId: string, data: ProfileEditData) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId }, select: { id: true, slug: true } });
  if (!profile) throw new ProfileError("Profile not found.");

  if (data.slug !== profile.slug && !(await isSlugAvailable(data.slug, profile.id))) {
    throw new ProfileError("That profile URL is already taken. Try another one.");
  }

  const searchText = buildSearchText({
    ...data,
    research: data.research,
    projects: data.projects,
  });

  await prisma.$transaction(async (tx) => {
    if (data.slug !== profile.slug) {
      // Keep the old URL working and free up the new one if it was one of our own old slugs.
      await tx.slugRedirect.deleteMany({ where: { oldSlug: data.slug, profileId: profile.id } });
      await tx.slugRedirect.upsert({
        where: { oldSlug: profile.slug },
        create: { oldSlug: profile.slug, profileId: profile.id },
        update: { profileId: profile.id },
      });
    }
    await tx.studentProfile.update({
      where: { id: profile.id },
      data: {
        name: data.name,
        slug: data.slug,
        headline: data.headline,
        bio: data.bio,
        school: data.school,
        grade: data.grade,
        academicLevel: data.academicLevel,
        skills: data.skills,
        skillTags: data.skills.map((s) => s.toLowerCase()),
        researchInterests: data.researchInterests,
        subjects: data.subjects,
        research: data.research,
        achievements: data.achievements,
        links: data.links,
        showSchool: data.showSchool,
        showEmail: data.showEmail,
        searchText,
      },
    });
    await tx.profileProject.deleteMany({ where: { profileId: profile.id } });
    if (data.projects.length) {
      await tx.profileProject.createMany({
        data: data.projects.map((p, i) => ({ ...p, profileId: profile.id, position: i })),
      });
    }
  });

  // Re-check publish rules after an edit (e.g. the headline was cleared).
  return enforcePublishRules(userId);
}

/**
 * Consent is recorded in the audit log every time it changes. Revoking consent also
 * unpublishes, so the profile can only reappear after a fresh, explicit publish.
 */
export async function setOwnConsent(userId: string, granted: boolean) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw new ProfileError("Profile not found.");
  const now = new Date();
  await prisma.$transaction([
    prisma.studentProfile.update({
      where: { id: profile.id },
      data: granted
        ? { consentGiven: true, consentUpdatedAt: now }
        : { consentGiven: false, consentUpdatedAt: now, status: "DRAFT", publishedAt: null },
    }),
    prisma.consentEvent.create({
      data: { userId, profileId: profile.id, granted, statement: CONSENT_STATEMENT },
    }),
  ]);
}

export async function publishOwnProfile(userId: string) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId }, include: ownProfileInclude });
  if (!profile) throw new ProfileError("Profile not found.");
  const blockers = getPublishBlockers(toStatusInput(profile, true));
  if (blockers.length) throw new ProfileError(blockers.join(" "));
  await prisma.studentProfile.update({
    where: { id: profile.id },
    data: { status: "PUBLISHED", publishedAt: profile.publishedAt ?? new Date() },
  });
  return profile.slug;
}

export async function unpublishOwnProfile(userId: string) {
  await prisma.studentProfile.update({
    where: { userId },
    data: { status: "DRAFT", publishedAt: null },
  });
}

/** Unpublishes automatically if an edit made the profile incomplete. Returns true if it did. */
async function enforcePublishRules(userId: string): Promise<boolean> {
  const profile = await prisma.studentProfile.findUnique({ where: { userId }, include: ownProfileInclude });
  if (!profile || profile.status !== "PUBLISHED") return false;
  if (getPublishBlockers(toStatusInput(profile, true)).length === 0) return false;
  await unpublishOwnProfile(userId);
  return true;
}

// ───────────── Admin ─────────────

/** Only callable after assertAdmin(). Students cannot reach this. */
export async function setFeatured(profileId: string, featured: boolean) {
  await prisma.studentProfile.update({
    where: { id: profileId },
    data: { isFeatured: featured, featuredAt: featured ? new Date() : null },
  });
}

export async function listProfilesForAdmin() {
  return prisma.studentProfile.findMany({
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      headline: true,
      status: true,
      consentGiven: true,
      isFeatured: true,
      isDemo: true,
      updatedAt: true,
    },
  });
}

/** Helper used by the AI pipeline to rebuild derived columns after generation. */
export function derivedColumns(p: {
  name: string;
  headline: string | null;
  school: string | null;
  showSchool: boolean;
  skills: string[];
  researchInterests: string[];
  subjects: string[];
  research: unknown;
  projects: { title: string; description: string | null; technologies: string[] }[];
}) {
  return {
    skillTags: p.skills.map((s) => s.toLowerCase()),
    searchText: buildSearchText({ ...p, research: parseResearch(p.research) }),
  };
}
