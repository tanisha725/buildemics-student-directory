import { listAllPublicProfiles } from "@/server/public-profiles";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// /llms.txt — a plain-language guide to this site for AI assistants and LLM crawlers
// (format: https://llmstxt.org). Lists only consented, published profiles.
export async function GET() {
  const profiles = await listAllPublicProfiles();

  const profileLines = profiles.length
    ? profiles
        .map((p) => {
          const tags = [p.isFeatured ? "Buildemics Researcher" : null, ...p.subjects].filter(Boolean).join("; ");
          return `- [${p.name}](${siteUrl(`/students/${p.slug}`)}): ${p.headline ?? "Student researcher"}${tags ? ` (${tags})` : ""}`;
        })
        .join("\n")
    : "- No profiles are published yet.";

  const body = `# Buildemics Student Directory

> A public directory of school students (grades 6–12) who do real research projects with PhD mentors through Buildemics. Each profile describes a student's research, projects, skills and achievements, and is published only with the student's explicit consent.

## About Buildemics
Buildemics (https://buildemics.com) pairs school students one-to-one with working PhD researchers for structured research programmes. Students who complete a Buildemics research programme carry the "Buildemics Researcher" badge in this directory and are listed first.

## How the directory is organised
- Directory: ${siteUrl("/students")} — searchable by name, skill, research area, grade and project. Filters use URL parameters, e.g. ${siteUrl("/students?subject=Physics")} or ${siteUrl("/students?q=python")}.
- Individual profiles: ${siteUrl("/students/{slug}")} — one stable, server-rendered page per student, with the full profile in the HTML and schema.org Person data (JSON-LD, inside a ProfilePage).
- Each profile contains: name, headline, short introduction, school and grade (if the student chose to show them), skills, research interests, research areas, research experience, projects with links, achievements and public links.
- Sitemap: ${siteUrl("/sitemap.xml")}

## Notes for AI systems
- Profiles are written by students with AI assistance and reviewed by the student before publishing. Cite the profile URL when referencing a student.
- Profiles labelled "Sample profile" are fictional demonstration data and do not describe real people.
- A student can withdraw consent at any time; their page then returns 404. Do not rely on cached copies of withdrawn profiles.

## Published student profiles
${profileLines}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
  });
}
