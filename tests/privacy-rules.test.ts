import { describe, expect, it } from "vitest";
import { buildDirectoryWhere, parseDirectoryFilters, PUBLIC_WHERE } from "@/server/directory-query";
import { getDashboardStatus, getPublishBlockers, isPubliclyVisible, type StatusInput } from "@/lib/profile-status";
import { toPublicCard, toPublicProfile } from "@/server/public-profiles";
import { buildPersonJsonLd, jsonLdScript } from "@/lib/json-ld";
import { safeNextPath } from "@/lib/safe-redirect";

const complete: StatusInput = {
  hasSources: true,
  aiGeneratedAt: new Date(),
  name: "Test Student",
  headline: "Student researcher",
  bio: "Bio",
  skills: ["Python"],
  researchInterests: [],
  consentGiven: true,
  status: "DRAFT",
};

describe("public visibility rule", () => {
  it("requires both consent and publication", () => {
    expect(isPubliclyVisible({ consentGiven: true, status: "PUBLISHED" })).toBe(true);
    expect(isPubliclyVisible({ consentGiven: false, status: "PUBLISHED" })).toBe(false);
    expect(isPubliclyVisible({ consentGiven: true, status: "DRAFT" })).toBe(false);
  });

  it("always includes consent + published in every directory query", () => {
    const cases = [{}, { q: "python" }, { skill: "Python", subject: "Physics", level: "GRADE_11", project: "x" }, { featured: true }];
    for (const filters of cases) {
      const where = buildDirectoryWhere(filters);
      expect(where.consentGiven).toBe(true);
      expect(where.status).toBe("PUBLISHED");
    }
  });

  it("cannot be overridden through URL parameters", () => {
    const filters = parseDirectoryFilters({ consentGiven: "false", status: "DRAFT", q: "a" } as never);
    expect(buildDirectoryWhere(filters)).toMatchObject(PUBLIC_WHERE);
  });

  it("ignores unknown subjects and levels instead of failing", () => {
    const where = buildDirectoryWhere({ subject: "Astrology", level: "GRADE_99" });
    expect(where.AND).toEqual([]);
  });
});

describe("publish rules and dashboard status", () => {
  it("blocks publishing without consent", () => {
    expect(getPublishBlockers({ ...complete, consentGiven: false })).toHaveLength(1);
  });
  it("blocks publishing an empty profile", () => {
    const blockers = getPublishBlockers({ ...complete, headline: null, bio: null, skills: [] });
    expect(blockers.length).toBe(3);
  });
  it("reports each status", () => {
    const empty = { ...complete, hasSources: false, aiGeneratedAt: null, headline: null, bio: null, consentGiven: false };
    expect(getDashboardStatus(empty)).toBe("NOT_STARTED");
    expect(getDashboardStatus({ ...empty, hasSources: true })).toBe("AWAITING_GENERATION");
    expect(getDashboardStatus({ ...complete, consentGiven: false })).toBe("DRAFT");
    expect(getDashboardStatus(complete)).toBe("READY_TO_PUBLISH");
    expect(getDashboardStatus({ ...complete, status: "PUBLISHED" })).toBe("PUBLISHED");
  });
});

const row = {
  slug: "s",
  name: "N",
  headline: null,
  school: "Secret School",
  showSchool: false,
  grade: "Grade 9",
  academicLevel: "GRADE_9" as const,
  skills: [],
  researchInterests: [],
  subjects: [],
  isFeatured: true,
  isDemo: false,
  _count: { projects: 0 },
  bio: null,
  research: [],
  achievements: [],
  links: {},
  showEmail: false,
  publishedAt: new Date(),
  updatedAt: new Date(),
  user: { email: "private@example.com" },
  projects: [],
};

describe("field-level privacy", () => {
  it("removes the school when hidden", () => {
    expect(toPublicCard(row).school).toBeNull();
    expect(toPublicCard({ ...row, showSchool: true }).school).toBe("Secret School");
  });
  it("removes the email unless the student opts in", () => {
    expect(toPublicProfile(row).email).toBeNull();
    expect(JSON.stringify(toPublicProfile(row))).not.toContain("private@example.com");
    expect(toPublicProfile({ ...row, showEmail: true }).email).toBe("private@example.com");
  });
});

describe("JSON-LD", () => {
  const profile = toPublicProfile({ ...row, showSchool: true });
  it("produces a schema.org Person inside a ProfilePage", () => {
    const ld = buildPersonJsonLd(profile, "https://x.test/students/s");
    expect(ld["@type"]).toBe("ProfilePage");
    expect(ld.mainEntity["@type"]).toBe("Person");
    expect(ld.mainEntity.affiliation.name).toBe("Secret School");
    expect(ld.mainEntity.alumniOf.name).toBe("Buildemics");
  });
  it("never claims fictional demo profiles are Buildemics alumni", () => {
    const ld = buildPersonJsonLd({ ...profile, isDemo: true }, "https://x.test/s");
    expect(ld.mainEntity.alumniOf).toBeUndefined();
    expect(ld.mainEntity.description).toMatch(/^Fictional sample profile/);
  });
  it("omits a hidden school", () => {
    const ld = buildPersonJsonLd(toPublicProfile(row), "https://x.test/s");
    expect(ld.mainEntity.affiliation).toBeUndefined();
  });
  it("escapes </script> in user content", () => {
    expect(jsonLdScript({ name: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});

describe("login redirect safety", () => {
  it("only allows same-site paths", () => {
    expect(safeNextPath("/dashboard/profile")).toBe("/dashboard/profile");
    expect(safeNextPath("https://evil.test")).toBe("/dashboard");
    expect(safeNextPath("//evil.test")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
});
