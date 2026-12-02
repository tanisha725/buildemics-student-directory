import { z } from "zod";
import { ACADEMIC_LEVELS, SUBJECTS } from "@/lib/taxonomy";

// The exact shape the LLM must return. It is converted to JSON Schema and sent
// to the model (structured output), then the reply is validated against it again.
// Rule: unknown information is null or an empty array — never a guess.

const nullableString = z.string().nullable();

export const aiProfileSchema = z.object({
  name: nullableString.describe("Student's full name exactly as written in the sources, or null."),
  headline: nullableString.describe(
    "One-line professional headline under 120 characters, e.g. 'Student Researcher | Machine Learning & Climate Data'. Based only on the sources.",
  ),
  school: nullableString.describe("Current school or institution if stated, else null."),
  grade: nullableString.describe("Grade or year as written, e.g. 'Grade 11', else null."),
  academicLevel: z
    .enum(ACADEMIC_LEVELS)
    .nullable()
    .describe("Map the grade to this enum only if the grade/year is stated; otherwise null."),
  bio: nullableString.describe(
    "2–4 sentence third-person introduction (max ~600 characters) summarising only what the sources say.",
  ),
  skills: z.array(z.string()).describe("Concrete skills, tools and languages explicitly mentioned. Max 20."),
  researchInterests: z
    .array(z.string())
    .describe("Research topics the student states interest in or has worked on. Max 8."),
  subjects: z
    .array(z.enum(SUBJECTS))
    .describe("1–3 broad research areas from the allowed list that best fit the student's work."),
  research: z
    .array(
      z.object({
        title: z.string().describe("Research project or position title"),
        organization: nullableString.describe("Lab, programme, mentor's institution, if stated"),
        role: nullableString,
        period: nullableString.describe("Dates as written, if stated"),
        description: nullableString.describe("1–2 sentences on what the student did and found"),
      }),
    )
    .describe("Research experience only (not general coursework). Empty array if none."),
  projects: z
    .array(
      z.object({
        title: z.string(),
        description: nullableString.describe("1–2 sentences: what was built and why"),
        technologies: z.array(z.string()).describe("Only technologies the sources name for this project"),
        url: nullableString.describe("Project link copied exactly from the sources, else null"),
      }),
    )
    .describe("Projects from the resume and the student's project notes. Empty array if none."),
  achievements: z
    .array(
      z.object({
        title: z.string(),
        description: nullableString,
        year: nullableString,
      }),
    )
    .describe("Awards, competitions, publications, certifications explicitly listed. Empty array if none."),
  links: z.object({
    github: nullableString.describe("GitHub profile URL copied exactly from the sources, else null"),
    linkedin: nullableString.describe("LinkedIn URL copied exactly from the sources, else null"),
    portfolio: nullableString.describe("Personal website/portfolio URL copied exactly from the sources, else null"),
  }),
});

export type AiProfile = z.infer<typeof aiProfileSchema>;

/** JSON Schema for the model, limited to keywords Gemini's structured output supports. */
export function aiProfileJsonSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(aiProfileSchema, { target: "draft-7" }) as Record<string, unknown>;
  delete schema.$schema;
  return toAnyOfNullable(schema) as Record<string, unknown>;
}

/** Rewrites `type: ["string", "null"]` as `anyOf: [{type: "string"}, {type: "null"}]`. */
function toAnyOfNullable(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toAnyOfNullable);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) out[k] = toAnyOfNullable(v);
  if (Array.isArray(out.type)) {
    const types = out.type as string[];
    delete out.type;
    out.anyOf = types.map((t) => ({ type: t }));
  }
  return out;
}
