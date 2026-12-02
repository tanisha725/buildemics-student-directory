import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/button";
import { SignOutButton } from "@/components/sign-out-button";
import { getSessionUser } from "@/server/session";

const navLinks = [
  { href: "/students", label: "Directory" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "https://buildemics.com", label: "Buildemics", external: true },
];

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              {...(l.external ? { target: "_blank", rel: "noopener" } : {})}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-ink/80 hover:bg-lavender hover:text-spark"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="text-sm font-medium text-muted hover:text-spark">
                  Admin
                </Link>
              )}
              <SignOutButton />
              <ButtonLink href="/dashboard" size="sm">
                My dashboard
              </ButtonLink>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-ink hover:text-spark">
                Log in
              </Link>
              <ButtonLink href="/signup" size="sm">
                Create your profile
              </ButtonLink>
            </>
          )}
        </div>

        {/* Mobile menu: works without JavaScript */}
        <details className="group relative md:hidden">
          <summary
            className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-line bg-white [&::-webkit-details-marker]:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" aria-hidden />
          </summary>
          <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-line bg-white p-2 shadow-lift">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-lavender">
                {l.label}
              </Link>
            ))}
            <div className="my-2 border-t border-line" />
            {user ? (
              <>
                <Link href="/dashboard" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-spark hover:bg-lavender">
                  My dashboard
                </Link>
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-lavender">
                    Admin
                  </Link>
                )}
                <SignOutButton className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-lavender" />
              </>
            ) : (
              <>
                <Link href="/login" className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-lavender">
                  Log in
                </Link>
                <Link href="/signup" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-spark hover:bg-lavender">
                  Create your profile
                </Link>
              </>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}
