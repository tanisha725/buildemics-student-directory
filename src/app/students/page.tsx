import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX, Users } from "lucide-react";
import { DirectoryFilters } from "@/components/directory-filters";
import { ProfileCard, ProfileCardSkeleton } from "@/components/profile-card";
import { Pagination } from "@/components/pagination";
import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/button";
import { getDirectoryFacets, searchPublicProfiles } from "@/server/public-profiles";
import { hasActiveFilters, parseDirectoryFilters, type DirectoryFilters as Filters } from "@/server/directory-query";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseDirectoryFilters(await searchParams);
  return {
    title: "Student Researcher Directory",
    description:
      "Search school student researchers by name, skill, research area, grade and project. Every profile is published with the student's consent.",
    // Filtered views point to the main directory so search engines index one canonical page.
    alternates: { canonical: siteUrl("/students") },
    robots: hasActiveFilters(filters) ? { index: false, follow: true } : undefined,
    openGraph: { title: "Student Researcher Directory | Buildemics", url: siteUrl("/students") },
  };
}

export default async function DirectoryPage({ searchParams }: Props) {
  const filters = parseDirectoryFilters(await searchParams);
  const facets = await getDirectoryFacets();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold text-spark">Public directory</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Student researchers</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          School students doing real research with PhD mentors. Buildemics Researchers — students who completed a
          Buildemics research programme — are listed first.
        </p>
      </header>

      <div className="mt-8">
        <DirectoryFilters filters={filters} facets={facets} />
      </div>

      <Suspense key={JSON.stringify(filters)} fallback={<ResultsSkeleton />}>
        <Results filters={filters} totalProfiles={facets.totalProfiles} />
      </Suspense>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading profiles">
      <div className="mt-6 h-5 w-40 animate-pulse rounded bg-white" />
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <ProfileCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

async function Results({ filters, totalProfiles }: { filters: Filters; totalProfiles: number }) {
  const result = await searchPublicProfiles(filters);
  const filtering = hasActiveFilters(filters);

  return (
    <>
      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {result.total === 0
          ? "No profiles found"
          : `Showing ${result.total} ${result.total === 1 ? "student" : "students"}`}
        {filtering && result.total > 0 && " matching your filters"}
      </p>
      {result.profiles.length > 0 ? (
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {result.profiles.map((p) => (
            <li key={p.slug}>
              <ProfileCard profile={p} />
            </li>
          ))}
        </ul>
      ) : totalProfiles === 0 ? (
        <EmptyState
          className="mt-4"
          icon={<Users className="size-6" aria-hidden />}
          title="No published profiles yet"
          action={<ButtonLink href="/signup">Be the first to publish</ButtonLink>}
        >
          Student profiles appear here once students give consent and publish them.
        </EmptyState>
      ) : (
        <EmptyState
          className="mt-4"
          icon={<SearchX className="size-6" aria-hidden />}
          title="No students match your search"
          action={
            <ButtonLink href="/students" variant="secondary">
              Clear filters
            </ButtonLink>
          }
        >
          Try a broader keyword, or remove a filter. Search looks at names, headlines, skills, projects and research
          interests.
        </EmptyState>
      )}

      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={{
          q: filters.q,
          skill: filters.skill,
          subject: filters.subject,
          level: filters.level,
          project: filters.project,
          featured: filters.featured ? "1" : undefined,
        }}
      />
    </>
  );
}
