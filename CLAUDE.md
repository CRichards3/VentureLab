# Venture Lab working rules

Read `MORNING_BRIEFING.md`, then `PROGRESS.md`. Reasons for past choices are in `DECISIONS.md`.

## Never without the owner's explicit approval
- Buy anything, create accounts, send messages, publish or upload content, or deploy.
- Take payments or collect real customer data.

## Honesty
- Never invent research, revenue, reviews, screenshots or test results.
- Overnight research read search results, not the pages. Keep the "search only" label until someone opens the source.
- Mark assumptions as assumptions. Prices in the prototypes are samples.
- Do not imitate real voices or copy another creator's design. Label AI-made realistic content where a platform asks.

## Code
- Each prototype is self-contained: Vite, TypeScript, one offline `dist/index.html`, copied to `preview/<slug>.html`. No network calls at run time.
- Versions are pinned exactly. Use `npm ci`.
- `shared/BUILD_SPEC.md` is the quality bar (accessibility, 390 px layout, docs, tests).
- After a change: `npm test`, `npm run build`, `npm run smoke`, then look at the screens yourself.
- Films are pure functions of time. Never use wall-clock time or `Math.random()` in `content-studio/src/films`.
- Playwright is expected globally. Pass `--trace off` to any Playwright test runner.

## Finishing
Run `bash shared/check_all.sh`, rebuild home and docs, run `bash shared/package.sh`, update `PROGRESS.md`.
