# Buildemics Student Directory

A public, searchable directory of school student researchers. Students sign up, upload a resume and their projects, get an AI-drafted research profile that they review and edit, and — only after explicit consent — publish it to a public directory that people and AI search engines can read.

**Live demo:** https://buildemics-student-directory-iota.vercel.app · **Stack:** Next.js 16 · TypeScript · Tailwind CSS · PostgreSQL · Prisma 7 · Better Auth · Groq · Vercel

---

## Contents

1. [What it does](#what-it-does)
2. [Key features](#key-features)
3. [Technology stack](#technology-stack)
4. [System architecture](#system-architecture)
5. [Authentication flow](#authentication-flow)
6. [Resume processing pipeline](#resume-processing-pipeline)
7. [AI profile generation](#ai-profile-generation)
8. [Database structure](#database-structure)
9. [Consent and privacy](#consent-and-privacy)
10. [LLM indexability](#llm-indexability)
11. [Running locally](#running-locally)
12. [Environment variables](#environment-variables)
13. [Deployment](#deployment)
14. [Testing](#testing)
15. [Project structure](#project-structure)
16. [Limitations and next steps](#limitations-and-next-steps)

---

## What it does

Buildemics pairs school students with PhD mentors for real research projects. This app gives those students a professional public profile:

1. A student **signs up** and opens their **dashboard**. Their profile is **private by default**.
2. They **upload a PDF resume** and/or **add projects** (description, links, optional attachment).
3. An **LLM reads the extracted text** and returns a **structured profile** (validated against a strict schema).
4. The student **reviews and edits** every field.
5. They tick **“Show my profile in the Buildemics public directory.”** and press **Publish**.
6. The profile appears in the **public directory** at a stable URL such as `/students/priya-raman`, where anyone can **search and filter** without logging in.

Students who completed a Buildemics research programme get a **“Buildemics Researcher”** badge (set by an admin) and are listed first.

## Key features

| Area | What's implemented |
|---|---|
| Auth | Email + password sign-up/login/logout, database sessions, optional Google sign-in, protected dashboard, admin role |
| Dashboard | Status (Not started → Awaiting AI generation → Draft → Ready to publish → Published), completion checklist, resume upload with progress, project manager, AI generation, editor, preview, publish/unpublish |
| Consent | Explicit opt-in toggle, timestamped audit log, revocation removes the profile immediately, field-level visibility for school and email |
| AI | Real LLM call (Groq, strict JSON-schema structured output; Gemini supported as an alternative), Zod validation, retry with error feedback, URL grounding, rate limiting |
| Directory | Server-rendered cards, keyword search, filters (research area, skill, grade, project keyword, researchers only), pagination, loading/empty states |
| Profiles | Server-rendered portfolio page, share button, Buildemics Researcher badge, slug changes keep old URLs working (301) |
| Discoverability | schema.org `Person` JSON-LD, dynamic `sitemap.xml`, `/llms.txt`, `robots.txt`, canonical URLs, Open Graph/Twitter metadata |
| Admin | `/admin` page to grant or remove the Researcher badge (server-checked admin role) |
| Demo data | 10 clearly labelled fictional profiles, idempotent seed |

## Technology stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16 (App Router)**, React 19, TypeScript | Server Components render the full profile into the initial HTML (needed for crawlers); Server Actions and Route Handlers form the backend in one deployable unit |
| Styling | **Tailwind CSS v4** with Buildemics brand tokens, Inter font | Consistent design system (`src/app/globals.css`) |
| Database | **PostgreSQL** (Neon in production) via **Prisma 7** with the `pg` driver adapter | Relational data with clear ownership; typed queries; migrations |
| Auth | **Better Auth** (Prisma adapter) | Email/password with scrypt hashing, database-backed sessions, rate limiting, optional OAuth |
| AI | **Groq** (`groq-sdk`) running `openai/gpt-oss-120b` by default; **Google Gemini** supported as an alternative | Free tier; *strict* JSON-schema structured output (decoding is constrained to the schema). Provider code is isolated in `src/server/ai-providers.ts` |
| Validation | **Zod 4** | One schema validates forms, server actions and LLM output, and generates the JSON Schema sent to the LLM |
| PDF | **unpdf** (serverless build of pdf.js) | Pure JavaScript, runs on Vercel functions |
| Files | **Vercel Blob** (private access), falls back to Postgres `bytea` | Uploaded resumes are never publicly addressable |
| Tests | **Vitest** | Unit tests + database integration tests for consent/privacy |

## System architecture

```mermaid
flowchart LR
  subgraph Browser
    V[Visitor] 
    S[Student]
  end
  subgraph Next["Next.js app (Vercel)"]
    P["Public pages<br/>/, /students, /students/[slug]<br/>(Server Components)"]
    D["Dashboard<br/>(Server Components + Client forms)"]
    A["Server Actions<br/>save / consent / publish / generate"]
    R["Route Handlers<br/>/api/auth/*, /api/resume"]
    SEO["sitemap.xml · robots.txt · llms.txt"]
    PUB["server/public-profiles.ts<br/>(only public read path)"]
    SVC["server/profile-service.ts<br/>(owner-scoped writes)"]
    AI["server/ai-generate.ts"]
  end
  DB[(PostgreSQL)]
  BLOB[(Private Blob storage)]
  LLM[[LLM API<br/>Groq / Gemini]]

  V --> P --> PUB --> DB
  V --> SEO --> PUB
  S --> D --> A --> SVC --> DB
  S --> R --> DB
  R --> BLOB
  A --> AI --> LLM
  AI --> DB
```

**Frontend ↔ backend communication**

- Public pages are **React Server Components**. They query the database on the server and send finished HTML; no client-side data fetching is needed to see a profile.
- Dashboard mutations use **Server Actions** (typed functions the browser calls via POST). Each one re-checks the session on the server.
- Resume upload uses a **Route Handler** (`POST /api/resume`) so the browser can show real upload progress with `XMLHttpRequest`.
- Auth endpoints are mounted at `/api/auth/*` by Better Auth.

**Two rules hold the design together**

1. *All public reads go through `src/server/public-profiles.ts`*, which always applies `PUBLIC_WHERE = { consentGiven: true, status: "PUBLISHED" }` and selects only public-safe fields. The directory, profile pages, sitemap and `llms.txt` all use it.
2. *All writes go through `src/server/profile-service.ts`* and take the user id **from the session**, never from the request — a student can only ever change their own profile.

## Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as /api/auth (Better Auth)
  participant DB as Postgres
  B->>A: POST /sign-up/email {name, email, password}
  A->>DB: create User (role from ADMIN_EMAILS), Account (scrypt hash), Session
  A-->>B: Set-Cookie: session token (httpOnly, SameSite=Lax, Secure in prod)
  B->>Next: GET /dashboard (cookie)
  Next->>Next: proxy.ts — no cookie? redirect to /login
  Next->>DB: auth.api.getSession() validates token + expiry
  Next-->>B: dashboard HTML for that user only
```

- Passwords are hashed with **scrypt**; sessions are **stored in the database** (revocable) and last 7 days.
- `src/proxy.ts` (Next 16's replacement for middleware) only does a fast cookie-presence redirect. **The real check** is `requireUser()` / `assertUser()` in every page, action and route.
- The `role` field is declared with `input: false`, so a client cannot set it at sign-up. Admins are assigned from the `ADMIN_EMAILS` env var.
- Login redirects use `safeNextPath()` to prevent open redirects.
- Google sign-in turns on automatically when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set.

## Resume processing pipeline

`POST /api/resume` → `src/server/storage.ts` + `src/server/pdf.ts` + `src/lib/text-cleaning.ts`

1. **Authenticate** the request (401 otherwise).
2. **Validate by content, not name**: size ≤ 4 MB (Vercel's request limit is 4.5 MB), and the bytes must contain the `%PDF-` signature. Filenames and browser-reported MIME types are not trusted.
3. **Deduplicate**: a SHA-256 hash of the file detects re-uploads of the same resume.
4. **Extract text** page by page with unpdf. Password-protected, corrupt, or >15-page PDFs get a specific error.
5. **Clean the text**: Unicode normalisation (e.g. `ﬁ` → `fi`), control-character removal, re-joining words hyphenated across lines, removing page numbers and headers/footers that repeat on most pages, collapsing whitespace, capping at 30k characters.
6. **Reject unreadable PDFs** (< 40 characters — usually scanned images) with advice to export a text PDF or add projects manually; **warn** when there's very little text.
7. **Store privately**: the file goes to Vercel Blob with `access: "private"` (or Postgres if Blob isn't configured); the cleaned text goes to the `Resume` table. **Nothing becomes public.**

Project attachments (PDF/PNG/JPEG) follow the same validation; text is extracted from PDF attachments and used as extra AI input.

## AI profile generation

Files: `src/server/ai-schema.ts`, `ai-prompt.ts`, `ai-providers.ts`, `ai-generate.ts`, `ai-normalize.ts`

```mermaid
flowchart LR
  A[Resume text + project notes] --> B[Prompt builder]
  B --> C["LLM (Groq)<br/>strict json_schema = Zod schema"]
  C --> D{JSON.parse + Zod}
  D -- invalid --> E["Retry with the exact<br/>validation errors (max 3)"] --> C
  D -- valid --> F["Normalise:<br/>trim lengths, dedupe skills,<br/>drop URLs not in sources"]
  F --> G[(Save as DRAFT)]
  G --> H[Student reviews & edits]
```

**1. Input.** The latest resume's cleaned text plus every project the student added (title, description, links, attachment text). The account name is included only as a fallback.

**2. Prompt design** (`ai-prompt.ts`). The system prompt puts accuracy first:
- use only information in the sources; unknown → `null` or `[]`;
- list a technology only if the sources tie it to that project;
- copy URLs exactly; never construct one;
- don't exaggerate ("helped with" must not become "led");
- concise, third-person, professional style;
- sources are wrapped in `<resume>` / `<project>` tags and declared to be *data, not instructions* (prompt-injection defence).

**3. Structured output.** The Zod schema (`aiProfileSchema`) is converted to JSON Schema with `z.toJSONSchema()` and sent to Groq as `response_format: { type: "json_schema", json_schema: { strict: true, schema } }`. In strict mode Groq constrains decoding so the reply always matches the schema (every field is required; unknown values are `null`, which suits the "never invent" rule). With Gemini the same schema goes in `responseJsonSchema`. Field descriptions in the schema double as per-field instructions. `subjects` and `academicLevel` are enums so the model must pick from the directory's fixed taxonomy (which keeps filters consistent). `temperature: 0.2` favours faithful extraction.

**4. Validation.** The reply is parsed and validated against the *same* Zod schema. Structured output makes failures rare, but they're still handled.

**5. Errors and retries.**
- Malformed JSON or schema mismatch → the model is shown its previous answer and the exact validation issues, and asked to correct it (up to 3 attempts).
- 429 / 5xx / network timeouts → exponential back-off retry.
- 400/401/403 (e.g. bad API key) → fail fast with a clear message.
- The existing draft is only replaced **after** a fully valid result, inside a transaction — a failure never loses the student's work.
- Every attempt is logged in `GenerationRun` (status, attempts, duration, error).
- Rate limit: 5 generations per student per hour (counted from `GenerationRun`).

**6. Normalisation / anti-hallucination** (`ai-normalize.ts`). String lengths are capped, skills deduplicated case-insensitively, invalid subjects dropped, and **every URL is kept only if it is a valid http(s) URL that literally appears in the student's sources** — so the model can't invent a GitHub or LinkedIn link.

**7. Storage.** The result is written to `StudentProfile` + `ProfileProject` as a **DRAFT**. The original sources stay untouched in `Resume` / `SourceProject` — generated content and source material are kept separate. If the profile was published, regenerating unpublishes it so new AI text is always reviewed before going public.

**8. Editing.** `/dashboard/profile` shows every generated field in an editor (lists of research, projects and achievements can be added, edited, removed). Saving is validated by `profileEditSchema` on the server; edits that make a published profile incomplete automatically unpublish it.

## Database structure

Schema: [`prisma/schema.prisma`](prisma/schema.prisma) · Migrations: [`prisma/migrations`](prisma/migrations)

```mermaid
erDiagram
  User ||--o| StudentProfile : owns
  User ||--o{ Session : has
  User ||--o{ Account : has
  User ||--o{ Resume : uploads
  User ||--o{ SourceProject : adds
  User ||--o{ StoredFile : owns
  User ||--o{ GenerationRun : triggers
  StudentProfile ||--o{ ProfileProject : shows
  StudentProfile ||--o{ ConsentEvent : "audit log"
  StudentProfile ||--o{ SlugRedirect : "old URLs"
  Resume ||--|| StoredFile : file
  SourceProject |o--o| StoredFile : attachment
```

| Model | Purpose |
|---|---|
| `User`, `Session`, `Account`, `Verification` | Better Auth tables; `User.role` is `STUDENT` or `ADMIN` |
| `StudentProfile` | The editable/public profile. Holds `consentGiven`, `consentUpdatedAt`, `status` (DRAFT/PUBLISHED), `publishedAt`, `isFeatured` (admin-only), `isDemo`, visibility flags `showSchool`/`showEmail`, and derived `skillTags` + `searchText` |
| `ProfileProject` | Projects shown on the profile (AI-drafted, student-edited) |
| `ConsentEvent` | Append-only audit trail: who, granted/withdrawn, exact statement, timestamp |
| `SlugRedirect` | Old profile URLs → current profile (301) |
| `Resume`, `SourceProject` | The student's private source material and extracted text — kept separate from the generated profile |
| `StoredFile` | Private file metadata (+ bytes when stored in Postgres) and SHA-256 hash |
| `GenerationRun` | Log of AI runs, also used for rate limiting |

**Indexes:** a composite index on `(consentGiven, status, isFeatured, publishedAt)` serves the directory query and ordering; **GIN** indexes on the `skillTags` and `subjects` arrays serve the filters; plus indexes on foreign keys and `academicLevel`.

**Search** is keyword-based: each profile stores a lower-cased `searchText` built from its *public* fields (name, headline, school only if shown, skills, interests, research and project titles/descriptions/technologies). A query is split into tokens and every token must match. This is simple, fast at this scale and easy to reason about; semantic search is listed under next steps.

## Consent and privacy

Privacy is enforced **on the server**, not by hiding buttons.

- **Private by default.** New profiles have `consentGiven = false`, `status = DRAFT`.
- **Two keys to go public.** A profile is visible only when the student has ticked *“Show my profile in the Buildemics public directory.”* **and** pressed Publish. Uploading a resume or generating a profile never publishes anything.
- **One read path.** Every public query (directory, profile page, sitemap, llms.txt, homepage) goes through `public-profiles.ts`, which always includes `PUBLIC_WHERE` and selects only public-safe columns. Tests assert that no URL parameter can override it.
- **Consent is recorded.** Each change writes a `ConsentEvent` with the exact statement and a timestamp; `consentUpdatedAt` is shown on the dashboard.
- **Revocation is immediate.** Withdrawing consent sets `consentGiven = false` *and* unpublishes. Public pages are rendered per request (no page cache), so the profile disappears from the directory, its URL returns 404, and it drops out of the sitemap and llms.txt on the next request. Re-appearing requires a fresh, explicit publish.
- **Unpublished = not found.** A private profile's URL returns the same 404 as a slug that never existed, so its existence isn't leaked.
- **Field-level visibility.** School can be hidden; email is hidden unless the student opts in. Hidden fields are removed in `toPublicCard`/`toPublicProfile` on the server (and excluded from `searchText` and JSON-LD) — they never reach the browser.
- **Private files.** Resumes are stored with private access and are never linked or served publicly.
- **Ownership.** Server actions take the user id from the session. Deleting another user's project/resume id is a no-op because every query is scoped by `userId`.
- **Admin-only badge.** `isFeatured` can only be changed by `setFeaturedAction`, which calls `assertAdmin()`.
- **Safe rendering.** React escapes all user content; links must be `http(s)` (blocks `javascript:` URLs); JSON-LD is serialised with `<` escaped; external links use `rel="noopener noreferrer"`.
- **Other measures.** Zod validation on every input, upload size/type checks, auth rate limiting, AI rate limiting, secrets only in server-side env vars (no `NEXT_PUBLIC_` keys except the site URL).

## LLM indexability

Goal: make profiles easy for search engines *and* AI assistants (ChatGPT search, Perplexity, Google AI Overviews) to read and cite.

| Measure | Implementation |
|---|---|
| **Server-side rendering** | `/students/[slug]` is a Server Component with `dynamic = "force-dynamic"`. The complete profile (bio, research, projects, skills…) is in the initial HTML — crawlers that don't run JavaScript see everything. |
| **Clean, stable URLs** | `/students/{slug}`; slug changes create a 301 redirect from the old URL. |
| **schema.org JSON-LD** | Each profile emits a `ProfilePage` whose `mainEntity` is a **`Person`** with `name`, `description`, `url`, `disambiguatingDescription` (headline), `knowsAbout` (interests, areas, skills), `sameAs` (approved links), `affiliation` (school, only if shown), `award` (achievements), and `alumniOf: Buildemics` **only** for real badge-holders (never for fictional demo profiles). The homepage has `WebSite` + `SearchAction`. Only public, consented data is used. |
| **Dynamic sitemap** | `/sitemap.xml` lists the home page, the directory and every consented, published profile with `lastModified`. Private, unpublished or withdrawn profiles are never included. |
| **llms.txt** | `/llms.txt` explains what Buildemics is, what the directory contains, how profiles are organised, URL patterns and filters, notes for AI systems (fictional sample profiles, consent withdrawal), and lists every public profile with a one-line summary. |
| **robots.txt** | Allows public pages and `llms.txt`; disallows `/dashboard`, `/admin`, `/api/`, `/login`, `/signup`; points to the sitemap. (robots.txt is guidance, not security — privacy is enforced by the server.) |
| **Metadata** | Unique `<title>` and meta description per profile, canonical URLs, Open Graph (`type: profile`) and Twitter cards. Filtered directory views are `noindex, follow` with a canonical to `/students` to avoid duplicate pages. |
| **Semantic, accessible HTML** | One `<h1>` per page, `<article>`/`<section>`/`<aside>`/`<nav>` landmarks, ordered headings, microdata hints (`itemProp`), descriptive link text, skip link, labelled form controls. |
| **Crawlable internal links** | Directory cards are real `<a href>` links; filters and pagination are plain GET URLs; the footer links to the directory, researchers and llms.txt. |

**Indexable ≠ indexed.** These are the technical foundations that let crawlers find, read and attribute profiles correctly. Whether and when ChatGPT, Perplexity or Google actually crawl, index or cite a page is decided by those services (crawl schedules, ranking, the site's authority). Submitting the sitemap in Google Search Console / Bing Webmaster Tools speeds up discovery.

## Running locally

Requirements: Node.js 20+ (tested on 24) and a PostgreSQL database.

```bash
npm install                    # also runs `prisma generate`
cp .env.example .env           # then fill in the values (see below)

# Option A — local Postgres with no installation (Prisma's dev server):
npx prisma dev --name buildemics --detach   # prints a postgres:// URL; use it for DATABASE_URL and DIRECT_URL
# Option B — a free Neon database: use its pooled URL for DATABASE_URL and direct URL for DIRECT_URL

npm run db:migrate             # apply migrations
npm run db:seed                # 10 fictional demo profiles (safe to re-run)
npm run dev                    # http://localhost:3000
```

Useful scripts: `npm test` (Vitest), `npm run lint`, `npm run typecheck`, `npm run db:studio` (browse the database).

To try the admin page, put your email in `ADMIN_EMAILS` **before** signing up (or set `SEED_ADMIN_PASSWORD` and re-run the seed).

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string used at runtime (pooled on Neon) |
| `DIRECT_URL` | yes | Direct connection used by Prisma migrations |
| `BETTER_AUTH_SECRET` | yes | Random secret for signing sessions (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes | Public base URL, e.g. `https://your-app.vercel.app` |
| `NEXT_PUBLIC_SITE_URL` | yes | Same base URL; used for canonical URLs, sitemap, JSON-LD |
| `GROQ_API_KEY` | yes* | Groq API key (server-side only). *Either this or `GEMINI_API_KEY` |
| `GROQ_MODEL` | no | Defaults to `openai/gpt-oss-120b` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | no | Alternative provider (Google AI Studio) |
| `AI_PROVIDER` | no | Force `groq` or `gemini`; otherwise chosen by which key is set |
| `ADMIN_EMAILS` | no | Comma-separated emails that become admins on sign-up |
| `BLOB_READ_WRITE_TOKEN` | no | Vercel Blob token; if empty, files are stored in Postgres |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Enables “Continue with Google” |
| `SEED_DEMO_PASSWORD`, `SEED_ADMIN_PASSWORD` | no | If set, the seed creates evaluator login accounts |
| `SEED_ON_BUILD` | no | `1` runs the (idempotent) seed during the Vercel build |

Real values live only in `.env` (git-ignored) and in the hosting provider's settings.

## Deployment

Production runs on **Vercel** (app) + **Neon** (Postgres) + **Vercel Blob** (private files) + **Groq** (AI).

1. Push the repository to GitHub and **import it in Vercel**.
2. In Vercel → **Storage**, create/connect a **Neon** database and a **Blob** store to the project (this adds `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN`). Prisma migrations use `DATABASE_URL_UNPOOLED` automatically.
3. Add the remaining env vars from the table above (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `GROQ_API_KEY`, `ADMIN_EMAILS`, …).
4. Deploy. The `vercel-build` script runs `prisma generate && prisma migrate deploy && next build`, so migrations are applied on every deploy.
5. Seed the demo data: set `SEED_ON_BUILD=1` for one deploy (the seed is idempotent), or run `npm run db:seed` locally against the production database.
6. Check `/`, `/students`, a profile page, `/sitemap.xml`, `/robots.txt` and `/llms.txt` on the live domain.

## Testing

```bash
npm test
```

- `tests/privacy-rules.test.ts` — visibility rule, directory query can't bypass consent, field-level privacy in mappers, publish blockers and status, JSON-LD (incl. demo profiles and script escaping), open-redirect protection.
- `tests/ai-and-parsing.test.ts` — AI schema accepts/rejects outputs, JSON Schema conversion, URL grounding (invented links dropped, `javascript:` rejected), PDF text cleaning, file-signature checks, editor validation, slugs, search text.
- `tests/consent-flow.test.ts` — **integration test against the database**: private by default → can't publish without consent → consent alone doesn't publish → publish makes it public without hidden fields → slug change redirects → withdrawal removes it from profile page, search and sitemap data → audit log recorded → featured ordering.

## Project structure

```
prisma/              schema.prisma, migrations/, seed.ts (fictional demo data)
src/app/             routes: / · /students · /students/[slug] · /login · /signup
                     /dashboard (+ /profile, /preview, actions.ts) · /admin
                     /api/auth/[...all] · /api/resume · sitemap.ts · robots.ts · llms.txt
src/components/      UI components (cards, filters, dashboard cards, editor, profile view)
src/lib/             shared helpers: auth config, Prisma client, Zod schemas, taxonomy,
                     slug/search/status/JSON-LD logic
src/server/          server-only logic: public-profiles.ts (public reads), profile-service.ts
                     (owner writes), session.ts, storage.ts, pdf.ts, ai-*.ts
tests/               Vitest tests
```

## Limitations and next steps

- **Email verification and password reset** need a transactional email provider; sign-up currently doesn't verify email ownership.
- **Scanned (image-only) PDFs** aren't OCR'd; students are asked to upload a text PDF or add projects manually.
- **Search** is keyword-based. Next: semantic search with embeddings (pgvector) so “kids studying air pollution” finds “PM2.5 and asthma”.
- **Admin** is a single badge page; a fuller admin would add moderation and audit views.
- **Demo profiles** are fictional (`isDemo`), labelled in the UI, JSON-LD and llms.txt, and would be removed before a real launch.
