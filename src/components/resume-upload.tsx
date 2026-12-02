"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Trash2, UploadCloud } from "lucide-react";
import { deleteResumeAction } from "@/app/dashboard/actions";
import { Notice } from "@/components/form-fields";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/cn";

const MAX_BYTES = 4 * 1024 * 1024;

type ResumeItem = { id: string; name: string; sizeBytes: number; pageCount: number; charCount: number; createdAt: string };

export function ResumeUpload({ resumes }: { resumes: ResumeItem[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error" | "warning"; text: string } | null>(null);
  const [deleting, startDelete] = useTransition();

  function upload(file: File) {
    setNotice(null);
    // Quick client-side checks for fast feedback; the server re-validates everything.
    if (file.size > MAX_BYTES) return setNotice({ tone: "error", text: "That file is larger than 4 MB." });
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf")
      return setNotice({ tone: "error", text: "Please choose a PDF file." });

    const body = new FormData();
    body.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/resume");
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      let res: { ok?: boolean; error?: string; message?: string; lowText?: boolean } = {};
      try {
        res = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON error page */
      }
      if (xhr.status === 413) return setNotice({ tone: "error", text: "That file is too large to upload." });
      if (!res.ok) return setNotice({ tone: "error", text: res.error ?? "Upload failed. Please try again." });
      setNotice({ tone: res.lowText ? "warning" : "success", text: res.message ?? "Uploaded." });
      router.refresh();
    };
    xhr.onerror = () => {
      setProgress(null);
      setNotice({ tone: "error", text: "Network error — check your connection and try again." });
    };
    setProgress(0);
    xhr.send(body);
  }

  return (
    <div>
      <h3 className="text-sm font-semibold">Resume (PDF)</h3>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) upload(f);
        }}
        className={cn(
          "mt-3 flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition",
          dragging ? "border-spark bg-lavender" : "border-line bg-chalk/40",
        )}
      >
        <UploadCloud className="size-8 text-spark" aria-hidden />
        <p className="mt-2 text-sm font-medium">Drag your resume here, or</p>
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => inputRef.current?.click()}
          className="mt-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-spark shadow-sm ring-1 ring-line hover:ring-spark/40 disabled:opacity-50"
        >
          Choose a PDF
        </button>
        <p className="mt-2 text-xs text-muted">PDF only, up to 4 MB. Text-based PDFs work best.</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
        {progress !== null && (
          <div className="mt-4 w-full max-w-xs" role="status">
            <div className="h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-spark transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted">{progress < 100 ? `Uploading… ${progress}%` : "Reading your PDF…"}</p>
          </div>
        )}
      </div>
      {notice && (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
      {resumes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {resumes.map((r, i) => (
            <li key={r.id} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-2.5">
              <FileText className="size-5 shrink-0 text-spark" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {r.name} {i === 0 && <span className="ml-1 text-xs font-semibold text-spark">Used for AI</span>}
                </p>
                <p className="text-xs text-muted">
                  {formatBytes(r.sizeBytes)} · {r.pageCount} page{r.pageCount === 1 ? "" : "s"} · {r.charCount.toLocaleString()} characters read
                </p>
              </div>
              <button
                type="button"
                disabled={deleting}
                aria-label={`Delete ${r.name}`}
                onClick={() =>
                  window.confirm("Delete this resume? Your generated profile is not affected.") &&
                  startDelete(async () => {
                    const res = await deleteResumeAction(r.id);
                    if (!res.ok) setNotice({ tone: "error", text: res.error });
                    router.refresh();
                  })
                }
                className="grid size-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
