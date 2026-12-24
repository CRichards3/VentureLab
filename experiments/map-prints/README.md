# Hachure

Turns a lake, a street, a mountain, a route or a trip into a print. Twenty drawings, twenty palettes, twelve sets of lettering, portrait, landscape or square, from 5 × 7 to 24 × 36 in. It runs on your own computer.

![A lake drawn whole](screenshots/app-lake.png)

## Start it on a Mac

**Easiest:** double-click `Start Hachure.command`. The first time it installs and builds, then your browser opens. If macOS refuses to open it, right-click the file and choose Open.

**Or in Terminal**, with Node 22 or newer:

```
npm ci && npm run build && npm start
```

Then open http://localhost:4173. Started this way it can draw **anywhere**.

**Without installing anything:** double-click `../../preview/map-prints.html`. It works offline with what is built in: six cities, two lakes, five pieces of ground.

## Make a print in a minute

1. **Place.** Type a lake or town, or paste coordinates or a map link. Drag the map, drag the mark.
2. **Words.** Title, second line, small note, date, coordinates. Each can be left off.
3. **Look** and **Paper.** Palette, border, size, which way round.
4. **File.** Check the numbers, then save a PDF, PNG or SVG. **Save design** keeps a small file you can open and print again.

**Street addresses:** there is no address search, because that needs an online lookup service. Find the address in any map, right-click it, copy the coordinates and paste them. That is exact.

## Fill orders

From the studio: **File → Make a batch**. From Terminal:

```
npm run make -- samples/orders.csv --out orders
```

It reads JSON (one order or a list) or a CSV. Each order gets a folder with the print files, a preview, `order.json` and the map data it used, so a reprint next year is the same print. Every file is opened again and measured, and the results go in `manifest.json`. If any order fails, the command says why and ends with an error.

| Column | Example | Notes |
|---|---|---|
| `id` | `1042` | Names the folder |
| `template` | `05-winnipesaukee` or `ripple` | A piece in `collection/designs/`, or a drawing |
| `at` | `43.6012, -71.4437` | Coordinates, a map link, or a town. Never a street address |
| `title`, `subtitle`, `note`, `date` | | Dates as `2026-03-14`. If you give any of them, the template's own words are all cleared |
| `size` | `18x24`, `24x18`, `A3`, `20x20` | Larger number first means landscape |
| `palette`, `type`, `frame`, `look` | `slate`, `letter`, `mat`, `lined` | By name or id |
| `marker`, `label` | `house`, `The dock` | dot, ring, heart, house, dock, canoe, cross, none |
| `km` | `6` | Width of the picture |
| `place 1` … `place 3`, `label 1`, `date 1` … | | For Throughline and Overlap |
| `route` | `run.gpx` | A file in the same folder |
| `bleed`, `marks`, `formats` | `1/8in`, `yes`, `png pdf` | Up to 6 mm of bleed. png, pdf, svg, jpg |

`--offline` uses only saved maps. `--preview 1400` sets the preview's long side. `--no-data` skips the saved map data.

## The collection

31 designs are in `collection/`: 26 pieces, and second versions of five. `npm run collection` makes everything again: previews (committed), print files (`collection/print-files/`: PDFs are committed, the large PNGs are not. To make one from a PDF: `pdftoppm -r 300 -png file.pdf name`, which includes the bleed) and `collection/catalog.json`. Add ids to do only some, or `--previews` to skip print files. The first run needs the internet.

## Where the maps come from, and a limit that matters

The page never goes online. The local server and the commands fetch map tiles, turn them into Hachure's own small files and keep them in `.cache/`. That folder grows (1.6 GB after the whole collection) and can be deleted at any time.

Overture publishes these tiles **for inspection, not for production use**, and removes each release after about 60 days. Fetching a map for a print you are making is one thing. Putting this server on the internet for the public is another: do not do that on these tiles. Host your own extract with the same layers and change one setting:

```
HACHURE_TILES="https://your-host/{release}/{theme}.pmtiles" HACHURE_RELEASE=2026-12 npm start
```

`HACHURE_DEM` does the same for elevation. The addresses live in one file, `src/build/source.ts`. A `file://` address works too.

The server listens on this computer only and refuses requests made under any other name.

## Use the engine from another page

```ts
import { renderPreview, neededData, showDesign } from './src/index';
const { design } = showDesign('ripple', { title: 'Our end of the lake' });
const { scene, checks } = await renderPreview(design, null, canvas, { width: 600 });
```

- `renderPreview(design, placeData, canvas, options)` draws into a canvas. `placeData` is what the server returns for a place, a list of them, or `null` when the place is built in.
- `neededData(design)` names the next map a design is missing, such as `lake:43.66500,-71.77500,3000`, or returns `null`.
- `options.fetchData(id)` fetches it on demand. The server answers `/api/lake?lat=43.665&lon=-71.775&radius=3000`, and the same for `place`, `buildings` and `terrain`.
- Also exported: `toPdf`, `toSvg`, `toPngBlob`, `printChecks`, `COMPS`, `PALETTES`, `TYPESETS`, `SIZES`, `FRAMES`, `moveTo`, `readPosition`, `searchCities`.

## The practice shop

`dist-shop/shop.html` is a complete shop to try, in one offline file: 12 products you can personalise, a basket, a rehearsal checkout, a proof to approve, real print files at the end, and a seller's desk with order files and reply templates. `npm run build:shop` makes it, and the local server shows it at `/shop.html`. `npm run smoke:shop` tests it.

It takes no payment, sends nothing and cannot look up an address. It is 13 MB, over the 6 MB we aim for, because it carries the map pieces for every product at every size. Its wording, prices and rooms come from `../../commercial-validation/hachure/`.

## Checks

```
npm test         # unit tests
npm run build    # type check, page, engine, shop, copy to ../../preview/map-prints.html
npm run smoke    # full run in a real browser, after a build
npm run checks   # every drawing × size × lettering; very slow. Add -- --ends for the smallest and largest only
```

`npm run smoke` needs `playwright` and its Chromium installed globally. It uses no network: the server part runs on saved maps in `tests/fixture`. `node tests/smoke.cjs --shots` also rewrites `screenshots/`.

## Incomplete / mocked

**Not built**
- No address search, payment, accounts or print ordering.
- PDFs are RGB. There is no CMYK, colour profile or PDF/X, so ask the print shop what it accepts.
- Your own GPX file is not remembered after a reload, and is not saved in a design. This is on purpose.

**Limits**
- **Nothing has been printed on real paper.** The checks cover pixels, trim, line width, lettering size and source detail, not how ink looks. Order a proof before selling.
- The map is only as good as its source. Small ponds, new houses, piers and footpaths can be missing or rough. Look at every order.
- Tints and lines in water follow the shore. They are not depths, and the print does not claim they are.
- Every way home and Blockwork need a dense street grid. In open country they look thin, and the studio says so.
- The built-in Rainier, Grand Canyon and Crater Lake grounds are coarser than fetched ones. The check flags them on the largest sheets.
- Building heights in Lamplight are guessed where the map has none.
- Titles need Latin letters. Others are flagged before export.
- Search knows 28,241 towns (2,000 people and up in the US, 20,000 elsewhere) and 141 lakes. Anywhere else, paste coordinates.
- Outlook stretches heights so ridges can be seen. The moon is right to about half a day.
- Tested in Chromium on Linux. The Mac start file was written for macOS but has not been run on one.

**Made up:** the marathon, the canyon day, the ridge day, and every name, date and family in the samples and the collection. The places are real.

## How it is built

Every drawing makes one list of shapes in millimetres. The screen, PDF, SVG and PNG are all drawn from that list, so they match. Text becomes outlines, so no print shop needs the fonts.

| Folder | What |
|---|---|
| `src/engine` | Geometry, type, colour, file writers |
| `src/compositions` | The drawings |
| `src/build` | Tiles to streets, blocks, lakes and ground (Node only) |
| `src/data` | Built-in maps, towns, lakes, file format |
| `src/order`, `src/node` | Reading orders, making and measuring files |
| `src/ui` | The studio |
| `scripts` | `serve`, `make`, `collection`, `bake` |
| `data-pipeline` | How the built-in data was made |

## Licences

- **Data:** see `DATA_LICENSES.md`. Read it before selling anything. The studio's **Fonts, map data and licences** panel also hands out the built-in map data.
- **Fonts (OFL 1.1, via Fontsource):** League Gothic, Barlow Condensed, Old Standard TT, Syne, Martian Mono, Archivo Black, Familjen Grotesk, Bevan, Jost, Cormorant Garamond, Pinyon Script, Bodoni Moda, IM Fell English, Instrument Serif, Instrument Sans, Big Shoulders Display.
- **In the page:** React, opentype.js and fflate (MIT); d3-geo, d3-contour, topojson-client and world-atlas (ISC).
- **Server and commands:** pmtiles, pbf and @mapbox/vector-tile (BSD 3-Clause); clipper2-ts (Boost 1.0); @napi-rs/canvas (MIT).
- **Build only:** Vite, Vitest, @vitejs/plugin-react, vite-plugin-singlefile, all-the-cities and the type packages (MIT); TypeScript (Apache 2.0). Vite brings in lightningcss, which is MPL 2.0 and is not part of the page.
