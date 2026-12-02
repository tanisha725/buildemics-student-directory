import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/server/session";
import { readAndValidate, storePrivateFile, UploadError } from "@/server/storage";
import { extractPdfText, PdfError } from "@/server/pdf";
import { LOW_TEXT_CHARS } from "@/lib/text-cleaning";

export const runtime = "nodejs";
export const maxDuration = 30;

// Resume upload: validate → extract text → store privately. Nothing becomes public.
// (A route handler rather than a server action so the browser can show upload progress.)
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in again." }, { status: 401 });

  try {
    const form = await request.formData();
    const file = await readAndValidate(form.get("file"), ["pdf"]);

    const duplicate = await prisma.storedFile.findFirst({
      where: { userId: user.id, sha256: file.sha256, resume: { isNot: null } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        message: "You've already uploaded this exact resume — we kept the existing copy.",
      });
    }

    const { text, pageCount } = await extractPdfText(file.bytes);
    const count = await prisma.resume.count({ where: { userId: user.id } });
    if (count >= 5) {
      return NextResponse.json(
        { ok: false, error: "You can keep up to 5 resumes. Delete an old one first." },
        { status: 400 },
      );
    }

    const stored = await storePrivateFile(user.id, file);
    await prisma.resume.create({
      data: { userId: user.id, fileId: stored.id, extractedText: text, pageCount, charCount: text.length },
    });

    return NextResponse.json({
      ok: true,
      message:
        text.length < LOW_TEXT_CHARS
          ? "Uploaded, but we found very little text. Adding your projects below will help the AI."
          : `Resume uploaded — ${pageCount} page${pageCount === 1 ? "" : "s"} read successfully.`,
      lowText: text.length < LOW_TEXT_CHARS,
    });
  } catch (err) {
    if (err instanceof UploadError || err instanceof PdfError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    console.error("[resume] upload failed", err);
    return NextResponse.json({ ok: false, error: "Upload failed. Please try again." }, { status: 500 });
  }
}
