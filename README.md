# Venture Lab

Six working product prototypes, eight researched channel concepts, one pilot film and four style tests.

**Open `preview/index.html` in a browser.** It works offline and links to everything. Then read `MORNING_BRIEFING.md`.

Nothing here has been published, deployed, bought or sent to anyone. All customer data is invented.

## The films are not in Git
The eight finished MP4s (about 65 MB) are left out because they are large and can be made again. Everything else about them is here: source, timed scripts, posters and contact sheets. To get them:

- Unzip `venture-lab-videos.zip` in the top folder. Each file goes back to its place, and the homepage plays them. Or
- Make them again. This needs ffmpeg and Playwright with Chromium, and takes a while:

```bash
cd content-studio && npm ci && npm run build && npm run render -- scale-theory
```

Film names: `scale-theory`, `shop-math`, `borderline`, `inside-toilet`, `marbles`. The three adverts are made in `experiments/product-video`; its README has the command.

## What is where
| Folder | Contents |
|---|---|
| `preview/` | Homepage, all six prototypes as single files, and every document as a web page (`preview/docs/`) |
| `experiments/<product>/` | Source, tests, screenshots, `README.md`, `RESEARCH.md`, `BUSINESS.md` |
| `content-studio/` | Film renderer (the video production engine), timed scripts, break-even workbook |
| `channels/` | Eight briefs, ranking, platform rules, 30-day plan |
| `research/` | 24 scored ideas and the evidence log |
| `reports/` | What was tested and what was found |
| `shared/` | Build rules and the scripts below |

| Product | Folder |
|---|---|
| Plainwater, water-quality reports | `experiments/water-reports` |
| Postline, fence quotes | `experiments/fence-quotes` |
| Asfound, before-and-after inspections | `experiments/inspection-reports` |
| Hachure, map prints | `experiments/map-prints` |
| Backyard Studio, yard plans and bid packets | `experiments/backyard-studio` |
| Specreel, product videos | `experiments/product-video` |

## Run one from source
Needs Node 22 or newer. From the product's folder:

```bash
npm ci
```
```bash
npm run dev
```
```bash
npm test
```

`npm run build` makes a single offline HTML file and copies it to `preview/`. Commands are the same in every product and in `content-studio/`.

## Check everything
Unit tests and browser checks for all projects. Browser checks need Playwright with Chromium, and film export also needs ffmpeg.

```bash
bash shared/check_all.sh
```

If Playwright is missing:

```bash
npm install -g playwright && npx playwright install chromium
```

## Rebuild the homepage, documents and ZIP
Needs Python 3 with `markdown` and `pillow`. ffmpeg is used for film posters when the MP4s are present.

```bash
python3 shared/build_home.py && python3 shared/build_docs.py
```
```bash
bash shared/package.sh
```

## Continue with Claude Code
Open this folder, or pick this repository in a cloud session. `CLAUDE.md` holds the working rules, `PROGRESS.md` the state, `DECISIONS.md` the reasons, and the end of `MORNING_BRIEFING.md` the next steps.
