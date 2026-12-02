"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { saveProfileAction } from "@/app/dashboard/actions";
import { Button } from "@/components/button";
import { Field, inputClass, Notice } from "@/components/form-fields";
import { ACADEMIC_LEVEL_LABELS, ACADEMIC_LEVELS, SUBJECTS } from "@/lib/taxonomy";
import type { ProfileEditInput } from "@/lib/profile-schema";
import { cn } from "@/lib/cn";

type FormState = {
  name: string;
  slug: string;
  headline: string;
  bio: string;
  school: string;
  grade: string;
  academicLevel: string;
  skills: string[];
  researchInterests: string[];
  subjects: string[];
  research: { title: string; organization: string; role: string; period: string; description: string }[];
  achievements: { title: string; description: string; year: string }[];
  projects: { title: string; description: string; technologies: string[]; url: string }[];
  links: { github: string; linkedin: string; portfolio: string };
  showSchool: boolean;
  showEmail: boolean;
};

export type EditorInitial = FormState;

const emptyResearch = { title: "", organization: "", role: "", period: "", description: "" };
const emptyAchievement = { title: "", description: "", year: "" };
const emptyProject = { title: "", description: "", technologies: [] as string[], url: "" };

export function ProfileEditor({ initial, siteOrigin, email }: { initial: FormState; siteOrigin: string; email: string }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initial);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "success" | "error" | "warning"; text: string } | null>(null);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }

  function updateItem<K extends "research" | "achievements" | "projects">(key: K, index: number, patch: Partial<FormState[K][number]>) {
    setForm((f) => ({ ...f, [key]: f[key].map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
    setDirty(true);
  }

  function save() {
    setNotice(null);
    const payload: ProfileEditInput = {
      ...form,
      academicLevel: (form.academicLevel || null) as ProfileEditInput["academicLevel"],
      subjects: form.subjects as ProfileEditInput["subjects"],
      links: { ...form.links, other: [] },
    };
    start(async () => {
      const r = await saveProfileAction(payload);
      if (r.ok) {
        setErrors({});
        setDirty(false);
        setNotice({ tone: r.data?.unpublished ? "warning" : "success", text: r.message ?? "Saved." });
        router.refresh();
      } else {
        setErrors(r.fieldErrors ?? {});
        setNotice({ tone: "error", text: r.error });
      }
    });
  }

  const e = (key: string) => errors[key];

  return (
    <form
      className="space-y-6 pb-28"
      onSubmit={(ev) => {
        ev.preventDefault();
        save();
      }}
    >
      <Panel title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={e("name")}>
            <input className={inputClass} value={form.name} onChange={(ev) => update("name", ev.target.value)} maxLength={100} />
          </Field>
          <Field label="Profile URL" error={e("slug")} hint="Changing it keeps your old link working.">
            <div className="flex items-center rounded-xl border border-line bg-white focus-within:border-spark focus-within:ring-2 focus-within:ring-spark/20">
              <span className="truncate pl-3.5 text-sm text-muted">{siteOrigin.replace(/^https?:\/\//, "")}/students/</span>
              <input
                className="min-w-0 flex-1 rounded-r-xl bg-transparent py-2.5 pr-3.5 text-[15px] focus:outline-none"
                value={form.slug}
                onChange={(ev) => update("slug", ev.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                maxLength={60}
              />
            </div>
          </Field>
        </div>
        <Field label="Headline" error={e("headline")} hint={`${form.headline.length}/140 — e.g. “Student Researcher | Machine Learning & Climate Data”`}>
          <input className={inputClass} value={form.headline} onChange={(ev) => update("headline", ev.target.value)} maxLength={140} />
        </Field>
        <Field label="Introduction" error={e("bio")} hint={`${form.bio.length}/1500`}>
          <textarea className={inputClass} rows={5} value={form.bio} onChange={(ev) => update("bio", ev.target.value)} maxLength={1500} />
        </Field>
      </Panel>

      <Panel title="School">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="School / institution" error={e("school")} className="sm:col-span-3">
            <input className={inputClass} value={form.school} onChange={(ev) => update("school", ev.target.value)} maxLength={160} />
          </Field>
          <Field label="Grade (as you'd like it shown)" error={e("grade")}>
            <input className={inputClass} value={form.grade} placeholder="Grade 11" onChange={(ev) => update("grade", ev.target.value)} maxLength={60} />
          </Field>
          <Field label="Level (for filtering)">
            <select className={inputClass} value={form.academicLevel} onChange={(ev) => update("academicLevel", ev.target.value)}>
              <option value="">Not specified</option>
              {ACADEMIC_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {ACADEMIC_LEVEL_LABELS[l]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Toggle
          checked={form.showSchool}
          onChange={(v) => update("showSchool", v)}
          label="Show my school name publicly"
          hint="Turn off to keep your school private. Your grade is still shown."
        />
      </Panel>

      <Panel title="Research focus">
        <div>
          <p className="text-sm font-medium">Research areas <span className="font-normal text-muted">(up to 4 — used for directory filters)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUBJECTS.map((s) => {
              const on = form.subjects.includes(s);
              return (
                <button
                  type="button"
                  key={s}
                  aria-pressed={on}
                  disabled={!on && form.subjects.length >= 4}
                  onClick={() => update("subjects", on ? form.subjects.filter((x) => x !== s) : [...form.subjects, s])}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition disabled:opacity-40",
                    on ? "border-spark bg-spark text-white" : "border-line bg-white text-ink/80 hover:border-spark/40",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
        <TagInput label="Research interests" values={form.researchInterests} onChange={(v) => update("researchInterests", v)} max={15} error={e("researchInterests")} placeholder="e.g. Computational biology" />
        <TagInput label="Skills" values={form.skills} onChange={(v) => update("skills", v)} max={30} error={e("skills")} placeholder="e.g. Python" />
      </Panel>

      <Panel
        title="Research experience"
        action={
          <AddButton disabled={form.research.length >= 10} onClick={() => update("research", [...form.research, { ...emptyResearch }])} />
        }
      >
        {form.research.length === 0 && <EmptyHint>No research experience yet. Add a research project, lab placement or mentored study.</EmptyHint>}
        {form.research.map((r, i) => (
          <ItemCard key={i} onRemove={() => update("research", form.research.filter((_, j) => j !== i))}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title" error={e(`research.${i}.title`)} className="sm:col-span-2">
                <input className={inputClass} value={r.title} onChange={(ev) => updateItem("research", i, { title: ev.target.value })} />
              </Field>
              <Field label="Organisation / programme">
                <input className={inputClass} value={r.organization} onChange={(ev) => updateItem("research", i, { organization: ev.target.value })} />
              </Field>
              <Field label="Role">
                <input className={inputClass} value={r.role} onChange={(ev) => updateItem("research", i, { role: ev.target.value })} />
              </Field>
              <Field label="Period">
                <input className={inputClass} value={r.period} placeholder="Jun – Aug 2026" onChange={(ev) => updateItem("research", i, { period: ev.target.value })} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea className={inputClass} rows={3} value={r.description} onChange={(ev) => updateItem("research", i, { description: ev.target.value })} />
              </Field>
            </div>
          </ItemCard>
        ))}
      </Panel>

      <Panel
        title="Projects"
        action={<AddButton disabled={form.projects.length >= 12} onClick={() => update("projects", [...form.projects, { ...emptyProject }])} />}
      >
        {form.projects.length === 0 && <EmptyHint>No projects yet. Add something you built, analysed or investigated.</EmptyHint>}
        {form.projects.map((p, i) => (
          <ItemCard key={i} onRemove={() => update("projects", form.projects.filter((_, j) => j !== i))}>
            <div className="grid gap-3">
              <Field label="Title" error={e(`projects.${i}.title`)}>
                <input className={inputClass} value={p.title} onChange={(ev) => updateItem("projects", i, { title: ev.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className={inputClass} rows={3} value={p.description} onChange={(ev) => updateItem("projects", i, { description: ev.target.value })} />
              </Field>
              <TagInput label="Technologies" values={p.technologies} onChange={(v) => updateItem("projects", i, { technologies: v })} max={15} placeholder="e.g. TensorFlow" />
              <Field label="Link" error={e(`projects.${i}.url`)}>
                <input className={inputClass} value={p.url} placeholder="https://github.com/…" onChange={(ev) => updateItem("projects", i, { url: ev.target.value })} />
              </Field>
            </div>
          </ItemCard>
        ))}
      </Panel>

      <Panel
        title="Achievements"
        action={
          <AddButton
            disabled={form.achievements.length >= 15}
            onClick={() => update("achievements", [...form.achievements, { ...emptyAchievement }])}
          />
        }
      >
        {form.achievements.length === 0 && <EmptyHint>Awards, competitions, publications or certifications.</EmptyHint>}
        {form.achievements.map((a, i) => (
          <ItemCard key={i} onRemove={() => update("achievements", form.achievements.filter((_, j) => j !== i))}>
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <Field label="Title" error={e(`achievements.${i}.title`)}>
                <input className={inputClass} value={a.title} onChange={(ev) => updateItem("achievements", i, { title: ev.target.value })} />
              </Field>
              <Field label="Year">
                <input className={inputClass} value={a.year} onChange={(ev) => updateItem("achievements", i, { year: ev.target.value })} />
              </Field>
              <Field label="Details" className="sm:col-span-2">
                <input className={inputClass} value={a.description} onChange={(ev) => updateItem("achievements", i, { description: ev.target.value })} />
              </Field>
            </div>
          </ItemCard>
        ))}
      </Panel>

      <Panel title="Links & contact">
        <div className="grid gap-4 sm:grid-cols-3">
          {(["github", "linkedin", "portfolio"] as const).map((k) => (
            <Field key={k} label={k === "github" ? "GitHub" : k === "linkedin" ? "LinkedIn" : "Website / portfolio"} error={e(`links.${k}`)}>
              <input
                className={inputClass}
                value={form.links[k]}
                placeholder="https://"
                onChange={(ev) => update("links", { ...form.links, [k]: ev.target.value })}
              />
            </Field>
          ))}
        </div>
        <Toggle
          checked={form.showEmail}
          onChange={(v) => update("showEmail", v)}
          label={`Show my email (${email}) on my public profile`}
          hint="Off by default. Visitors could use it to contact you."
        />
      </Panel>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1 text-sm">
            {notice ? (
              <span className={cn(notice.tone === "error" ? "text-danger" : notice.tone === "warning" ? "text-warning" : "text-success")} role="status">
                {notice.text}
              </span>
            ) : (
              <span className="text-muted">{dirty ? "You have unsaved changes." : "All changes saved."}</span>
            )}
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => router.push("/dashboard")}>
            Back to dashboard
          </Button>
          <Button type="submit" disabled={pending || !dirty}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save changes
          </Button>
        </div>
      </div>
      {notice?.tone === "error" && Object.keys(errors).length > 0 && (
        <Notice tone="error">Please fix the highlighted fields above, then save again.</Notice>
      )}
    </form>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-line bg-white p-6 shadow-card sm:p-7">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function AddButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" size="sm" variant="secondary" onClick={onClick} disabled={disabled}>
      <Plus className="size-4" aria-hidden /> Add
    </Button>
  );
}

function ItemCard({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="relative rounded-2xl border border-line bg-chalk/40 p-4 pt-10 sm:pt-4 sm:pr-12">
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove"
        className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
      {children}
    </div>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">{children}</p>;
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(ev) => onChange(ev.target.checked)} className="mt-0.5 size-5 accent-spark" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

function TagInput({
  label,
  values,
  onChange,
  max,
  error,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  max: number;
  error?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  function commit() {
    const items = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const next = [...values];
    for (const item of items) {
      if (next.length >= max) break;
      if (!next.some((v) => v.toLowerCase() === item.toLowerCase())) next.push(item.slice(0, 80));
    }
    onChange(next);
    setDraft("");
  }
  return (
    <div>
      <span className="text-sm font-medium">
        {label} <span className="font-normal text-muted">({values.length}/{max})</span>
      </span>
      <div className="mt-1.5 flex flex-wrap gap-1.5 rounded-xl border border-line bg-white p-2 focus-within:border-spark focus-within:ring-2 focus-within:ring-spark/20">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-lavender py-1 pl-3 pr-1.5 text-sm text-deep">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="rounded-full p-0.5 hover:bg-white">
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          value={draft}
          aria-label={`Add ${label.toLowerCase()}`}
          placeholder={values.length < max ? placeholder : "Limit reached"}
          disabled={values.length >= max}
          onChange={(ev) => setDraft(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" || ev.key === ",") {
              ev.preventDefault();
              commit();
            } else if (ev.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={commit}
          className="min-w-32 flex-1 bg-transparent px-1.5 py-1 text-sm focus:outline-none"
        />
      </div>
      {error ? <p className="mt-1.5 text-sm text-danger">{error}</p> : <p className="mt-1 text-xs text-muted">Press Enter or comma to add.</p>}
    </div>
  );
}
