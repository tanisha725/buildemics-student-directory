"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2, Loader2, Paperclip, Plus, Trash2 } from "lucide-react";
import { addSourceProjectAction, deleteSourceProjectAction } from "@/app/dashboard/actions";
import { Button } from "@/components/button";
import { Field, inputClass, Notice } from "@/components/form-fields";

type SourceProject = { id: string; title: string; description: string; links: string[]; fileName: string | null };

export function SourceProjects({ projects }: { projects: SourceProject[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  function submit(formData: FormData) {
    setNotice(null);
    start(async () => {
      const r = await addSourceProjectAction(formData);
      if (r.ok) {
        formRef.current?.reset();
        setErrors({});
        setOpen(false);
        setNotice({ ok: true, text: r.message ?? "Project added." });
        router.refresh();
      } else {
        setErrors(r.fieldErrors ?? {});
        setNotice({ ok: false, text: r.error });
      }
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Projects {projects.length > 0 && <span className="text-muted">({projects.length})</span>}</h3>
        {!open && (
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            <Plus className="size-4" aria-hidden /> Add project
          </Button>
        )}
      </div>

      {projects.length === 0 && !open && (
        <p className="mt-2 text-sm text-muted">
          Add projects you&apos;ve worked on — especially ones missing from your resume. Links to GitHub, demos or papers help.
        </p>
      )}
      {projects.length > 0 && (
        <ul className="mt-3 space-y-2">
          {projects.map((p) => (
            <li key={p.id} className="rounded-xl border border-line px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{p.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{p.description}</p>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    {p.links.map((l) => (
                      <span key={l} className="inline-flex max-w-full items-center gap-1 truncate">
                        <Link2 className="size-3.5" aria-hidden /> {l}
                      </span>
                    ))}
                    {p.fileName && (
                      <span className="inline-flex items-center gap-1">
                        <Paperclip className="size-3.5" aria-hidden /> {p.fileName}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${p.title}`}
                  disabled={pending}
                  onClick={() =>
                    window.confirm("Remove this project from your source material?") &&
                    start(async () => {
                      const r = await deleteSourceProjectAction(p.id);
                      if (!r.ok) setNotice({ ok: false, text: r.error });
                      router.refresh();
                    })
                  }
                  className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <form ref={formRef} action={submit} className="mt-4 space-y-4 rounded-2xl border border-line bg-chalk/40 p-4 sm:p-5">
          <Field label="Project title" error={errors.title}>
            <input name="title" required maxLength={160} className={inputClass} placeholder="e.g. Predicting crop yields with satellite data" />
          </Field>
          <Field label="What did you do?" error={errors.description} hint="A few sentences: the problem, what you built or found, and the tools you used.">
            <textarea name="description" required rows={4} maxLength={4000} className={inputClass} />
          </Field>
          <Field label="Links (optional)" error={errors.links} hint="GitHub, live demo, paper or poster — separate with spaces or new lines. Up to 5.">
            <textarea name="links" rows={2} className={inputClass} placeholder="https://github.com/you/project" />
          </Field>
          <Field label="Attachment (optional)" hint="PDF, PNG or JPEG up to 4 MB — e.g. a report or poster. Kept private.">
            <input
              name="file"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-lavender file:px-4 file:py-2 file:text-sm file:font-semibold file:text-spark"
            />
          </Field>
          {notice && !notice.ok && <Notice tone="error">{notice.text}</Notice>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save project
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {notice?.ok && (
        <div className="mt-3">
          <Notice tone="success">{notice.text}</Notice>
        </div>
      )}
    </div>
  );
}
