import "server-only";
import Groq, { APIConnectionError, APIError as GroqAPIError } from "groq-sdk";
import { ApiError as GeminiApiError, GoogleGenAI } from "@google/genai";

// The LLM provider layer. The rest of the pipeline only sees `callLLM()`,
// so switching provider is a configuration change (AI_PROVIDER / API keys).
//
//   Groq   (default) — GROQ_API_KEY, model GROQ_MODEL (default openai/gpt-oss-120b)
//   Gemini (option)  — GEMINI_API_KEY, model GEMINI_MODEL (default gemini-2.5-flash)

export type ChatMessage = { role: "user" | "assistant"; content: string };

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

type Provider = "groq" | "gemini";

export function activeProvider(): Provider | null {
  const forced = process.env.AI_PROVIDER?.toLowerCase();
  if (forced === "groq" || forced === "gemini") return forced;
  if (process.env.GROQ_API_KEY) return "groq";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export function activeModel(): string {
  return activeProvider() === "gemini"
    ? process.env.GEMINI_MODEL || "gemini-2.5-flash"
    : process.env.GROQ_MODEL || "openai/gpt-oss-120b";
}

const TIMEOUT_MS = 45_000;

/** Sends the conversation and returns the model's raw text (expected to be JSON). */
export async function callLLM(params: {
  system: string;
  messages: ChatMessage[];
  jsonSchema: Record<string, unknown>;
}): Promise<string> {
  const provider = activeProvider();
  if (!provider) throw new ProviderError("AI generation isn't configured on this server (missing API key).", false);
  return provider === "groq" ? callGroq(params) : callGemini(params);
}

async function callGroq({ system, messages, jsonSchema }: Parameters<typeof callLLM>[0]): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new ProviderError("AI generation isn't configured (missing GROQ_API_KEY).", false);
  const groq = new Groq({ apiKey, timeout: TIMEOUT_MS, maxRetries: 0 });
  try {
    const res = await groq.chat.completions.create({
      model: activeModel(),
      messages: [{ role: "system", content: system }, ...messages],
      // Strict structured output: decoding is constrained to the schema.
      response_format: {
        type: "json_schema",
        json_schema: { name: "student_profile", strict: true, schema: jsonSchema },
      },
      temperature: 0.2,
      max_completion_tokens: 8192,
    });
    return res.choices[0]?.message?.content ?? "";
  } catch (err) {
    if (err instanceof GroqAPIError && typeof err.status === "number") throw fromStatus(err.status);
    if (err instanceof APIConnectionError) throw new ProviderError("Couldn't reach the AI service. Please try again.", true);
    throw err;
  }
}

async function callGemini({ system, messages, jsonSchema }: Parameters<typeof callLLM>[0]): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ProviderError("AI generation isn't configured (missing GEMINI_API_KEY).", false);
  const ai = new GoogleGenAI({ apiKey });
  try {
    const res = await ai.models.generateContent({
      model: activeModel(),
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
        temperature: 0.2,
        maxOutputTokens: 8192,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });
    return res.text ?? "";
  } catch (err) {
    if (err instanceof GeminiApiError) throw fromStatus(err.status);
    if (err instanceof Error && /fetch failed|ETIMEDOUT|ECONNRESET|aborted|timeout/i.test(err.message)) {
      throw new ProviderError("Couldn't reach the AI service. Please try again.", true);
    }
    throw err;
  }
}

function fromStatus(status: number): ProviderError {
  if (status === 429) return new ProviderError("The AI service is busy right now (rate limit). Please try again in a minute.", true);
  if (status >= 500) return new ProviderError("The AI service is temporarily unavailable. Please try again shortly.", true);
  if (status === 401 || status === 403) return new ProviderError("The AI service rejected the site's API key.", false);
  if (status === 400 || status === 422) {
    // With strict structured output, a 400 usually means the model couldn't fit the schema — worth one retry.
    return new ProviderError("The AI couldn't produce a valid profile from this input.", true);
  }
  return new ProviderError("The AI service returned an unexpected error.", false);
}
