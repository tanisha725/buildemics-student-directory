import Link from "next/link";
import { ArrowUpRight, FolderGit2, GraduationCap } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { DemoBadge, ResearcherBadge, Tag } from "@/components/badges";
import type { PublicProfileCard } from "@/server/public-profiles";
import { cn } from "@/lib/cn";

export function ProfileCard({ profile }: { profile: PublicProfileCard }) {
  const shownSkills = profile.skills.slice(0, 5);
  const extra = profile.skills.length - shownSkills.length;
  const meta = [profile.school, profile.grade].filter(Boolean).join(" · ");

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-3xl border bg-white p-6 shadow-card transition",
        "hover:-translate-y-0.5 hover:shadow-lift focus-within:shadow-lift",
        profile.isFeatured ? "border-lilac/70" : "border-line",
      )}
    >
      {profile.isFeatured && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-3xl brand-gradient" />
      )}
      <div className="flex items-start gap-4">
        <Avatar name={profile.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold tracking-tight">
            <Link href={`/students/${profile.slug}`} className="after:absolute after:inset-0 after:rounded-3xl">
              {profile.name}
            </Link>
          </h3>
          {meta && (
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
              <GraduationCap className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{meta}</span>
            </p>
          )}
        </div>
        <ArrowUpRight
          className="size-5 shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-spark"
          aria-hidden
        />
      </div>

      {(profile.isFeatured || profile.isDemo) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {profile.isFeatured && <ResearcherBadge />}
          {profile.isDemo && <DemoBadge />}
        </div>
      )}

      {profile.headline && <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-ink/90">{profile.headline}</p>}

      {profile.subjects.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {profile.subjects.slice(0, 2).map((s) => (
            <Tag key={s} tone="brand">
              {s}
            </Tag>
          ))}
        </div>
      )}

      <div className="mt-auto pt-5">
        {shownSkills.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
            {shownSkills.map((s) => (
              <li key={s}>
                <Tag>{s}</Tag>
              </li>
            ))}
            {extra > 0 && <li className="self-center text-xs font-medium text-muted">+{extra} more</li>}
          </ul>
        )}
        <p className="mt-4 flex items-center gap-1.5 border-t border-line pt-4 text-xs font-medium text-muted">
          <FolderGit2 className="size-4" aria-hidden />
          {profile.projectCount} {profile.projectCount === 1 ? "project" : "projects"}
          <span className="ml-auto font-semibold text-spark">View profile</span>
        </p>
      </div>
    </article>
  );
}

export function ProfileCardSkeleton() {
  return (
    <div className="h-72 animate-pulse rounded-3xl border border-line bg-white p-6">
      <div className="flex gap-4">
        <div className="size-12 rounded-2xl bg-chalk" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-4 w-2/3 rounded bg-chalk" />
          <div className="h-3 w-1/2 rounded bg-chalk" />
        </div>
      </div>
      <div className="mt-6 space-y-2">
        <div className="h-3 w-full rounded bg-chalk" />
        <div className="h-3 w-4/5 rounded bg-chalk" />
      </div>
    </div>
  );
}
