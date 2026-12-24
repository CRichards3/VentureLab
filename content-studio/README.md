# Content studio

Two faceless video channels, and the tools that make their films. Vertical, 1080 × 1920, 30 frames a second.

**Start with [`VIDEO_STUDIO_MORNING_BRIEFING.md`](VIDEO_STUDIO_MORNING_BRIEFING.md).**

| Read | For |
|---|---|
| [`docs/STUDIO.md`](docs/STUDIO.md) | Setting up a Mac, the commands, making a new film, tools and licences |
| [`docs/NARRATION.md`](docs/NARRATION.md) | Recording and adding your voice |
| [`docs/PUBLISHING_STRATEGY.md`](docs/PUBLISHING_STRATEGY.md) | Where, when and what to measure |
| [`docs/BACKLOG.md`](docs/BACKLOG.md) | 60 film ideas, in order |
| [`docs/CREATIVE_AUDIT.md`](docs/CREATIVE_AUDIT.md) | What was wrong with the first films and what changed |
| [`docs/CREATIVE_RESEARCH.md`](docs/CREATIVE_RESEARCH.md), `docs/facts/` | Research and sources |
| `episodes/<name>/` | Script, scene, sources and publishing text for one film |
| `workbook/` | The $9 break-even workbook, how it is built and its tests |

```bash
npm ci
npm run studio -- list
npm run studio -- all coffee
```

---

# The first films (kept as they were)

The five films below came first and use the older 2D renderer in `src/engine`. Both pilots have since been remade in `episodes/`.

A small code-based renderer for vertical (1080×1920, 30 fps) explainers. Every film is a pure function of time, so the preview and the export are identical.
All geometry, motion and type is original. No generative video, stock footage, music or synthetic voice.

## Films
| File | Concept | Length | What it is |
|---|---|---|---|
| `renders/scale-theory.mp4` | Scale Theory | 62 s | **Complete pilot**: "How big is a trillion?" |
| `renders/shop-math.mp4` | Business Decoded ("Shop Math") | 26 s | Style test: "How many coffees before the owner gets paid?" |
| `renders/borderline.mp4` | Borderline | 18 s | Style test: "Why is everyone in Canada down here?" |
| `renders/inside-toilet.mp4` | Inside Everything | 20 s | Style test: airplane toilet cutaway |
| `renders/marbles.mp4` | Simulation Lab | 30 s | Style test: 10,000 marbles; the final count is computed, not scripted |

Exports are **silent**. Each has a matching `.srt`, which is also the narration script with timings.

## Commands
```bash
npm ci
```
```bash
npm run dev
```
```bash
npm test
```
```bash
npm run build && npm run render -- scale-theory
```
Preview a film with `?film=shop-math` (ids: `scale-theory`, `shop-math`, `borderline`, `inside-toilet`, `marbles`). The marble film simulates for up to a minute before its first frame.

Render options: `--from 20 --to 32` (section), `--stills 1,4.5` (frames), `--workers 3`, `--crf 19`, `--out file.mp4`.

### Add your own narration
Read the `.srt` aloud, record it, then:
```bash
npm run render -- scale-theory --narration voice.wav --out renders/scale-theory-voiced.mp4
```
If your read runs longer or shorter, edit the cue times at the top of `src/films/scale-theory.ts`.

Rendering needs `ffmpeg` and Playwright with Chromium installed.

## Where the facts come from
- Trillion: `../channels/PILOT_FACTS.md`; arithmetic in `src/films/scale-facts.ts`, tested.
- Canada: Statistics Canada (66% within 100 km of the southern border; about 4% of territory). Natural Earth map data, public domain; prepared by `tools/prep_canada.py`. Our own geometry gives 4.8% of land for the strip, against the published "about 4%".
- Toilet: pressures from the standard atmosphere formula. The mechanism and the ~15,000 ft blower threshold come from patent and press search results. **Check before publishing.**
- Coffee: price is Toast's October 2026 median (vendor data). Every other cost is our assumption, and the film says so.
- Marbles: our simulation. Seed 7 gives 4,875 escaped.

## Break-even workbook
`break-even-workbook/break-even-workbook.xlsx` is the first non-ad revenue test in the 30-day plan. All results are live formulas. Rebuild it with `python3 break-even-workbook/build.py` (needs openpyxl). Open it in Excel, Numbers or Sheets; file previewers may show blank results because values calculate on opening.

## Not done
No narration or sound. Facts were checked through search results, not by opening the source pages. Nothing has been published.

## Licences
three.js (MIT). Fonts: Archivo, Martian Mono, Overpass, Barlow Semi Condensed, Courier Prime, Big Shoulders (OFL). `video-studio` (MIT) was inspected, not used: it is a Windows-first desktop app, and its marketplace styles have separate terms.
**Remotion was not used**: its licence has company-size conditions we could not open to confirm, and a plain canvas pipeline avoids the question.
