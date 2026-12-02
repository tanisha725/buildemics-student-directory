import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-deep text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo inverted />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
            Buildemics pairs school students with PhD mentors for real research projects. This directory showcases
            the research, projects and skills of students who choose to share them.
          </p>
        </div>
        <FooterColumn
          title="Directory"
          links={[
            { href: "/students", label: "Browse students" },
            { href: "/students?featured=1", label: "Buildemics Researchers" },
            { href: "/signup", label: "Create your profile" },
          ]}
        />
        <FooterColumn
          title="About"
          links={[
            { href: "https://buildemics.com", label: "buildemics.com" },
            { href: "/#how-it-works", label: "How it works" },
            { href: "/#privacy", label: "Privacy & consent" },
            { href: "/llms.txt", label: "llms.txt" },
          ]}
        />
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-6 text-xs text-white/60 sm:px-6">
          Profiles marked “Sample profile” are fictional and shown for demonstration only.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-sm text-white/70 hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
