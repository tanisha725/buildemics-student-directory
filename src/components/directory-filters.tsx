"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { ACADEMIC_LEVEL_LABELS, type AcademicLevelValue } from "@/lib/taxonomy";
import type { DirectoryFilters as Filters } from "@/server/directory-query";

const selectClass =
  "h-11 w-full appearance-none rounded-xl border border-line bg-white px-3.5 pr-8 text-sm text-ink focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235d6366%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_0.75rem_center] bg-no-repeat";

// A plain GET form: filters live in the URL (shareable, crawlable) and it works without JavaScript.
export function DirectoryFilters({
  filters,
  facets,
}: {
  filters: Filters;
  facets: { skills: string[]; subjects: string[]; levels: AcademicLevelValue[] };
}) {
  const submit = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => e.currentTarget.form?.requestSubmit();
  const active = Boolean(filters.q || filters.skill || filters.subject || filters.level || filters.project || filters.featured);

  return (
    <form action="/students" method="get" role="search" className="rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search students</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Search by name, skill, project or research interest…"
            className="h-12 w-full rounded-2xl border border-line bg-chalk/60 pl-12 pr-4 text-[15px] placeholder:text-muted focus:border-spark focus:bg-white focus:outline-none focus:ring-2 focus:ring-spark/20"
          />
        </label>
        <button type="submit" className="h-12 rounded-2xl bg-spark px-6 text-sm font-semibold text-white hover:bg-deep">
          Search
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <label>
          <span className="sr-only">Research area</span>
          <select name="subject" defaultValue={filters.subject ?? ""} onChange={submit} className={selectClass}>
            <option value="">All research areas</option>
            {facets.subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Skill</span>
          <select name="skill" defaultValue={filters.skill ?? ""} onChange={submit} className={selectClass}>
            <option value="">All skills</option>
            {facets.skills.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Grade or level</span>
          <select name="level" defaultValue={filters.level ?? ""} onChange={submit} className={selectClass}>
            <option value="">All grades</option>
            {facets.levels.map((l) => (
              <option key={l} value={l}>
                {ACADEMIC_LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Project keyword</span>
          <input
            name="project"
            defaultValue={filters.project}
            placeholder="Project keyword"
            className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm placeholder:text-muted focus:border-spark focus:outline-none focus:ring-2 focus:ring-spark/20"
          />
        </label>
        <label className="col-span-2 flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3.5 text-sm lg:col-span-1">
          <input
            type="checkbox"
            name="featured"
            value="1"
            defaultChecked={filters.featured}
            onChange={submit}
            className="size-4 accent-spark"
          />
          Buildemics Researchers only
        </label>
      </div>

      {active && (
        <div className="mt-3 flex justify-end">
          <Link href="/students" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-spark">
            <X className="size-4" aria-hidden /> Clear all filters
          </Link>
        </div>
      )}
    </form>
  );
}
