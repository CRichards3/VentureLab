# Hachure

Turns a route, a place, a peak or a trip into a print. There are nine drawings, eight palettes, five type sets and six paper sizes. It runs in the browser, offline, from one HTML file.

**Just look at it:** double-click `dist/index.html`, or `../../preview/map-prints.html`.

![Landing page](screenshots/landing-desktop-1440.png)

## Demo in two minutes

1. Open the file and choose **Open the drawers**.
2. In **Curtain**, choose **Use my GPX file**, or keep the made-up marathon. Turn it by dragging.
3. Open **All nine** to see the same words and colours in every drawing.
4. Pick a size, look at **On paper**, then save a PDF, SVG or PNG.

Finished prints are in `samples/prints/`. Sample GPX files are in `samples/`; all three are invented.

## Run it

Needs Node 22 (the version used here).

```
npm ci
npm run dev      # local server
npm test         # unit tests
npm run build    # type check, dist/index.html, copy to ../../preview/map-prints.html
npm run smoke    # full run in a real browser, after a build
```

`npm run smoke` needs `playwright` and its Chromium to be available globally. `node tests/smoke.cjs --shots` also rewrites `screenshots/`. `node scripts/render.mjs OUT_DIR all 18x24 - pdf` makes prints without a browser.

## The drawings

| Drawing | Needs | Works for |
|---|---|---|
| Curtain, Kilometres | A route | Anywhere |
| Strata, Hachure | Terrain | Mount Rainier, Grand Canyon, Crater Lake |
| Blockwork, Night flight, Lettered, Overlap | Streets | Amsterdam, Barcelona, New York, Paris, San Francisco, Savannah |
| One line | Two or more cities | 5,721 cities worldwide |

## Incomplete / mocked

**Not built**
- No shop, payment, accounts or print ordering.
- No address search. Places outside the list above are not available, and there is no way to add one from the page.
- Portrait only.
- PDFs are RGB. There is no CMYK, colour profile or PDF/X, so ask the print shop what it accepts.
- Your own GPX file is not remembered after a reload. This is on purpose.
- The page does not link to a download of the ODbL data. Add that before publishing (`DATA_LICENSES.md`).

**Limits**
- Nothing has been printed on real paper. The print check covers line width, lettering size and trim, not how ink looks.
- In Hachure the title box moves to the top when a route runs under it. The print check does not test for overlap, so look before you print.
- Titles need Latin letters. Others are flagged before export.
- Moon phase is right to about half a day.
- Distances in One line are straight lines over the globe, city to city.
- Overlap uses the six cities, and the spots inside them cannot be moved.
- The preview can pause for up to about 2 seconds on heavy drawings.
- Tested in Chromium only.

**Made up:** the marathon, the canyon day, the ridge day, and the names and dates in the example prints.

## How it is built

Every drawing makes one list of shapes in millimetres. The screen, PDF, SVG and PNG are all drawn from that list, so they match. Text becomes outlines, so no print shop needs the fonts. PNGs are written in strips to keep memory down.

`src/engine` geometry and file writers, `src/compositions` drawings, `src/ui` page, `data-pipeline` the Python that made the map data, `tests` unit and browser tests.

## Licences

- **Data:** see `DATA_LICENSES.md`. The street files are ODbL 1.0.
- **Fonts (OFL 1.1, via Fontsource):** League Gothic, Barlow Condensed, Old Standard TT, Syne, Martian Mono, Archivo Black, Familjen Grotesk, Alfa Slab One.
- **In the page:** React, opentype.js and fflate (MIT); d3-geo, d3-contour, topojson-client and world-atlas (ISC).
- **Build only:** Vite, Vitest, @vitejs/plugin-react, vite-plugin-singlefile and the type packages (MIT); TypeScript (Apache 2.0). Vite brings in lightningcss, which is MPL 2.0 and is not part of the page.
