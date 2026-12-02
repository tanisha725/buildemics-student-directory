import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/server/session";
import { getOrCreateOwnProfile } from "@/server/profile-service";
import { parseAchievements, parseLinks, parseResearch } from "@/lib/profile-schema";
import { ProfileEditor, type EditorInitial } from "@/components/profile-editor";
import { Notice } from "@/components/form-fields";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Edit profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditProfilePage() {
  const user = await requireUser("/dashboard/profile");
  const profile = await getOrCreateOwnProfile(user);
  const links = parseLinks(profile.links);

  const initial: EditorInitial = {
    name: profile.name,
    slug: profile.slug,
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    school: profile.school ?? "",
    grade: profile.grade ?? "",
    academicLevel: profile.academicLevel ?? "",
    skills: profile.skills,
    researchInterests: profile.researchInterests,
    subjects: profile.subjects,
    research: parseResearch(profile.research).map((r) => ({
      title: r.title,
      organization: r.organization ?? "",
      role: r.role ?? "",
      period: r.period ?? "",
      description: r.description ?? "",
    })),
    achievements: parseAchievements(profile.achievements).map((a) => ({
      title: a.title,
      description: a.description ?? "",
      year: a.year ?? "",
    })),
    projects: profile.projects.map((p) => ({
      title: p.title,
      description: p.description ?? "",
      technologies: p.technologies,
      url: p.url ?? "",
    })),
    links: { github: links.github ?? "", linkedin: links.linkedin ?? "", portfolio: links.portfolio ?? "" },
    showSchool: profile.showSchool,
    showEmail: profile.showEmail,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-spark">
        <ArrowLeft className="size-4" aria-hidden /> Dashboard
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Edit your profile</h1>
      <p className="mt-1.5 text-muted">Everything here can be changed. Only fields you fill in are shown publicly.</p>
      <div className="mt-6 space-y-6">
        {profile.aiGeneratedAt && (
          <Notice tone="info">
            Drafted by AI from your resume and projects on {profile.aiGeneratedAt.toLocaleDateString()}. Please check every
            detail is accurate before publishing.
          </Notice>
        )}
        {profile.status === "PUBLISHED" && (
          <Notice tone="warning">Your profile is published — saved changes appear publicly straight away.</Notice>
        )}
        <ProfileEditor initial={initial} siteOrigin={siteUrl()} email={user.email} />
      </div>
    </div>
  );
}
