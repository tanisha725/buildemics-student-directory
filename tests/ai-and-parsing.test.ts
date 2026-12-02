import { describe, expect, it } from "vitest";
import { groundedUrl, normalizeAiProfile } from "@/server/ai-normalize";
import { aiProfileJsonSchema, aiProfileSchema } from "@/server/ai-schema";
import { cleanExtractedText, hasPdfSignature, sniffImageType } from "@/lib/text-cleaning";
import { profileEditSchema } from "@/lib/profile-schema";
import { isValidSlug, slugify } from "@/lib/slug";
import { buildSearchText, tokenizeQuery } from "@/lib/search-text";

const aiOutput = {
  name: "Priya Raman",
  headline: "Student researcher",
  school: null,
  grade: "Grade 11",
  academicLevel: "GRADE_11",
  bio: "Bio",
  skills: ["Python", "python", "Pandas"],
  researchInterests: [],
  subjects: ["Climate & Environment", "Not a real subject"],
  research: [],
  projects: [
    { title: "AirWatch", description: null, technologies: ["Python"], url: "https://github.com/priya/airwatch" },
    { title: "Invented", description: null, technologies: [], url: "https://made-up.example.org/x" },
  ],
  achievements: [],
  links: { github: "github.com/priya", linkedin: "https://linkedin.com/in/fake", portfolio: null },
};

describe("AI output schema", () => {
  it("accepts a well-formed response", () => {
    expect(aiProfileSchema.safeParse(aiOutput).success).toBe(false); // invalid subject is rejected by the enum
    const fixed = { ...aiOutput, subjects: ["Climate & Environment"] };
    expect(aiProfileSchema.safeParse(fixed).success).toBe(true);
  });
  it("rejects missing fields (malformed model output)", () => {
    expect(aiProfileSchema.safeParse({ name: "x" }).success).toBe(false);
  });
  it("produces a JSON Schema without type arrays", () => {
    const s = JSON.stringify(aiProfileJsonSchema());
    expect(s).not.toContain('"type":["');
    expect(s).not.toContain("$schema");
  });
});

describe("normalising AI output", () => {
  const source = "github.com/priya ... https://github.com/priya/airwatch";
  const out = normalizeAiProfile(
    { ...aiOutput, subjects: ["Climate & Environment"] } as never,
    source,
    "Fallback",
  );
  it("dedupes skills case-insensitively", () => {
    expect(out.skills).toEqual(["Python", "Pandas"]);
  });
  it("keeps only URLs that appear in the student's sources", () => {
    expect(out.projects[0].url).toBe("https://github.com/priya/airwatch");
    expect(out.projects[1].url).toBeNull();
    expect(out.links.github).toBe("https://github.com/priya");
    expect(out.links.linkedin).toBeNull();
  });
  it("rejects javascript: URLs", () => {
    expect(groundedUrl("javascript:alert(1)", "javascript:alert(1)")).toBeNull();
  });
});

describe("PDF text cleaning", () => {
  it("re-joins hyphenated words and drops page numbers and repeated headers", () => {
    const pages = ["Header\nmachine learn-\ning project\n1", "Header\nsecond page\n2", "Header\nthird page\nPage 3 of 3"];
    const text = cleanExtractedText(pages);
    expect(text).toContain("machine learning project");
    expect(text).not.toContain("Header");
    expect(text).not.toMatch(/Page 3 of 3/);
  });
  it("detects files by content, not name", () => {
    expect(hasPdfSignature(new TextEncoder().encode("%PDF-1.7 ..."))).toBe(true);
    expect(hasPdfSignature(new TextEncoder().encode("not a pdf"))).toBe(false);
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("image/png");
  });
});

describe("profile editor validation", () => {
  const valid = {
    name: "Priya Raman",
    slug: "priya-raman",
    headline: "",
    bio: "",
    school: "",
    grade: "",
    academicLevel: null,
    skills: [],
    researchInterests: [],
    subjects: [],
    research: [],
    achievements: [],
    projects: [],
    links: { github: "", linkedin: "", portfolio: "", other: [] },
    showSchool: true,
    showEmail: false,
  };
  it("accepts a minimal profile and turns blanks into null", () => {
    const r = profileEditSchema.parse(valid);
    expect(r.headline).toBeNull();
    expect(r.links.github).toBeNull();
  });
  it("rejects unsafe links and bad slugs", () => {
    expect(profileEditSchema.safeParse({ ...valid, links: { ...valid.links, github: "javascript:alert(1)" } }).success).toBe(false);
    expect(profileEditSchema.safeParse({ ...valid, slug: "Bad Slug!" }).success).toBe(false);
    expect(profileEditSchema.safeParse({ ...valid, slug: "admin" }).success).toBe(false);
  });
  it("adds https:// to bare domains", () => {
    expect(profileEditSchema.parse({ ...valid, links: { ...valid.links, github: "github.com/me" } }).links.github).toBe(
      "https://github.com/me",
    );
  });
});

describe("slugs and search", () => {
  it("slugifies names", () => {
    expect(slugify("  Zoë D'Souza ")).toBe("zoe-d-souza");
    expect(isValidSlug("zoe-d-souza")).toBe(true);
  });
  it("excludes a hidden school from the search index", () => {
    const base = { name: "A", showSchool: false, school: "Hidden High", skills: [], researchInterests: [], subjects: [], research: [], projects: [] };
    expect(buildSearchText(base)).not.toContain("hidden high");
    expect(buildSearchText({ ...base, showSchool: true })).toContain("hidden high");
  });
  it("tokenises queries", () => {
    expect(tokenizeQuery("  Machine, Learning ")).toEqual(["machine", "learning"]);
  });
});
