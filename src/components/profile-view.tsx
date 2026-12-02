import { Award, BookOpen, ExternalLink, FlaskConical, Briefcase, CodeXml, FolderGit2, Globe, GraduationCap, Mail } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { DemoBadge, ResearcherBadge, Tag } from "@/components/badges";
import type { PublicProfile } from "@/server/public-profiles";

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * The public profile, rendered entirely on the server as semantic HTML.
 * Used by /students/[slug] and by the dashboard preview.
 */
export function ProfileView({ profile, actions }: { profile: PublicProfile; actions?: React.ReactNode }) {
  const meta = [profile.school, profile.grade].filter(Boolean).join(" · ");
  const links = [
    profile.links.github && { href: profile.links.github, label: "GitHub", icon: CodeXml },
    profile.links.linkedin && { href: profile.links.linkedin, label: "LinkedIn", icon: Briefcase },
    profile.links.portfolio && { href: profile.links.portfolio, label: hostname(profile.links.portfolio), icon: Globe },
    ...profile.links.other.map((href) => ({ href, label: hostname(href), icon: ExternalLink })),
  ].filter(Boolean) as { href: string; label: string; icon: typeof Globe }[];

  return (
    <article className="mx-auto max-w-4xl" itemScope itemType="https://schema.org/Person">
      {profile.isDemo && (
        <p className="mb-4 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted">
          <strong className="font-semibold text-ink">Sample profile.</strong> This is a fictional student created to
          demonstrate the directory. It does not describe a real person.
        </p>
      )}

      <header className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div aria-hidden className="h-24 brand-gradient sm:h-28" />
        <div className="px-6 pb-6 sm:px-10 sm:pb-8">
          <div className="-mt-12 flex items-end justify-between gap-4">
            <div className="w-fit rounded-3xl bg-white p-1.5 shadow-card">
              <Avatar name={profile.name} size="lg" />
            </div>
            {actions && <div className="flex shrink-0 gap-2 pb-1">{actions}</div>}
          </div>
          {(profile.isFeatured || profile.isDemo) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {profile.isFeatured && <ResearcherBadge size="md" />}
              {profile.isDemo && <DemoBadge />}
            </div>
          )}
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" itemProp="name">
            {profile.name}
          </h1>
          {profile.headline && (
            <p className="mt-2 text-lg leading-snug text-ink/80" itemProp="disambiguatingDescription">
              {profile.headline}
            </p>
          )}
          {meta && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
              <GraduationCap className="size-4" aria-hidden /> {meta}
            </p>
          )}
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          {profile.bio && (
            <Section title="About" icon={BookOpen}>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/90" itemProp="description">
                {profile.bio}
              </p>
            </Section>
          )}

          {profile.research.length > 0 && (
            <Section title="Research experience" icon={FlaskConical}>
              <ol className="space-y-5">
                {profile.research.map((r, i) => (
                  <li key={i} className="relative border-l-2 border-lilac/60 pl-4">
                    <h3 className="font-semibold">{r.title}</h3>
                    <p className="text-sm text-muted">{[r.role, r.organization, r.period].filter(Boolean).join(" · ")}</p>
                    {r.description && <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">{r.description}</p>}
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {profile.projects.length > 0 && (
            <Section title="Projects" icon={FolderGit2}>
              <ul className="grid gap-4 sm:grid-cols-2">
                {profile.projects.map((p, i) => (
                  <li key={i} className="flex flex-col rounded-2xl border border-line bg-chalk/40 p-4">
                    <h3 className="font-semibold">{p.title}</h3>
                    {p.description && <p className="mt-1.5 text-sm leading-relaxed text-ink/80">{p.description}</p>}
                    {p.technologies.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Technologies">
                        {p.technologies.map((t) => (
                          <li key={t}>
                            <Tag>{t}</Tag>
                          </li>
                        ))}
                      </ul>
                    )}
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-spark hover:underline"
                      >
                        {hostname(p.url)} <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {profile.achievements.length > 0 && (
            <Section title="Achievements" icon={Award}>
              <ul className="space-y-3">
                {profile.achievements.map((a, i) => (
                  <li key={i}>
                    <p className="font-semibold">
                      {a.title}
                      {a.year && <span className="ml-2 text-sm font-normal text-muted">{a.year}</span>}
                    </p>
                    {a.description && <p className="text-sm leading-relaxed text-ink/80">{a.description}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <aside className="space-y-6">
          {profile.researchInterests.length > 0 && (
            <SideCard title="Research interests">
              <ul className="flex flex-wrap gap-1.5">
                {profile.researchInterests.map((s) => (
                  <li key={s} itemProp="knowsAbout">
                    <Tag tone="brand">{s}</Tag>
                  </li>
                ))}
              </ul>
            </SideCard>
          )}
          {profile.skills.length > 0 && (
            <SideCard title="Skills">
              <ul className="flex flex-wrap gap-1.5">
                {profile.skills.map((s) => (
                  <li key={s}>
                    <Tag>{s}</Tag>
                  </li>
                ))}
              </ul>
            </SideCard>
          )}
          {profile.subjects.length > 0 && (
            <SideCard title="Research areas">
              <ul className="space-y-1 text-sm text-ink/85">
                {profile.subjects.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </SideCard>
          )}
          {(links.length > 0 || profile.email) && (
            <SideCard title="Links">
              <ul className="space-y-2">
                {links.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      itemProp="sameAs"
                      className="inline-flex items-center gap-2 text-sm font-medium text-spark hover:underline"
                    >
                      <l.icon className="size-4" aria-hidden /> {l.label}
                    </a>
                  </li>
                ))}
                {profile.email && (
                  <li>
                    <a href={`mailto:${profile.email}`} className="inline-flex items-center gap-2 text-sm font-medium text-spark hover:underline">
                      <Mail className="size-4" aria-hidden /> {profile.email}
                    </a>
                  </li>
                )}
              </ul>
            </SideCard>
          )}
        </aside>
      </div>
    </article>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof Globe; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5 text-spark" aria-hidden /> {title}
      </h2>
      {children}
    </section>
  );
}

function SideCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h2>
      {children}
    </section>
  );
}
