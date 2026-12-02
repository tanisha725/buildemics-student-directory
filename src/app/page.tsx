import Link from "next/link";
import { ArrowRight, FileUp, Lock, Search, ShieldCheck, Sparkles, ToggleRight, UserCheck } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { ProfileCard } from "@/components/profile-card";
import { EmptyState } from "@/components/empty-state";
import { getDirectoryFacets, getFeaturedProfiles } from "@/server/public-profiles";
import { SITE_DESCRIPTION, siteUrl } from "@/lib/site";
import { jsonLdScript } from "@/lib/json-ld";

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: UserCheck,
    title: "Create your account",
    text: "Sign up with your email. Your profile starts private — nothing is public until you decide.",
  },
  {
    icon: FileUp,
    title: "Upload your resume or projects",
    text: "Add a PDF resume and the projects you've worked on, with links to GitHub, papers or demos.",
  },
  {
    icon: Sparkles,
    title: "Review your AI-drafted profile",
    text: "AI turns your material into a structured profile. It never invents details, and you can edit everything.",
  },
  {
    icon: ToggleRight,
    title: "Choose to publish",
    text: "Give consent, publish, and get a shareable page. Unpublish or withdraw consent at any time.",
  },
];

export default async function HomePage() {
  const [featured, facets] = await Promise.all([getFeaturedProfiles(6), getDirectoryFacets()]);

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Buildemics Student Directory",
    url: siteUrl("/"),
    description: SITE_DESCRIPTION,
    publisher: { "@type": "Organization", name: "Buildemics", url: "https://buildemics.com" },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl("/students")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-lilac/25 blur-3xl"
        />
        <div aria-hidden className="pointer-events-none absolute -left-32 bottom-0 size-80 rounded-full bg-lavender blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-lilac/50 bg-lavender px-3.5 py-1.5 text-xs font-semibold text-spark">
            <Sparkles className="size-3.5" aria-hidden /> Real research. Real mentors.
          </p>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
            Discover the next generation of <span className="brand-text">student researchers</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
            Browse school students who are doing real research with PhD mentors — their projects, skills, findings and
            achievements, shared in their own words.
          </p>

          <form action="/students" method="get" role="search" className="mt-10 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search the student directory</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
              <input
                type="search"
                name="q"
                placeholder="Try “machine learning”, “climate” or “robotics”"
                className="h-14 w-full rounded-2xl border border-line bg-white pl-12 pr-4 text-base shadow-card placeholder:text-muted focus:border-spark focus:outline-none focus:ring-4 focus:ring-spark/15"
              />
            </label>
            <button type="submit" className="h-14 rounded-2xl bg-spark px-7 font-semibold text-white shadow-sm hover:bg-deep">
              Search directory
            </button>
          </form>

          {facets.subjects.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Popular areas:</span>
              {facets.subjects.slice(0, 5).map((s) => (
                <Link
                  key={s}
                  href={`/students?subject=${encodeURIComponent(s)}`}
                  className="rounded-full border border-line bg-white px-3 py-1 font-medium text-ink/80 hover:border-spark/40 hover:text-spark"
                >
                  {s}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured profiles */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="featured-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-spark">Featured</p>
            <h2 id="featured-heading" className="mt-1 text-3xl font-bold tracking-tight">
              Meet the researchers
            </h2>
            <p className="mt-2 max-w-xl text-muted">
              Buildemics Researchers have completed a Buildemics research programme with a PhD mentor.
            </p>
          </div>
          <ButtonLink href="/students" variant="secondary">
            View all {facets.totalProfiles > 0 ? facets.totalProfiles : ""} students <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>

        {featured.length > 0 ? (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <li key={p.slug}>
                <ProfileCard profile={p} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState className="mt-8" title="Profiles are on their way" action={<ButtonLink href="/signup">Create the first profile</ButtonLink>}>
            Students publish their profiles here once they give consent.
          </EmptyState>
        )}
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-white py-16 sm:py-20" aria-labelledby="how-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold text-spark">How it works</p>
          <h2 id="how-heading" className="mt-1 text-3xl font-bold tracking-tight">
            From resume to research profile in minutes
          </h2>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-3xl border border-line bg-chalk/50 p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-lavender text-spark">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-bold text-lilac">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="privacy-heading">
        <div className="grid gap-10 rounded-3xl border border-line bg-white p-8 shadow-card sm:p-12 lg:grid-cols-2">
          <div>
            <span className="grid size-12 place-items-center rounded-2xl bg-lavender text-spark">
              <ShieldCheck className="size-6" aria-hidden />
            </span>
            <h2 id="privacy-heading" className="mt-5 text-3xl font-bold tracking-tight">
              Private by default. Public only by choice.
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              Many of our students are under 18, so we built the directory around explicit consent. Nothing you upload is
              ever made public automatically.
            </p>
          </div>
          <ul className="space-y-4 text-[15px]">
            {[
              "Your profile only appears after you tick “Show my profile in the Buildemics public directory” and press Publish.",
              "Your resume file is never shown publicly. Only the profile you review and approve is published.",
              "Your email is hidden unless you choose to show it. You can hide your school too.",
              "Withdraw consent at any time and your profile disappears from the directory immediately.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <Lock className="mt-0.5 size-5 shrink-0 text-spark" aria-hidden />
                <span className="leading-relaxed text-ink/85">{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl brand-gradient px-8 py-14 text-white sm:px-14">
          <div aria-hidden className="absolute -right-20 -top-20 size-72 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Show the world what you&apos;re researching.</h2>
          <p className="relative mt-3 max-w-lg text-white/80">
            Turn your resume and projects into a professional research profile you can share with universities and mentors.
          </p>
          <div className="relative mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup" variant="secondary" size="lg" className="border-transparent">
              Create your profile <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/students" variant="ghost" size="lg" className="text-white hover:bg-white/10 hover:text-white">
              Browse students
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
