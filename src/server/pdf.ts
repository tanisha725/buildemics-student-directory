import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { cleanExtractedText, MIN_READABLE_CHARS } from "@/lib/text-cleaning";

export class PdfError extends Error {}

export async function extractPdfText(bytes: Uint8Array): Promise<{ text: string; pageCount: number }> {
  let pdf;
  try {
    // Copy: pdf.js may detach the buffer it is given.
    pdf = await getDocumentProxy(new Uint8Array(bytes));
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    if (/password/i.test(msg)) throw new PdfError("This PDF is password-protected. Upload a version without a password.");
    throw new PdfError("This file couldn't be opened as a PDF. It may be damaged — try exporting it again.");
  }
  if (pdf.numPages > 15) {
    throw new PdfError("This PDF has more than 15 pages. Upload a resume of 15 pages or fewer.");
  }
  const { text, totalPages } = await extractText(pdf, { mergePages: false });
  const cleaned = cleanExtractedText(text);
  if (cleaned.length < MIN_READABLE_CHARS) {
    throw new PdfError(
      "We couldn't read any text in this PDF — it may be a scanned image. Export your resume as a text-based PDF, or add your projects manually below.",
    );
  }
  return { text: cleaned, pageCount: totalPages };
}
