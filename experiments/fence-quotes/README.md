# Postline

Two apps share one calculation engine:

- **Yard planner** (`dist/yard.html`): a fence supply yard puts it on its own website. Homeowners draw a fence and send the yard a parts list in its own SKUs. **This is the version being tested commercially.** Sales material is in `../../commercial-validation/postline/`.
- **Contractor tool** (`dist/index.html`): the earlier version, for writing proposals on site. Described from "Contractor tool" down.

## Yard planner

**On a Mac:** double-click `Start Postline.command`. It opens the planner in your browser. It needs Node 22 or newer from nodejs.org. If macOS blocks it the first time, right-click the file and choose Open.

**Or in Terminal:** `npm ci`, `npm run build`, `npm start`, then open http://localhost:4180.

**Without installing anything:** open `dist/yard.html`. Everything works, but requests and prices stay in that browser.

| Try | Where |
|---|---|
| Three invented yards, each with its own look, stock and rules | Start page |
| Draw a fence, add gates, save the list as PDF or CSV, send it | Any yard |
| Read requests, change prices, rules, colors and logo | "Yard desk" for that yard |
| See it inside a website, and copy the two lines that put it there | Yard desk, "Put it on your site" |

How quantities are worked out, with a job checked by hand: `CALCULATIONS.md`.

**What is real:** the drawing, the quantities, documents, price import, request desk and embed code. The server checks every request again and works out the numbers itself.

**What is not:**
- The three yards, their prices and their customers are invented and labeled as samples.
- **Nothing is emailed.** The server writes each request as a draft `.eml` file in `data/outbox/`.
- One password opens every yard's desk. Selling to more than one yard needs separate logins, a hosted server, backups and a privacy notice first.
- No live link to a till system, no payments, no stock levels, no address or satellite map.
- Tested in Chromium at laptop and phone sizes. Not tried in Safari, Firefox or on a real phone.

## Contractor tool

From site visit to a fence proposal ready to sign, on a phone, with no signal. For fence contractors running one to three crews.
Draw the line, get posts, materials and hours counted off it, set your margin, hand over a PDF.

"Postline" is a working name. Two web searches found no fence product or trademark using it. That is not a legal clearance.

### Run it

Open `dist/index.html` by double-clicking it. It is one file and works offline.

```
npm ci
npm run dev       # development server
npm test          # unit and property tests
npm run build     # typecheck, then both apps and the server's engine
npm run smoke     # drives both built apps in a browser; build first
npm run samples   # rebuilds the sample jobs and PDFs in fixtures/
```

`npm run smoke` needs `playwright` and a Chromium already available to Node (`require('playwright')`). It is deliberately not a dependency. The smoke test and `tests/unit/pdf.test.ts` read PDF wording with `pdftotext` (poppler); without it those checks are skipped, not passed.

## Two-minute demo

1. Landing page: drag a corner. Posts, materials and price change.
2. **Quote this fence in the demo**, or open **Sloped yard, double gate, tear-out** from the job list.
3. **Line**: open a side, change its length, slope, tear-out or gate. Or type a side: `24' 6"`, turn, Enter.
4. **Fence**: three options side by side.
5. **Price**: open *How was this worked out?* on any line. Switch margin to markup.
6. **Proposal**: download the customer PDF and the crew sheet. Copy the draft message.

Ready-made output is in `fixtures/`: three sample jobs, each as a job file, a proposal PDF and a crew PDF. `fixtures/sample-site-plan.png` is a drawing to try tracing on.

## How the numbers work

- **Posts**: each stretch between fixed posts (ends, corners, gate posts) is split into equal bays, rounded up, so no bay exceeds your maximum and there is no odd short bay at the end. A gate right beside a corner shares the corner post.
- **Slope**: lengths are taken as measured along the ground unless you say they came from a plan. Boards stand plumb, so they are counted on level distance. Stepped sections report the gap left under the low end.
- **Concrete**: hole volume minus the post, divided by bag yield, rounded up. Post depth is the greatest of 24 in, a third of the height, and the frost depth you enter.
- **Money**: whole cents. Margin is a share of price; markup is a share of cost. The app shows both.
- **Customer documents** are built from a separate object that has no cost fields, so a cost cannot be printed by accident. Tests check this object and the text of the finished PDFs.

## Code map

`src/engine` arithmetic with no UI. `src/yard` the yard planner. `server` its local server and embed script. `src/pdf` the two documents. `src/ui` screens. `tests/unit`, `tests/yard`, `tests/smoke.cjs`, `tests/smoke-yard.cjs`.

## Incomplete / mocked

- **All 80 prices, labor rates and hours are samples** we made up to land in a plausible range. No supplier feed.
- **No contractor has used or checked it.** Takeoff rules come from published rules of thumb and our own judgment. Have an estimator check them before a real bid.
- No engineering: wind load, soil, footing design and local code are not checked. Frost depth is typed in.
- No satellite map, address lookup, property lines or GPS measuring. You can trace a photo; there is no lens or perspective correction.
- Nothing is sent. No e-signature, payments, accounts, sync or team access.
- Jobs live in one browser's storage. Clearing site data deletes them unless exported. Large photos can fill it; the app says so.
- One slope per side. Curves must be drawn as short sides. No racked-panel limits for vinyl.
- Contract wording is a plain starting point, not legal advice. Some states regulate deposits and required notices.
- US units and dollars only. English only.
- On a small phone, a gate label and an obstacle symbol a few feet apart can overlap until you zoom in.
- Tested in Chromium only. Not tried on a real phone, in Safari or in Firefox.

## Licenses

In the shipped file: React and React DOM (MIT), jsPDF (MIT) with its helpers @babel/runtime, fflate, fast-png and iobuffer (MIT) and pako (MIT and Zlib), Sofia Sans Extra Condensed and Sofia Sans Semi Condensed via Fontsource (OFL-1.1). The yard planner adds Zilla Slab, Archivo, Big Shoulders and Public Sans (OFL-1.1).
Build and test only: Vite (MIT), @vitejs/plugin-react (MIT), vite-plugin-singlefile (MIT), Vitest (MIT), fast-check (MIT), TypeScript (Apache-2.0), @types packages (MIT).

One license in the build tools falls outside the project's MIT/ISC/BSD/Apache/OFL list: Lightning CSS (MPL-2.0), which Vite pulls in. It runs at build time and none of its code is in the shipped file.
