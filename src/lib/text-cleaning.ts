// Pure helpers for turning raw PDF text into clean LLM input. Unit-tested.

export const MAX_SOURCE_CHARS = 30_000;
/** Below this, the PDF is treated as unreadable (likely a scanned image). */
export const MIN_READABLE_CHARS = 40;
/** Below this, we warn that the resume has very little text. */
export const LOW_TEXT_CHARS = 300;

function normalizeLine(line: string): string {
  return line.replace(/[ \t ]+/g, " ").trim();
}

const PAGE_NUMBER = /^(page\s*)?\d{1,3}(\s*(of|\/)\s*\d{1,3})?$/i;

/**
 * Cleans text extracted page by page:
 * - normalises unicode (ligatures like "ﬁ" become "fi") and strips control characters
 * - re-joins words hyphenated across line breaks
 * - removes page numbers and headers/footers repeated on most pages
 * - collapses whitespace and caps the length
 */
export function cleanExtractedText(pages: string[]): string {
  const pageLines = pages.map((page) =>
    page
      .normalize("NFKC")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
      .replace(/\r\n?/g, "\n")
      .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
      .split("\n")
      .map(normalizeLine),
  );

  // Lines that appear on more than half of the pages are headers/footers.
  const repeated = new Set<string>();
  if (pages.length >= 3) {
    const counts = new Map<string, number>();
    for (const lines of pageLines) {
      for (const line of new Set(lines)) {
        if (line.length > 0 && line.length < 80) counts.set(line, (counts.get(line) ?? 0) + 1);
      }
    }
    for (const [line, n] of counts) if (n > pages.length / 2) repeated.add(line);
  }

  const text = pageLines
    .map((lines) => lines.filter((l) => !PAGE_NUMBER.test(l) && !repeated.has(l)).join("\n"))
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text.length > MAX_SOURCE_CHARS ? text.slice(0, MAX_SOURCE_CHARS) : text;
}

/** Checks the first bytes of a file: real PDFs start with "%PDF-". */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  const head = String.fromCharCode(...bytes.slice(0, 1024));
  return head.includes("%PDF-");
}

export function sniffImageType(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}
