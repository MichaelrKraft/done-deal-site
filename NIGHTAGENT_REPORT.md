# NightAgent Report — done-deal-site (2026-11-29)

## Summary
Mounted the Reme chatbot section and the FAQ on the home page, fixed the footer login link, added SEO basics (`robots.ts`, `sitemap.ts`, `metadataBase`, canonical), and fixed the one lint error. Skipped `/docs`, Testimonials and pricing consolidation on purpose (see below).

## Features Completed
- `MeetRemy` and `FAQ` now render on `/` (between FeatureCards and FinalCTA), so `/api/remy-chat` is reachable.
- `src/app/robots.ts`, `src/app/sitemap.ts` (/, /contact, /yourcastle), `metadataBase` + canonical in `layout.tsx`. Domain `https://done-deal.co` is taken from existing code in `remy-chat/route.ts`; I did not verify that this site is served there.

## Bugs Fixed
- Footer "Login" pointed to appointwise; now `https://app.done-deal.info/login` (same as Navbar).
- Lint error in `DotGrid.tsx` (`draw` referenced itself before declaration): named function expression `frame`. Behavior unchanged.

## Needs Owner Decision
- **Testimonials not mounted.** The 10 quotes use invented names/companies and randomuser.me stock photos. Showing them as real is a trust/legal risk. Replace with real ones first.
- **Price conflict:** FAQ says human TC "$300–$500"; Pricing and Comparison say "$400+". Pricing is off-limits tonight, so I changed nothing.
- **`/docs` sprint not built.** The queued plan assumes a "$59/mo AI TC add-on" that appears nowhere on the site (site shows $197/deal, $997/yr, $2,500/yr). Building it would either repeat an unverified price or contradict Pricing. Also large and mostly placeholder copy.
- **Privacy Policy / Terms** links are still `href="#"`. No legal text exists; I did not invent any.
- Pricing section is a home-page section only; all plans list identical features.

## Tests Added
0. The repo has no test runner and no `npm test` script (it errors "missing script"). Adding a framework was out of scope.

## Quality gates (run)
- `npx tsc --noEmit`: no errors (exit 0).
- `npm run lint`: 0 errors, 2 warnings (an unused `err` var, `<img>` in Testimonials; pre-existing).
- `npm test`: not available (no script).
- No build run (per instructions); the new pages were not viewed in a browser.

## Launchability Score
64/100 (judgment, not measured).

## Tomorrow's Top 3
1. Provide real testimonials, then mount `Testimonials`; decide the TC cost figure ($300–$500 vs $400+).
2. Supply Privacy/Terms text and confirm the production domain for sitemap/canonical.
3. Confirm the real pricing/add-on model, then build `/docs`; add a test runner.

## Blockers
None technical; the items above need owner input.
