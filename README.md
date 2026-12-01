# EPCMst

EPCMst finds early signals of major capital projects in Western Canada and Ontario (news, environmental assessment registers, building permits and federal tenders), scores each one for SEEDA's specialist-placement business, and helps a business-development person research the project and draft a first outreach email. Every person keeps a private pipeline; the project records, triggers and AI summaries come from public sources and are shared.

Live site: https://epcmst.vercel.app

This README is for the developer who takes the product over. It covers running, seeding, deploying and changing it.

---

## 1. How the parts fit together

| Part | What it does |
|---|---|
| **Next.js 16 (App Router), React 19, Tailwind 4, TypeScript** | The web app. Pages are client components that read the database directly with the user's own session; anything that needs a secret key runs in an API route under `app/api`. |
| **Supabase** | PostgreSQL database and sign-in (email and password, magic link, Google). Row-level security is on for every table. |
| **Vercel** | Hosting, and the scheduled jobs in `vercel.json` (Vercel Cron). |
| **Google Gemini** | The AI model: project summaries, reading web pages for research, and email drafts. Called only from the server, in `lib/ai/gemini.ts`. |
| **Tavily** | Web search used by "Research this lead". Called only from the server, in `lib/research/run.ts`. |
| **Public data sources** | Google News RSS, the BC Environmental Assessment Office and federal Impact Assessment Agency registers, Calgary and Edmonton open-data building permits, and CanadaBuys tenders. No key is needed. Code in `lib/leads/googleNews.ts` and `lib/leads/official/`. |

```
browser ── signed-in session ──> Supabase (tables, row-level security)
   │
   └── bearer token ──> Next.js API routes (app/api) ──> Gemini, Tavily, public sources
                                     │
                                     └── service key ──> Supabase (shared tables the app writes on everyone's behalf)

Vercel Cron ── CRON_SECRET ──> /api/cron/* (daily scan, prepared summaries, prep agent)
```

## 2. Run it locally

Requirements: Node 22.18 or newer (the check scripts run TypeScript directly), npm, and access to a Supabase project.

```bash
npm install
cp .env.local.example .env.local   # then fill in the values (section 3)
npm run dev                        # http://localhost:3000
```

Other commands:

```bash
npm run build && npm run start     # production build, as Vercel runs it
npm run check                      # type-check plus the rule checks in scripts/
```

To sign in locally, add `http://localhost:3000/**` to the Supabase redirect list (section 4).

## 3. Environment variables

Put these in `.env.local` for local work and in Vercel (Project, Settings, Environment Variables) for the live site. Never commit values. `.env*.local` is in `.gitignore`, and `.env.local.example` lists the names only. Only the two `NEXT_PUBLIC_` values reach the browser; the rest are read on the server only.

| Name | What it is for | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project address, used by the browser and the server. | Supabase, Project Settings, API, Project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public (anon or publishable) key. Safe in the browser because row-level security limits what it can do. | Supabase, Project Settings, API Keys, the publishable or anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key that bypasses row-level security. Used by the scheduled jobs, to record triggers and prepared summaries, by the prep agent, and to delete an account. **Never** give it a `NEXT_PUBLIC_` name or show it anywhere. | Supabase, Project Settings, API Keys, the secret (service role) key. |
| `GEMINI_API_KEY` | Google Gemini, for summaries, research and email drafts. | Google AI Studio (aistudio.google.com), Get API key. Set a monthly spend cap on its project (AI Studio, Spend). |
| `GEMINI_MODEL` | Optional. The Gemini model name. Leave empty for the default in `lib/ai/gemini.ts`, which also falls back to other models when one is busy. | Google AI Studio model list. |
| `TAVILY_API_KEY` | Tavily web search, for "Research this lead" and the prep agent. | tavily.com, dashboard, API keys. The free plan has a monthly credit allowance. |
| `CRON_SECRET` | A shared secret that Vercel Cron sends as `Authorization: Bearer <secret>`; the cron routes refuse any other caller. | Make one up: 16 or more random letters and numbers. |

After changing a variable in Vercel, redeploy: running deployments keep the values they started with.

## 4. Set up the database

1. Create a Supabase project.
2. In the SQL editor, run every file in `supabase/migrations/` **in order** (`0001` to `0010`). Each is safe to run twice. Together they create the tables, the foreign keys and the row-level security policies.
3. Authentication settings (Supabase, Authentication):
   - **URL Configuration:** Site URL = your live address. Redirect URLs must include `https://<your-domain>/**`, `https://<project>.vercel.app/**` and `http://localhost:3000/**`. The app sends people back to `/scan` after sign-in and to `/reset-password` from the reset email.
   - **Providers:** Email is on. Google is optional: add the OAuth client ID and secret from Google Cloud, and add Supabase's callback URL to the Google client.
4. Load data:
   - **Projects** come from the app's own searches. Sign in and press **Scan all searches now** on the Morning Scan, or call the scheduled scan once with `curl -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/cron/daily`. Each search can add up to about 25 leads, so one full scan populates the lists, map and dashboards.
   - **Test-account activity (synthetic):** `supabase/seed/seed_activity.sql` gives one account a realistic pipeline: shortlisted, watched and dismissed leads, and outreach drafts. Create the account in the app, put its email on the line marked `EDIT`, and run the script in the SQL editor. Running it again wipes and recreates only that account's activity.

### Tables

| Table | One row is | Who can see it |
|---|---|---|
| `opportunities` | One project lead from a news story or public record, with its score and reasons. | Every signed-in person (shared). A lead added by hand is private to the person who added it. |
| `organizations` | One company or agency that owns projects. | Every signed-in person. |
| `lead_actions` | One person's stage (Spotted, Reviewing, Outreach, Pipeline), watch and dismiss choice for one lead. | Only that person. |
| `outreach_drafts` | One person's email draft for one lead. | Only that person. |
| `lead_contacts` | A person someone saved as a contact on a lead (name, role, company, LinkedIn link, note). | Only the person who saved it. |
| `lead_research` | One person's web research on a lead: the findings with their quotes, and what they accepted or dismissed. | Only that person. |
| `saved_views` | A named set of filters. | Only that person. |
| `user_settings` | One person's lead and outreach preferences. | Only that person. |
| `ai_usage` | The time of one AI request, for the daily limits. | Only that person. |
| `lead_events` | A trigger: a new lead, new coverage of a saved project, a stage change, a contractor named. | Every signed-in person. Written only with the service key. |
| `lead_insights` | An AI summary of a lead, prepared ahead of time. | Every signed-in person. Written only with the service key. |
| `lead_prep` | The prep agent's work on one lead: its steps, findings and drafted email. | Every signed-in person. Written only with the service key. |
| `job_runs` | One run of a scheduled job and what it did. | Every signed-in person. Written only with the service key. |

Every per-person table references `auth.users` with `ON DELETE CASCADE`, so deleting an account deletes that person's rows.

## 5. Deploy

### Vercel

1. Import the GitHub repository into Vercel. The framework is detected as Next.js, and `vercel.json` sets the build command and the cron jobs.
2. Add the environment variables from section 3 for Production (and Preview, if you use preview deployments).
3. Every push to `main` deploys automatically. Check the deployment is **Ready** before testing.

Scheduled jobs (`vercel.json`). On Vercel's Hobby plan each runs once a day, at some point within the hour shown (UTC):

| Path | Time (UTC) | What it does |
|---|---|---|
| `/api/cron/daily` | 11:00 | Runs every search and register, saves new leads and records triggers. |
| `/api/cron/insights` | 11:20 | Writes AI summaries for the best leads that do not have one. |
| `/api/cron/agent?slot=1..3` | 11:40, 13:00, 15:00 | The prep agent: checks for duplicates, researches the best new leads and drafts emails for review. At most 4 a day. It never sends anything. |

Each job records its result in `job_runs`. You can run one by hand with the `curl` command in section 4, using its path.

### Custom domain with Cloudflare

The domain is registered or managed in Cloudflare and points at Vercel:

1. In Vercel, open the project, then Settings, Domains, and add the domain (for example `epcmst.ca` and `www.epcmst.ca`). Vercel shows the DNS records it expects.
2. In Cloudflare, open the domain, then DNS, Records, and add them. Usually that is an `A` record for the bare domain pointing to Vercel's IP, and a `CNAME` for `www` pointing to `cname.vercel-dns.com`. Set the proxy status to **DNS only** (grey cloud) so Vercel can issue the HTTPS certificate.
3. Wait for Vercel to show the domain as valid, then add the new address to Supabase's Site URL and Redirect URLs (section 4).

## 6. API endpoints

Every route checks who is calling: a signed-in user's bearer token (checked with Supabase), or the `CRON_SECRET` for scheduled jobs.

| Method | Address | What it does | Who may call it |
|---|---|---|---|
| POST | `/api/discover` | Runs one search or register and saves the new leads. | Signed-in user |
| POST | `/api/research` | "Research this lead": web search plus AI reading; saves the findings for that user. 25 a day. | Signed-in user |
| POST | `/api/explain` | AI summary of one lead's record. 30 a day. | Signed-in user |
| POST | `/api/email` | AI outreach email draft. 20 a day. | Signed-in user |
| POST | `/api/agent/run` | Runs the prep agent once, now (shares the agent's daily cap). | Signed-in user |
| DELETE | `/api/leads/[id]` | Permanently deletes a lead the caller added by hand, with their stage, draft, contacts and research for it. Shared leads are refused (403). | Signed-in user, own hand-added leads only |
| GET | `/api/account/export` | Downloads everything stored about the caller, as JSON. | Signed-in user, own data only |
| DELETE | `/api/account` | Deletes the caller's account and data. Body: `{ "confirm": "DELETE" }`. | Signed-in user, own account only |
| GET | `/api/cron/daily` | Scheduled scan. | Vercel Cron (`CRON_SECRET`) |
| GET | `/api/cron/insights` | Scheduled AI summaries. | Vercel Cron (`CRON_SECRET`) |
| GET | `/api/cron/agent` | Scheduled prep agent. | Vercel Cron (`CRON_SECRET`) |

Removing a shared lead from a pipeline only clears that person's stage for it, so the lead stays for everyone else. Reading and changing a person's own pipeline, drafts, contacts, settings and saved views happens directly from the browser through Supabase, limited by row-level security.

## 7. Where the logic lives

| Folder or file | What is in it |
|---|---|
| `app/` | Pages: `/` (home), `/privacy`, `/login`, `/reset-password`, `/brief` (Today's brief), `/scan` and `/scan/[id]` (Morning Scan and a lead), `/shortlist` and `/shortlist/[id]` (Outreach Studio), `/pipeline`, `/map`, `/settings`, `/profile`. API routes are in `app/api/`. |
| `lib/leads/ingest.ts` | One scan of one source: fetch, validate, score, de-duplicate, save, and record triggers. Used by both the button and the scheduled scan. |
| `lib/leads/extract.ts`, `taxonomy.ts`, `schema.ts` | Turning a headline into a scored lead: location, company, signal type, value, keywords, and the reasons shown for the score. `schema.ts` (zod) is the gate a record must pass to be saved. |
| `lib/leads/official/` | One file per public register or permit feed. |
| `lib/related.ts`, `lib/leads/official/link.ts` | Spotting the same project under different headlines or registers. |
| `lib/research/run.ts` | "Research this lead": Tavily search, the Gemini prompt, and the checks that keep only findings whose quote appears word for word in the page they cite. |
| `lib/ai/` | Gemini calls (`gemini.ts`), the record summary (`explain.ts`), email drafting (`email.ts`), and the company facts the AI may claim (`claims.ts`). |
| `lib/agent/` | The prep agent. `judge.ts` holds its rules as plain code: which leads qualify, duplicate checks, who to write to, and when a draft is rejected. |
| `lib/store.tsx`, `lib/settings.tsx`, `lib/supabase/` | The browser's data layer and the database clients. `lib/supabase/service.ts` is the service-key client and must never be imported by a page or component. |
| `lib/limits.ts` | Daily per-person allowances for the AI features. |
| `scripts/` | Rule checks for the agent and the research text matching (`npm run check`). |

## 8. Known issues and next steps

- **Free AI plan speed.** Gemini's free tier is sometimes busy or slow. The app retries other models, gives research a time budget so it answers before the 60-second server limit, and retries with fewer, shorter pages when the AI is slow. A paid tier would remove most of these waits.
- **Duplicate projects are flagged, not merged.** Several headlines about one project become separate leads, linked by a "may be the same project" warning. The prep agent treats them as one.
- **Research findings are stored as JSON** in `lead_research`, so they cannot be searched across leads. Next step: a findings table with one row per finding.
- **`opportunities.title` and `full_title`** are the same for most rows. Keep only `full_title` and shorten it on screen.
- **One user role.** Everyone has the same abilities. A team version would add a manager role that can see the whole team's pipeline and assign leads.
- **Leaked-password protection** (checking new passwords against known breaches) is a Supabase setting available on paid plans only.
- **Coverage** is Alberta, BC, Saskatchewan, Manitoba and Ontario sources only. Other provinces need their own register code in `lib/leads/official/`.
