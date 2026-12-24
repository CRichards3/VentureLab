# Plainwater

Drafts the yearly water quality report (Consumer Confidence Report, CCR) for small US community water systems. Paste the lab results; it converts units, works out the averages, checks them, and builds a report with a plain summary page first.

**It drafts. The operator and the state drinking water office decide compliance.** See `VERIFY.md` before any real use.

## Run

```
npm ci
npm run dev        # development
npm run build      # one offline file: dist/index.html, copied to ../../preview/water-reports.html
npm test           # unit tests (vitest)
npm run verify     # rebuild VERIFY.md from the library
NODE_PATH=$(npm root -g) npm run smoke   # needs `playwright` and poppler (pdfinfo, pdftotext) available; run build first
```

Double-click `dist/index.html` to use it. No network, no account.

- `#/` landing page
- `#/app` your own report (kept in this browser)
- `#/app/larkmoor` sample with problems, `#/app/quarry-bend` clean sample (changes are not kept)

## Demo in two minutes

1. Open the landing page, then "Open this sample report".
2. Press "Change to µg/L" on the copper row. The copper result moves from 0.93 to 0.77 ppm.
3. Open "Total trihalomethanes" to see how each yearly average was worked out.
4. Point at any part of the report and press "Why is this here?".
5. Go to "Checks", then "Finish", and print or download.

## What is in here

- `src/engine/` units, import, calculations, checks, wording, report. No UI code.
- `src/engine/library.ts` 36 contaminants. Limits, goals, sources and health wording come from `rule.json`, or are tested against it.
- `rule-source/` the July 1, 2024 and July 1, 2025 editions of Subpart O, downloaded from eCFR. `python3 scripts/extract-rule.py` turns them into `src/engine/rule.json`.
- `fixtures/` two sample lab files (invented, numbers start ZZ). `fixtures/output/` sample reports as HTML and PDF.
- `screenshots/`

## Incomplete or mocked

- **The required wording is the rule's own text** (July 1, 2024 edition, which reports due July 1, 2027 follow). A named person still has to check each piece before a report can be marked final. No operator, regulator or lawyer has reviewed the app.
- Reports on 2027 data follow a later edition. The app uses its lead statement and lists what else has to be added by hand.
- Turbidity limits depend on the system, so the operator has to look them up. Other open points are in `VERIFY.md`.
- The PDF comes from the browser's print window. Chrome's output is tagged (checked). Safari and Firefox were not tested. The smoke test prints through Playwright, so the native print window itself was not exercised. No PDF/UA validator or screen reader was run.
- Not covered: beta emitters, asbestos, many pesticides and solvents, bromate, chlorite, chlorine dioxide, state-only limits, fifth-liter lead sampling, six-month updates for systems of 10,000 or more, multi-language reports.
- Excel files cannot be opened directly. Copy and paste from Excel works.
- Dates with slashes are read month first.
- No real lab file has been tried. The importer was tested on invented ones.
- Name: a web search for "Plainwater Report" returned no product. No trademark search was done.

## Licences

React, React DOM, Vite, Vitest, vite-plugin-singlefile, @vitejs/plugin-react: MIT. TypeScript: Apache-2.0. Overpass and Overpass Mono (via Fontsource): SIL Open Font License 1.1.
