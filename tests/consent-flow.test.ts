// Integration test against the real database: the consent and publication workflow.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  getOrCreateOwnProfile,
  publishOwnProfile,
  saveOwnProfile,
  setOwnConsent,
  ProfileError,
} from "@/server/profile-service";
import { getPublicProfileBySlug, listAllPublicProfiles, searchPublicProfiles } from "@/server/public-profiles";
import { profileEditSchema } from "@/lib/profile-schema";

const id = randomUUID();
const user = { id, name: "Consent Test Student" };
let slug = "";

const edit = (overrides: Record<string, unknown> = {}) =>
  profileEditSchema.parse({
    name: "Consent Test Student",
    slug: `consent-test-${id.slice(0, 8)}`,
    headline: "Testing consent",
    bio: "A test profile for the consent workflow.",
    school: "Private Test School",
    grade: "Grade 10",
    academicLevel: "GRADE_10",
    skills: ["Zebrafishology"],
    researchInterests: [],
    subjects: ["Physics"],
    research: [],
    achievements: [],
    projects: [{ title: "Test project", description: null, technologies: [], url: null }],
    links: { github: null, linkedin: null, portfolio: null, other: [] },
    showSchool: false,
    showEmail: false,
    ...overrides,
  });

beforeAll(async () => {
  await prisma.user.create({ data: { id, name: user.name, email: `${id}@example.com` } });
});

afterAll(async () => {
  await prisma.user.delete({ where: { id } }).catch(() => undefined);
  await prisma.$disconnect();
});

describe("consent and publication workflow", () => {
  it("creates profiles private by default", async () => {
    const p = await getOrCreateOwnProfile(user);
    expect(p.consentGiven).toBe(false);
    expect(p.status).toBe("DRAFT");
    await saveOwnProfile(id, edit());
    slug = edit().slug;
    expect((await getPublicProfileBySlug(slug)).kind).toBe("not-found");
  });

  it("refuses to publish without consent", async () => {
    await expect(publishOwnProfile(id)).rejects.toBeInstanceOf(ProfileError);
  });

  it("consent alone does not publish", async () => {
    await setOwnConsent(id, true);
    expect((await getPublicProfileBySlug(slug)).kind).toBe("not-found");
  });

  it("consent + publish makes the profile public, without hidden fields", async () => {
    await publishOwnProfile(id);
    const result = await getPublicProfileBySlug(slug);
    expect(result.kind).toBe("found");
    if (result.kind === "found") {
      expect(result.profile.school).toBeNull();
      expect(result.profile.email).toBeNull();
    }
    const search = await searchPublicProfiles({ q: "zebrafishology" });
    expect(search.profiles.map((p) => p.slug)).toContain(slug);
    expect((await listAllPublicProfiles()).map((p) => p.slug)).toContain(slug);
  });

  it("changing the slug redirects the old URL", async () => {
    const newSlug = `${slug}-renamed`;
    await saveOwnProfile(id, edit({ slug: newSlug }));
    expect(await getPublicProfileBySlug(slug)).toEqual({ kind: "redirect", slug: newSlug });
    slug = newSlug;
  });

  it("withdrawing consent removes the profile everywhere immediately", async () => {
    await setOwnConsent(id, false);
    expect((await getPublicProfileBySlug(slug)).kind).toBe("not-found");
    expect((await searchPublicProfiles({ q: "zebrafishology" })).total).toBe(0);
    expect((await listAllPublicProfiles()).map((p) => p.slug)).not.toContain(slug);
    const p = await prisma.studentProfile.findUnique({ where: { userId: id } });
    expect(p?.status).toBe("DRAFT"); // must be re-published explicitly
  });

  it("records every consent decision in the audit log", async () => {
    const events = await prisma.consentEvent.findMany({ where: { userId: id }, orderBy: { createdAt: "asc" } });
    expect(events.map((e) => e.granted)).toEqual([true, false]);
    expect(events[0].statement).toBe("Show my profile in the Buildemics public directory.");
  });

  it("featured profiles are listed first", async () => {
    const { profiles } = await searchPublicProfiles({});
    const firstNonFeatured = profiles.findIndex((p) => !p.isFeatured);
    if (firstNonFeatured >= 0) expect(profiles.slice(firstNonFeatured).every((p) => !p.isFeatured)).toBe(true);
  });
});
