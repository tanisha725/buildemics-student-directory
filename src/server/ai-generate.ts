import "server-only";
import { prisma } from "@/lib/prisma";
import { aiProfileJsonSchema, aiProfileSchema, type AiProfile } from "@/server/ai-schema";
import { buildUserPrompt, SYSTEM_PROMPT, type SourceBundle } from "@/server/ai-prompt";
import { normalizeAiProfile } from "@/server/ai-normalize";
import { derivedColumns } from "@/server/profile-service";
import { activeModel, callLLM, ProviderError, type ChatMessage } from "@/server/ai-providers";

export class GenerationError extends Error {}

export const GENERATIONS_PER_HOUR = 5;
const MAX_ATTEMPTS = 3;

/** Gathers the student's private sources: latest resume + their project notes. */
async function loadSources(userId: string, accountName: string): Promise<SourceBundle> {
  const [resume, projects] = await Promise.all([
    prisma.resume.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { extractedText: true } }),
    prisma.sourceProject.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { title: true, description: true, links: true, fileText: true },
    }),
  ]);
  return { accountName, resumeText: resume?.extractedText ?? null, projects };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls the model with structured output and validates the reply with Zod.
 * On invalid output it retries, telling the model exactly what was wrong.
 */
async function callModel(userPrompt: string): Promise<{ profile: AiProfile; attempts: number }> {
  const messages: ChatMessage[] = [{ role: "user", content: userPrompt }];
  const jsonSchema = aiProfileJsonSchema();
  let lastError = "The AI returned an unexpected response.";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let text: string;
    try {
      text = await callLLM({ system: SYSTEM_PROMPT, messages, jsonSchema });
    } catch (err) {
      if (!(err instanceof ProviderError)) throw err;
      lastError = err.message;
      if (!err.retryable || attempt === MAX_ATTEMPTS) throw new GenerationError(err.message);
      await sleep(1000 * 2 ** (attempt - 1));
      continue;
    }

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      lastError = "The AI returned malformed JSON.";
      messages.push(
        { role: "assistant", content: text },
        { role: "user", content: "That was not valid JSON. Reply again with only the JSON object." },
      );
      continue;
    }

    const parsed = aiProfileSchema.safeParse(json);
    if (parsed.success) return { profile: parsed.data, attempts: attempt };

    lastError = "The AI response didn't match the expected profile format.";
    const issues = parsed.error.issues
      .slice(0, 8)
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    messages.push(
      { role: "assistant", content: text },
      { role: "user", content: `The JSON failed validation:\n${issues}\nReturn the corrected JSON object.` },
    );
  }
  throw new GenerationError(`${lastError} Please try again.`);
}

/**
 * The full pipeline: sources → prompt → LLM → validate → normalise → save as draft.
 * The existing draft is only replaced after a fully valid result.
 */
export async function generateProfileForUser(user: { id: string; name: string }) {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recentRuns = await prisma.generationRun.count({ where: { userId: user.id, createdAt: { gte: since } } });
  if (recentRuns >= GENERATIONS_PER_HOUR) {
    throw new GenerationError(
      `You've generated your profile ${GENERATIONS_PER_HOUR} times in the last hour. Please wait a while, or edit your profile by hand.`,
    );
  }

  const profile = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new GenerationError("Profile not found. Refresh the page and try again.");

  const sources = await loadSources(user.id, user.name);
  if (!sources.resumeText && sources.projects.length === 0) {
    throw new GenerationError("Upload a resume or add at least one project first — the AI needs something to work from.");
  }

  const userPrompt = buildUserPrompt(sources);
  const sourceText = userPrompt; // everything the model saw; used to ground URLs
  const started = Date.now();

  try {
    const { profile: aiProfile, attempts } = await callModel(userPrompt);
    const data = normalizeAiProfile(aiProfile, sourceText, profile.name || user.name);

    await prisma.$transaction(async (tx) => {
      await tx.studentProfile.update({
        where: { id: profile.id },
        data: {
          name: data.name,
          headline: data.headline,
          bio: data.bio,
          school: data.school,
          grade: data.grade,
          academicLevel: data.academicLevel,
          skills: data.skills,
          researchInterests: data.researchInterests,
          subjects: data.subjects,
          research: data.research,
          achievements: data.achievements,
          links: data.links,
          aiGeneratedAt: new Date(),
          // New AI content must be reviewed before it goes public again.
          status: "DRAFT",
          publishedAt: null,
          ...derivedColumns({ ...data, showSchool: profile.showSchool }),
        },
      });
      await tx.profileProject.deleteMany({ where: { profileId: profile.id } });
      if (data.projects.length) {
        await tx.profileProject.createMany({
          data: data.projects.map((p, i) => ({ ...p, profileId: profile.id, position: i })),
        });
      }
      await tx.generationRun.create({
        data: {
          userId: user.id,
          status: "SUCCESS",
          model: activeModel(),
          attempts,
          inputChars: userPrompt.length,
          durationMs: Date.now() - started,
        },
      });
    });
    return { wasPublished: profile.status === "PUBLISHED" };
  } catch (err) {
    const message = err instanceof GenerationError ? err.message : "Something went wrong while generating your profile.";
    if (!(err instanceof GenerationError)) console.error("[ai] generation failed", err);
    await prisma.generationRun.create({
      data: {
        userId: user.id,
        status: "FAILED",
        model: activeModel(),
        attempts: MAX_ATTEMPTS,
        inputChars: userPrompt.length,
        durationMs: Date.now() - started,
        errorMessage: message.slice(0, 500),
      },
    });
    throw new GenerationError(message);
  }
}
