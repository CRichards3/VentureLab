# Specreel

> **This is the first version, kept as it was.** The rebuilt engine, app, portfolio and website are in [`specreel/`](../../specreel/README.md).

Vertical (1080 × 1920) product ads made from a seller's own photos and spec sheet. No generative video: the product pixels are the seller's, and every claim on screen is tied to a fact they typed or a note they signed. If a line says something the facts do not, the project is not "Ready to export".

Working prototype. No accounts, no payments, no server. The three products (Ostrel flask, Pellam lamp, Karsk pack) are invented.

## Run

```
npm ci
npm run dev        # http://localhost:5173
npm run build      # type check, dist/index.html, copy to ../../preview/product-video.html
npm test           # unit tests (vitest)
npm run smoke      # full workflow on the built file; needs `playwright` with Chromium available globally
npm run render -- fixtures/ostrel-flask.json renders/ostrel-flask.mp4
```

`dist/index.html` is one file and works from disk. `#/` is the landing page, `#/app` the studio.

`npm run render` needs a build, Playwright and `ffmpeg` with libx264. Options: `--fps 30 --crf 18 --workers 2 --width 1080 --draft`. It exits with an error if a claim is unsupported; `--draft` renders it with a DRAFT strip. It also writes a claim sheet CSV beside the MP4. Projects saved from the studio render the same way.

Other scripts: `npm run sheet -- fixture.json out.png` (contact sheet), `node scripts/make-fixtures.mjs` (rebuilds the samples), `node scripts/screens.cjs` (screenshots).

## Demo in two minutes

1. Open `#/app`. The flask sample loads. Press play.
2. Click the second scene and change `24 hours` to `36 hours`. The green button turns into "1 line to back up".
3. Click it. Link a fact, sign for the claim with a reason, or undo.
4. Look: switch between Poster, Datum and Set.
5. Export: save the MP4 and the claim sheet.
6. "Samples and new…", Start with my own product: add a photo, paste a spec sheet, build the storyboard.

Finished ads and contact sheets are in `renders/`.

## How it works

- `src/engine/render`: a pure function of (project, time) that draws to a canvas. Preview, browser export and command line share it.
- `src/engine/storyboard.ts`: fixed rules from facts to scenes. Eight scene types, two layouts each, six transitions.
- `src/engine/claims.ts`: reads numbers with units, number words, superlatives, comparisons and proof words ("clinically proven"), and looks for them in the linked facts. Editing a line cancels its confirmation; editing a fact re-opens the lines that used it.
- `src/engine/safe.ts`: text stays in a box clear of the TikTok and Reels interface.
- `src/ui/export.ts`: WebCodecs through mediabunny. It asks the browser which codecs it can encode, H.264 first, then VP9, VP8, AV1.

## Incomplete / mocked

- **No sound.** Exports are silent; add a track in the ad platform.
- **The checker reads words, not meaning.** English only. It does not know if a fact is true, can miss a claim phrased without numbers or listed words, and can flag harmless lines. It is not legal advice.
- **Never uploaded to an ad platform.** The MP4s match the usual format (H.264, 1080 × 1920, 30 fps) but TikTok, Meta and Amazon have not been tried.
- **Tested in one browser engine**, headless Chromium on Linux. Safari, Firefox and real phones are untested. The VP9, VP8 and AV1 paths and the "cannot encode" message were not exercised.
- **Not tried with real seller photos.** Samples are clean 3D renders, and the test upload is a drawn shape. Background clearing only handles one plain colour. Other photos are shown framed.
- **Safe-area numbers** come from published guides that disagree with each other (see RESEARCH.md).
- Browser exports are larger than command-line ones (flask: 11.3 MB against 3.8 MB).
- One project at a time is kept in the browser. Use "Save project file" for more.
- No bulk creation, catalogue import, Shopify connection, 1:1 or 16:9 formats, or team features.
- No accounts, billing or hosting. Nothing on the page pretends otherwise.

## Licences

| Package | Licence |
|---|---|
| react, react-dom, vite, vitest, @vitejs/plugin-react, vite-plugin-singlefile, type packages | MIT |
| typescript | Apache-2.0 |
| mediabunny | MPL-2.0 (used unmodified; changes to its files would have to be shared) |
| Archivo, Sofia Sans, Sofia Sans Extra Condensed, Familjen Grotesk, Outfit, Newsreader, Zilla Slab (via @fontsource) | OFL-1.1 |

Sample pictures are our own, rendered in Blender (GPL tool, not shipped) from the scripts in `assets-src/`. ffmpeg and Playwright are called as external tools and not bundled.
