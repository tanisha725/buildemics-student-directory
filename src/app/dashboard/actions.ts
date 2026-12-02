"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { profileEditSchema, safeUrl } from "@/lib/profile-schema";
import type { ActionResult } from "@/lib/action-result";
import { AuthError, assertUser } from "@/server/session";
import {
  ProfileError,
  publishOwnProfile,
  saveOwnProfile,
  setOwnConsent,
  unpublishOwnProfile,
} from "@/server/profile-service";
import { GenerationError, generateProfileForUser } from "@/server/ai-generate";
import { deletePrivateFile, readAndValidate, storePrivateFile, UploadError } from "@/server/storage";
import { extractPdfText, PdfError } from "@/server/pdf";

// Every action re-checks the session on the server. Ownership is always taken
// from the session — never from ids supplied by the browser.

function fail(err: unknown): ActionResult<never> {
  if (err instanceof AuthError || err instanceof ProfileError || err instanceof GenerationError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof UploadError || err instanceof PdfError) return { ok: false, error: err.message };
  console.error(err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

function refresh(slug?: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/students");
  if (slug) revalidatePath(`/students/${slug}`);
}

export async function saveProfileAction(input: unknown): Promise<ActionResult<{ unpublished: boolean }>> {
  try {
    const user = await assertUser();
    const parsed = profileEditSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return { ok: false, error: "Some fields need attention.", fieldErrors };
    }
    const unpublished = await saveOwnProfile(user.id, parsed.data);
    refresh(parsed.data.slug);
    return {
      ok: true,
      data: { unpublished },
      message: unpublished
        ? "Saved. Your profile was unpublished because required fields are now missing."
        : "Profile saved.",
    };
  } catch (err) {
    return fail(err);
  }
}

export async function setConsentAction(granted: boolean): Promise<ActionResult> {
  try {
    const user = await assertUser();
    await setOwnConsent(user.id, z.boolean().parse(granted));
    refresh();
    return {
      ok: true,
      message: granted
        ? "Consent recorded. You can now publish your profile."
        : "Consent withdrawn. Your profile has been removed from the public directory.",
    };
  } catch (err) {
    return fail(err);
  }
}

export async function publishAction(): Promise<ActionResult<{ slug: string }>> {
  try {
    const user = await assertUser();
    const slug = await publishOwnProfile(user.id);
    refresh(slug);
    return { ok: true, data: { slug }, message: "Your profile is live in the directory." };
  } catch (err) {
    return fail(err);
  }
}

export async function unpublishAction(): Promise<ActionResult> {
  try {
    const user = await assertUser();
    await unpublishOwnProfile(user.id);
    refresh();
    return { ok: true, message: "Your profile is no longer public." };
  } catch (err) {
    return fail(err);
  }
}

export async function generateProfileAction(): Promise<ActionResult> {
  try {
    const user = await assertUser();
    const { wasPublished } = await generateProfileForUser(user);
    refresh();
    return {
      ok: true,
      message: wasPublished
        ? "New draft generated. Your profile was unpublished so you can review it before publishing again."
        : "Your profile draft is ready. Review and edit it below.",
    };
  } catch (err) {
    return fail(err);
  }
}

const projectFormSchema = z.object({
  title: z.string().trim().min(2, "Give your project a title").max(160),
  description: z.string().trim().min(10, "Describe the project in at least a sentence").max(4000),
  links: z
    .string()
    .max(2000)
    .transform((s) => s.split(/[\s,]+/).map((l) => l.trim()).filter(Boolean))
    .pipe(z.array(safeUrl).max(5, "Add at most 5 links")),
});

export async function addSourceProjectAction(formData: FormData): Promise<ActionResult> {
  try {
    const user = await assertUser();
    const count = await prisma.sourceProject.count({ where: { userId: user.id } });
    if (count >= 12) return { ok: false, error: "You can add up to 12 projects." };

    const parsed = projectFormSchema.safeParse({
      title: formData.get("title") ?? "",
      description: formData.get("description") ?? "",
      links: formData.get("links") ?? "",
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
    }

    let fileId: string | null = null;
    let fileText: string | null = null;
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      const f = await readAndValidate(file, ["pdf", "image"]);
      if (f.contentType === "application/pdf") {
        fileText = await extractPdfText(f.bytes).then((r) => r.text).catch(() => null);
      }
      fileId = (await storePrivateFile(user.id, f)).id;
    }

    await prisma.sourceProject.create({
      data: { userId: user.id, ...parsed.data, fileId, fileText },
    });
    refresh();
    return { ok: true, message: "Project added." };
  } catch (err) {
    return fail(err);
  }
}

export async function deleteSourceProjectAction(projectId: string): Promise<ActionResult> {
  try {
    const user = await assertUser();
    // Scoped to the session user: deleting someone else's project id is a no-op.
    const project = await prisma.sourceProject.findFirst({
      where: { id: z.string().parse(projectId), userId: user.id },
      select: { id: true, fileId: true },
    });
    if (!project) return { ok: false, error: "Project not found." };
    await prisma.sourceProject.delete({ where: { id: project.id } });
    if (project.fileId) await deletePrivateFile(project.fileId, user.id);
    refresh();
    return { ok: true, message: "Project removed." };
  } catch (err) {
    return fail(err);
  }
}

export async function deleteResumeAction(resumeId: string): Promise<ActionResult> {
  try {
    const user = await assertUser();
    const resume = await prisma.resume.findFirst({
      where: { id: z.string().parse(resumeId), userId: user.id },
      select: { fileId: true },
    });
    if (!resume) return { ok: false, error: "Resume not found." };
    await deletePrivateFile(resume.fileId, user.id); // cascades to the Resume row
    refresh();
    return { ok: true, message: "Resume deleted." };
  } catch (err) {
    return fail(err);
  }
}
