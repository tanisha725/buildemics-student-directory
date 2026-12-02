export const SITE_NAME = "Buildemics Student Directory";
export const SITE_DESCRIPTION =
  "A public directory of school student researchers mentored by PhD researchers through Buildemics — browse their research, projects, skills and achievements.";

/** Absolute base URL without a trailing slash. */
export function siteUrl(path = ""): string {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
  ).replace(/\/$/, "");
  return `${base}${path}`;
}

/** The exact consent statement students agree to (stored with every consent event). */
export const CONSENT_STATEMENT = "Show my profile in the Buildemics public directory.";
