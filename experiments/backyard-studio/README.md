# Backyard Studio

Will it fit, what will it cost, and a scope packet that makes contractor bids comparable. A single-file browser tool for a homeowner about to ask for bids on a patio, fire pit, planting and outdoor furniture.

## Try it

Open `dist/index.html` (or `../../preview/backyard-studio.html`) in a browser. No server or internet needed.

Five-minute demo:

1. On the landing page, drag the fire pit toward the house. The measured distance, path and cost change, and a warning appears.
2. **Open the sample yard.** Drag the table toward the wall and watch the chair check.
3. **Yard** > type your own measurements > **Give me a starting layout** > **Open all three**.
4. **Compare** the options, then **Packet** > **Save contractor PDF** (no prices or budget in it) and **Your copy** (cost ranges and a comparison sheet).
5. **Bids** > load the made-up bids. The lowest price on paper is not the lowest once blank lines are filled in.

Keyboard: Tab to a piece, arrows nudge 3 in., Shift+arrows 1 ft, R turns, Delete removes, Ctrl+Z undoes.

## Develop

```
npm ci
npm run dev
npm test          # unit tests: geometry, quantities, costs, clearances, routes, layouts, bids, PDF
npm run build     # type-check, writes dist/index.html, copies it to ../../preview/
npm run smoke     # drives the built file in Chromium through the whole workflow
node tests/shots.cjs   # retakes screenshots/ and the sample files in fixtures/
```

`smoke` and `shots` need `playwright` and a Chromium that Node can resolve. It is not listed as a dependency on purpose. `shots` also uses `pdftoppm` (poppler) to rasterise the packet.

## Where things are

- `src/engine/` pure logic, no DOM: geometry, net areas, take-off, costs, walking routes, checks, layout generator, bid levelling, save format.
- `src/draw/` one drawing routine shared by screen, SVG, PNG and PDF. `src/pdf/` the packet pages.
- `src/ui/` the React screens.
- `fixtures/` sample yard file, sample packet PDF, sample plan (SVG, PNG), synthetic reference picture.
- `screenshots/` every screen at 1440 and 390 px, plus `output-packet-1..6.png`.

## Incomplete / mocked

- **The sample yard and the three sample bids are made up.** They are labelled that way in the app.
- **Prices.** Paving and built-in fire pit ranges come from search-result snippets of US cost guides that disagree with each other. Planting, edging, sod, trees, pergola, portable fire pit and all furniture are our placeholders with no source. Every "likely" paving figure is our pick within the range. No regional adjustment.
- **Clearances are not a code review.** The 25 ft and 15 ft wood-fire distances come from the model fire code as quoted in search results. The 10 ft gas distance and the 10 ft overhead distance are our own starting points. All are editable.
- **Yard shape.** Rectangular yards with one straight house wall and one back door. No L-shapes, side yards, slopes, steps, retaining walls or drainage design. Slope and water are text notes only.
- **Walking routes** are found on a grid, so the reported pinch width is approximate.
- **Moving the fire circle in the planner does not redraw the path to it.** It does on the landing page.
- **Low and high totals** add up every low and every high price, so the range is wider than a real one.
- **Plants** are a count per square foot, not a planting list. The gas run is a straight line.
- **Photo** is a reference pinned beside the plan. It is not measured or traced, and it is not saved into the plan file.
- **Storage** is this browser only. No accounts, sync, sharing link, payment or email. Clearing browser data deletes plans that were not saved to a file.
- Letter paper, US units and US prices only.
- Tested in Chromium only. Not tried in Safari, Firefox or on a physical phone, and not tested with a screen reader.
- **No contractor or homeowner has seen it.** Whether a contractor will fill in the form is unknown.

## Licenses

The product code has no open license (`UNLICENSED`). Bundled at run time: react, react-dom, scheduler, pdf-lib, @pdf-lib/fontkit, @pdf-lib/standard-fonts, @pdf-lib/upng (MIT); pako (MIT and Zlib); tslib (0BSD); National Park and Share Tech Mono fonts via Fontsource (OFL-1.1). Build tools: vite, vitest, @vitejs/plugin-react, vite-plugin-singlefile (MIT); typescript (Apache-2.0).
