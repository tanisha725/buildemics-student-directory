import "server-only";
import { createHash } from "node:crypto";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { hasPdfSignature, sniffImageType } from "@/lib/text-cleaning";

/** Vercel functions accept request bodies up to 4.5 MB, so files are capped at 4 MB. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export class UploadError extends Error {}

export type AllowedKind = "pdf" | "image";

/**
 * Validates an uploaded file by its *contents* (magic bytes), not by its
 * filename or the MIME type the browser claims.
 */
export async function readAndValidate(
  file: unknown,
  allowed: AllowedKind[],
): Promise<{ bytes: Uint8Array; contentType: string; name: string; sha256: string }> {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Choose a file to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("That file is larger than 4 MB. Please upload a smaller file.");
  const bytes = new Uint8Array(await file.arrayBuffer());

  let contentType: string | null = null;
  if (allowed.includes("pdf") && hasPdfSignature(bytes)) contentType = "application/pdf";
  else if (allowed.includes("image")) contentType = sniffImageType(bytes);

  if (!contentType) {
    throw new UploadError(
      allowed.includes("image")
        ? "Only PDF, PNG or JPEG files are supported."
        : "That file isn't a valid PDF. Please upload your resume as a PDF.",
    );
  }

  const name = file.name.replace(/[^\w.\- ()]/g, "_").slice(0, 120) || "upload";
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes, contentType, name, sha256 };
}

const blobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** Stores a private file in Vercel Blob (private access) or, if not configured, in Postgres. */
export async function storePrivateFile(
  userId: string,
  f: { bytes: Uint8Array; contentType: string; name: string; sha256: string },
) {
  if (blobConfigured()) {
    const blob = await put(`private/${userId}/${f.sha256.slice(0, 16)}-${f.name}`, Buffer.from(f.bytes), {
      access: "private",
      addRandomSuffix: true,
      contentType: f.contentType,
    });
    return prisma.storedFile.create({
      data: {
        userId,
        provider: "BLOB",
        blobPathname: blob.pathname,
        originalName: f.name,
        contentType: f.contentType,
        sizeBytes: f.bytes.byteLength,
        sha256: f.sha256,
      },
      select: { id: true },
    });
  }
  return prisma.storedFile.create({
    data: {
      userId,
      provider: "DATABASE",
      data: Buffer.from(f.bytes),
      originalName: f.name,
      contentType: f.contentType,
      sizeBytes: f.bytes.byteLength,
      sha256: f.sha256,
    },
    select: { id: true },
  });
}

export async function deletePrivateFile(fileId: string, userId: string) {
  const file = await prisma.storedFile.findFirst({ where: { id: fileId, userId } });
  if (!file) return;
  if (file.provider === "BLOB" && file.blobPathname) {
    await del(file.blobPathname).catch(() => undefined);
  }
  await prisma.storedFile.delete({ where: { id: file.id } });
}
