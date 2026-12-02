import type { Metadata } from "next";
import Link from "next/link";
import { Eye, PencilLine } from "lucide-react";
import { requireUser } from "@/server/session";
import { getOrCreateOwnProfile, getOwnSources, toStatusInput } from "@/server/profile-service";
import { getDashboardStatus, getPublishBlockers } from "@/lib/profile-status";
import { StatusPill } from "@/components/status-pill";
import { ButtonLink } from "@/components/button";
import { ConsentCard } from "@/components/consent-card";
import { ResumeUpload } from "@/components/resume-upload";
import { SourceProjects } from "@/components/source-projects";
import { GenerateCard } from "@/components/generate-card";
import { PublishCard } from "@/components/publish-card";
import { ProgressChecklist } from "@/components/progress-checklist";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const [profile, sources] = await Promise.all([getOrCreateOwnProfile(user), getOwnSources(user.id)]);

  const hasSources = sources.resumes.length > 0 || sources.sourceProjects.length > 0;
  const statusInput = toStatusInput(profile, hasSources);
  const status = getDashboardStatus(statusInput);
  const blockers = getPublishBlockers(statusInput);
  const hasContent = Boolean(profile.headline || profile.bio || profile.aiGeneratedAt);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-muted">Student dashboard</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Hi, {user.name.split(" ")[0] || "there"} 👋</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <StatusPill status={status} />
            {status === "PUBLISHED" && (
              <Link href={`/students/${profile.slug}`} className="font-medium text-spark hover:underline">
                /students/{profile.slug}
              </Link>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/dashboard/preview" variant="secondary" size="sm">
            <Eye className="size-4" aria-hidden /> Preview
          </ButtonLink>
          <ButtonLink href="/dashboard/profile" size="sm">
            <PencilLine className="size-4" aria-hidden /> Edit profile
          </ButtonLink>
        </div>
      </header>

      <ProgressChecklist
        steps={[
          { label: "Add a resume or project", done: hasSources },
          { label: "Generate your profile", done: Boolean(profile.aiGeneratedAt) || hasContent },
          { label: "Review and complete it", done: blockers.filter((b) => !b.includes("Show my profile")).length === 0 },
          { label: "Give consent", done: profile.consentGiven },
          { label: "Publish", done: status === "PUBLISHED" },
        ]}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card step="1" title="Your source material" subtitle="Private. Only used to draft your profile — never shown publicly.">
            <ResumeUpload
              resumes={sources.resumes.map((r) => ({
                id: r.id,
                name: r.file.originalName,
                sizeBytes: r.file.sizeBytes,
                pageCount: r.pageCount,
                charCount: r.charCount,
                createdAt: r.createdAt.toISOString(),
              }))}
            />
            <div className="my-6 border-t border-line" />
            <SourceProjects
              projects={sources.sourceProjects.map((p) => ({
                id: p.id,
                title: p.title,
                description: p.description,
                links: p.links,
                fileName: p.file?.originalName ?? null,
              }))}
            />
          </Card>

          <Card step="2" title="Generate your profile with AI" subtitle="We read your resume and projects and draft a structured profile for you to review.">
            <GenerateCard
              hasSources={hasSources}
              hasExistingContent={hasContent}
              lastGeneratedAt={profile.aiGeneratedAt?.toISOString() ?? null}
              isPublished={status === "PUBLISHED"}
            />
          </Card>
        </div>

        <div className="space-y-6">
          <Card step="3" title="Privacy & consent">
            <ConsentCard
              consentGiven={profile.consentGiven}
              consentUpdatedAt={profile.consentUpdatedAt?.toISOString() ?? null}
            />
          </Card>
          <Card step="4" title="Publish">
            <PublishCard status={status} blockers={blockers} slug={profile.slug} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ step, title, subtitle, children }: { step: string; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-7" aria-labelledby={`step-${step}`}>
      <div className="mb-5 flex gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lavender text-xs font-bold text-spark">{step}</span>
        <div>
          <h2 id={`step-${step}`} className="font-semibold">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
