# done-deal-site

Marketing site for Done Deal (AI transaction coordination for Colorado real estate).
Next.js 16 (App Router), React 19, Tailwind 4, Supabase, Resend, Gemini, Telegram.
Sign-up, sign-in and billing live in the separate app at `app.done-deal.info`; this repo only links to it.

## Commands

```bash
npm run dev     # local dev server (http://localhost:3000)
npm run lint    # eslint
npx tsc --noEmit
npm run build   # production build (run one at a time)
npm run start   # serve the production build
./scripts/smoke-test.sh http://localhost:3000   # API smoke checks (see below)
```

## Environment variables

Put them in `.env.local` (git-ignored). Names only; never commit values.

| Name | Used by | Required | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `src/lib/supabase.ts` | yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `src/lib/supabase.ts` | yes | Server only; bypasses RLS |
| `RESEND_API_KEY` | `api/contact`, `api/beta/[slug]/signup` | yes for email | Contact notification and beta welcome email |
| `FROM_EMAIL` | `api/contact`, `api/beta/[slug]/signup` | no | Defaults to `Reme at Done Deal <reme@mail.leadspot.ai>` |
| `CONTACT_TO_EMAIL` | `api/contact` | no | Inbox for contact-form notifications; defaults to `support@leadspot.ai` |
| `TELEGRAM_BOT_TOKEN` | contact and signup routes | no | Telegram ping on new leads; skipped if unset |
| `TELEGRAM_CHAT_ID` | contact and signup routes | no | Paired with the token above |
| `GOOGLE_AI_API_KEY` | `api/remy-chat`, `api/voice-demo`, `scripts/regen-intro.mjs` | for Reme | Gemini chat and TTS; routes return 503 without it |
| `REMY_DAILY_LIMIT` | `api/remy-chat` | no | Global daily Gemini chat ceiling; default 1000 |
| `NEXT_PUBLIC_APP_URL` | `api/beta/[slug]/signup` | no | "Get Started" link in the welcome email; default `https://done-deal.co` |
| `NEXT_PUBLIC_SITE_URL` | `src/lib/site.ts` | no | Canonical site URL for metadata, robots, sitemap; default `https://done-deal.co` |
| `YOURCASTLE_FREE_DEAL_LIMIT` | `api/yourcastle/*` | no | Legacy Your Castle free-deal cap; default 20 |

## Routes

Pages
- `/` home (landing sections, pricing, ROI calculator, FAQ)
- `/contact` contact form, posts to `/api/contact`
- `/beta/[slug]` brokerage landing page driven by the `beta_brokerages` table (see `ADDING_BROKERAGES.md`)
- `/docs`, `/privacy`, `/terms`
- `/light` light-theme variant of the home page
- Redirects (`next.config.ts`): `/yourcastle` to `/beta/yourcastle`, `/exprealty` to `/beta/exprealty`, `/pricing` to `/#pricing`
- `robots.ts`, `sitemap.ts`, `opengraph-image.tsx`, `not-found.tsx`

API (all in `src/app/api`)
- `POST /api/contact` contact form: honeypot, 5/hr/IP, validation, Supabase insert, Resend email, Telegram
- `GET /api/beta/[slug]/count`, `POST /api/beta/[slug]/signup`: free-deal counter and signup (5/hr/IP)
- `POST /api/remy-chat`: Gemini chat + TTS (origin allowlist, 10/hr and 30/day per IP, daily ceiling)
- `POST /api/voice-demo`: Gemini TTS (origin allowlist, 10/hr/IP, text up to 500 chars)
- `GET /api/yourcastle/count`, `POST /api/yourcastle/signup`: legacy Your Castle event, only used by the
  unreachable `/yourcastle` page

Shared server helpers live in `src/lib`: `rate-limit.ts` (in-memory, per process), `validate.ts`,
`escape-html.ts`, `origin.ts`, `supabase.ts`.

## Database

SQL files are run by hand in the Supabase SQL editor; nothing applies them automatically.
- `src/app/beta/beta_migration.sql`, `src/app/contact/contact_submissions_migration.sql`: tables
- `src/app/beta/rls_migration.sql`: turns row level security on for the PII tables (not yet applied)

## Smoke test

`scripts/smoke-test.sh` sends only invalid or blocked requests by default, so it causes no inserts,
emails, Telegram pings or Gemini charges. `SMOKE_LIVE=1` adds the two side-effecting happy-path checks.
The rate limiter is in memory, so restart the dev server to reset its counters.

## Deploy

Deployed on Render (there is no `render.yaml` here, so the service's build and start commands live
in the Render dashboard; a standard Next.js service uses `npm run build` and `npm run start`). Set
the environment variables above on the Render service. The rate limiter is in memory, so its counters
reset on every deploy or restart and are not shared across instances.
