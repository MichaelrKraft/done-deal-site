# NightAgent report validation: done-deal-site, 2026-12-03

Report: `NIGHTAGENT_REPORT.md` (H1 dated 2026-12-03, tonight's run, not stale). Base `7d84417` (= `origin/master` after `git fetch`). Branch `nightagent/2026-12-03`. Validated by the lead agent, read-only.

## Claims

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | 15 commits on `nightagent/2026-12-03` (3 feature, 7 bug, 5 test) | CONFIRMED | `git rev-list --count 7d84417..HEAD` → 15; every SHA reports `on_branch=1` |
| 2 | Not pushed | CONFIRMED | `git ls-remote --heads origin nightagent/2026-12-03` → empty; `origin/master` still `7d84417` |
| 3 | `4ff4f71` fixes Pricing link in Navbar and Footer | CONFIRMED | files: Footer.tsx, Navbar.tsx; hunk `+ <Link href="/#pricing"` |
| 4 | `d82c24d` adds /docs (page, Toc, Section, Callout, 13 sections, shared lib data) | CONFIRMED | file list matches; lead re-check: dev server `/docs` 200, 13/13 section ids |
| 5 | Shared-data extraction left homepage copy unchanged | CONFIRMED | lead script: 134 quoted strings from old FAQ/Pricing/TCNotepad, 0 missing in new files |
| 6 | `e41a7d0` appends review to tasks/todo.md | CONFIRMED | `docs(todo): review for /docs sprint`, tasks/todo.md only |
| 7 | `888ccde` DotGrid lint fix without disabling the rule | CONFIRMED | DotGrid.tsx only; `npx eslint` exit 0 |
| 8 | `03e387a` body cap, quote escaping, Resend error logging, contact page errors | CONFIRMED | hunks: `readJsonObject(request, MAX_BODY_BYTES)`, `&quot;` / `&#39;` replaces; Resend failure logged and response stays 200 after insert (route lines 79-100, 142) |
| 9 | Row 12: `sendTelegramNotification` in `src/lib/telegram.ts` introduced in `883060e` | PARTIAL | the file was added in `03e387a` (`git log --diff-filter=A -- src/lib/telegram.ts` → `03e387a`); `883060e` uses it (2 added call lines). The behavior claimed (try/catch, `AbortSignal.timeout`) is real. Attribution only |
| 10 | `883060e` escapes welcome-email names, checks count error, adds 30/h limit | CONFIRMED | hunks: `escapeHtml(rawFirstName)`, `if (countError \|\| count === null)`, `checkRateLimit('beta-signup', …)` |
| 11 | `aaa731a` signup forms and counters handle failures | CONFIRMED | files BetaHero/BetaSignup/YourCastleHero/YourCastleSignup |
| 12 | `c27f2da` voice-demo guards; allowlist moved unchanged; remy-chat body cap | CONFIRMED | `src/lib/origin.ts` set identical to removed remy-chat set; `MAX_TEXT = 500`, `GEMINI_TIMEOUT_MS = 20_000`, `checkRateLimit('voice-demo', …, 10, 1h)` |
| 13 | `a685647` VoiceDemo audio recovery | CONFIRMED | VoiceDemo.tsx only |
| 14 | `161e955` Testimonials use next/image | CONFIRMED | `+import Image from 'next/image'` |
| 15 | `a5d621e` adds vitest ^4.1.12 + `test` script | CONFIRMED | package.json diff exactly those two lines |
| 16 | postcss 8.5.6 → 8.5.34 side effect | CONFIRMED | lockfile before/after |
| 17 | 17 test files, 254 tests, all passing | CONFIRMED | lead re-ran `npm test`: `Test Files 17 passed (17)`, `Tests 254 passed (254)` |
| 18 | tsc and eslint clean | CONFIRMED | lead re-ran: tsc exit 0, eslint exit 0 |
| 19 | Lockfile accepted without `--legacy-peer-deps` | CONFIRMED | lead ran `npm ci --dry-run` → exit 0 |
| 20 | Tailwind on new postcss unchecked | Now checked by the lead | `next dev -p 3459`: `/`, `/docs`, `/contact`, `/yourcastle` 200; CSS chunk 62 KB with Tailwind utilities |
| 21 | Footer Privacy/Terms are `href="#"` | CONFIRMED | Footer.tsx:69,74 |
| 22 | MeetRemy not rendered anywhere | CONFIRMED | no `src/app` file imports it; removed from pages in `e02b897` (2026-05-08, light-theme switch) |

## What actually changed (from the diff)
- New `/docs` route and `src/components/docs/*`; FAQ, pricing and TC checklist moved to `src/lib/{faqs,pricing,tc-checklist}.ts`; Navbar gains Docs; Pricing link `/#pricing` in Navbar and Footer; reduced-motion CSS.
- New shared helpers `src/lib/{request-body,escape-html,validate,telegram,api-client,origin}.ts`; contact, beta signup/count, yourcastle signup/count, voice-demo and remy-chat routes hardened.
- Client error handling in contact page, signup forms, counters, VoiceDemo; DotGrid and Testimonials lint fixes.
- vitest runner, `tests/` (17 files), no-network guard; lockfile adds vitest tree and bumps postcss/nanoid/source-map-js/tinyglobby patches.

**Summary: 21 of 22 claims CONFIRMED, 1 PARTIAL (commit attribution of the Telegram helper only). Nothing NOT FOUND or CONTRADICTED. All work is LOCAL ONLY on an unpushed branch.**
