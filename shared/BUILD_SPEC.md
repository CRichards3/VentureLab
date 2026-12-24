# Shared build spec (all five prototypes)

**Stack**: Vite + TypeScript (React allowed if the UI is stateful), `vite-plugin-singlefile`, `base: './'`, vitest, Playwright smoke test.
Exact-pinned versions + `package-lock.json`. `npm run dev | build | test | smoke`.

**Single-file rule**: `npm run build` must output ONE self-contained `dist/index.html` that works by double-clicking it (`file://`),
offline, with fonts and demo data inlined. Hash routing: `#/` = landing page, `#/app` (or similar) = the working tool.
After a successful build copy it to `/home/user/venture-lab/preview/<slug>.html`. Aim < 6 MB.

**Fonts**: `@fontsource*` packages under OFL only. **Dependencies**: MIT/ISC/BSD/Apache/OFL; list licences in README. No runtime network calls, no analytics.

**Browser**: Chromium is preinstalled. `require('playwright')` resolves globally from any directory; do not add Playwright as an
install-time browser download and never run `playwright install`. Smoke tests: a plain node script (`tests/smoke.cjs`) which opens the built
`file://.../dist/index.html`, runs the whole core workflow, asserts on real output, and fails on any console error.
Run it in README as needing `playwright` available.

**Every product directory contains**: README.md (install/run/test/demo, licences, **Incomplete / mocked** list), RESEARCH.md, BUSINESS.md, fixtures/demo data,
tests, `screenshots/` (landing desktop 1440 + mobile 390, app desktop + mobile, main output).

**Honesty**
- No invented testimonials, customer counts, logos, reviews, "trusted by", or fake revenue. Demo data is labelled as sample data.
- Landing pages must not suggest payment/accounts work. Prices shown only as "planned pricing" or not at all. CTA = open the working demo.
- RESEARCH.md: we can only read web *search results*, not most pages. Say so. Mark each claim: `[vendor]`, `[third-party]`, `[competitor-authored]`, `[estimate]`,
  with URL and access date 2026-12-24. Conflicting numbers are reported as conflicting. Never invent a source.
- BUSINESS.md: every number is sourced or labelled as an assumption; include counter-arguments and a kill criterion; include a <$100 validation
  experiment (hypothesis, steps, landing-page test, 8–10 interview questions, one DRAFT outreach message marked "not sent", pass/fail threshold).

**Design**: must look like a specific product for a specific person, not a template. No: purple/blue gradients, cream+terracotta+serif look, emoji as icons,
three identical icon cards in a row, tiny letterspaced eyebrow above every heading, pill badges everywhere, glassmorphism, fake browser chrome, stat strips.
Lead with the actual product output. Write plain, specific copy. Real empty, error and loading states. WCAG AA contrast, visible focus, 44px touch targets on mobile,
labels on all inputs, keyboard path for the core task, `prefers-reduced-motion`. No horizontal scroll at 390px.

**Definition of finished**: you have looked at your own screenshots with the Read tool, at desktop and mobile, fixed what looked wrong, and looked again.
Unit tests, build, and smoke all pass and you ran them. Do not report anything as working that you did not see work.

**Boundaries**: write only inside your own product directory and your one preview file. Do not git commit (the lead does). Don't touch other directories.
Do not ask the user anything and do not trigger permission prompts or environment changes; the user is asleep. If a host is blocked, use a substitute and note it.
Do not spawn further agents. Kill only servers you started.
