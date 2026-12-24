# Specreel Studio

Turns product photos and plain facts into a finished ad. It runs on your own computer. Nothing is uploaded.

## Start it on your Mac

You need **Node 22.18 or newer** ([nodejs.org](https://nodejs.org), the LTS installer) and **Chrome** or Safari 26. About 1 GB of free disk.

In Terminal:

```
cd path/to/specreel/studio
npm ci
npm run setup
npm run build
npm start
```

`npm run setup` downloads the cut-out models once (229 MB). A browser tab opens at `http://localhost:4600`. Press Control-C in Terminal to stop. Next time, only `npm start` is needed.

- **8 GB Mac?** The best model needs about 7 GB of memory while it cuts, so the studio picks the small one by itself. `npm run setup -- --light` skips the big download.
- **Setup failed?** The studio still works. Plain backgrounds are removed by colour, and the brush fixes the rest.

## Make an ad

1. **Photos.** Drop in two to six. The background comes off by itself. Zoom in on the edges and use the brush where it slipped.
2. **Details.** Name, price, points and measurements. Paste a description and it pulls out numbers for you to accept or refuse.
3. **Look.** Eight live previews of your product. Pick one, then the shape, length and colours.
4. **Scenes.** Change any line, reorder, hide, or place a pointer on the photo.
5. **Another version.** Gives a new arrangement. Step back to any earlier one.
6. **Check.** Lists lines that make a claim and have no source. Confirm photo rights. Save the sign-off sheet.
7. **Export.** MP4 in any shape, plus stills. Keep the tab in front while it works.

Work is kept in this browser. **Save project file** to keep it for good, or to open a customer's brief from the website.

**To try it first:** open a sample from the start screen. All fifteen portfolio pieces are there.

## Best quality: the command line

The app's own export is good for review. For files you deliver:

```
npm run render -- ../portfolio/brasslamp/project.json --out ~/Desktop/ads --formats 9:16,4:5 --samples 3 --stills 9 --silent-copy
npm run render -- ../portfolio/brasslamp/project.json --out ~/Desktop/ads --stills-only   # just the pictures, in seconds
```

Needs two extra free tools, installed once: `brew install ffmpeg` and `npm i -g playwright && npx playwright install chromium`. `--samples 3` adds motion blur. Other options: `--direction hearth`, `--seed 4`, `--duration 12`, `--scale 0.5` for a quick look, `--crf 19`, `--workers 2`.

## What it cannot do

- **Glass, chrome, fur and fine mesh** do not cut out cleanly.
- **One photo shows one side.** The camera drifts. It cannot turn the product round.
- **No people, hands or use** unless a photo shows it. No voice-over.
- **The claim check reads words, not truth.** English only. It is not legal advice.
- **Photos under about 1000 px** look soft in close shots. The app warns you.
- **English only on screen**, in left-to-right text.

## Not tested

- **A real Mac.** Built and tested in Chromium on Linux. macOS, Safari, Firefox and phones are untried.
- **AAC sound from the browser.** The test browser has no AAC encoder, so it wrote Opus and said so. Chrome and Safari on a Mac should write AAC. The app tells you which one you got. The command line always writes AAC.
- **Uploading to TikTok, Meta, Google or Amazon.** The files follow the usual format, but none was uploaded.
- **How the music sounds.** Its loudness was measured, about -16 LUFS on the one checked. Nobody has listened to it. Please do.

## For developers

```
npm run dev      live reload
npm test         unit tests
npm run build    type check and build
NODE_PATH=$(npm root -g) npm run smoke   whole workflow in a browser
```

| Folder | |
|---|---|
| `src/engine` | Turns a project and a time into a frame. No clock and no random numbers, so previews and renders match |
| `src/engine/directions` | One file for each direction |
| `src/ui` | The app |
| `server/api.mjs` | Local cut-out service and samples |
| `scripts` | Setup, server, renderer, contact sheets, layout stress test |

**A new direction:** copy a file in `directions`, add it to `meta.ts` and `index.ts`, then run `node scripts/stress.mjs`, which tries long names, missing facts and every shape.
