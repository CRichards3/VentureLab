# Progress log

## 2026-12-24 (UTC)
- [x] Environment check. Node 22, Python 3.13, ffmpeg, Chromium, npm, PyPI, GitHub, AWS open data reachable.
- [x] Phase 1: 24 ideas scored, evidence log, summary (`research/`)
- [x] Phase 3/4: eight channel briefs, ranking, policies, 30-day plan (`channels/`)
- [x] Pilot film and four style tests (`content-studio/renders/`)
- [x] Break-even workbook (`content-studio/break-even-workbook/`)
- [x] Plainwater, Postline, Asfound, Backyard Studio, Specreel: built and checked again independently
- [x] Hachure: built and checked again independently
- [x] Preview homepage, web copies of all documents, QA report, briefing
- [x] ZIP built, unpacked in a clean folder, installed and tested
- [ ] Narration on the pilot film (needs your voice)
- [x] Water limits and required wording checked against the rule text; YouTube, TikTok, Federal Reserve and RentCheck facts read on the page
- [ ] Does EPA's free report tool cover the 2027 rule? Needs a person with a browser: https://sdwis.epa.gov/ccriwriter
- [ ] Six Reddit threads (Reddit cannot be added to the cloud environment)
- [ ] Optional overflow experiments: not started

A usage limit stopped four builds partway. All were resumed and finished. Next steps are in section 7 of `MORNING_BRIEFING.md`.

## Blockers
- Reddit cannot be allowed in the cloud environment. Paste the threads' text if they matter.
- sdwis.epa.gov and cdc.gov refuse automated visits. Instagram's help pages load without their text.
- support.tiktok.com, remotion.dev, overpass-api.de and naturalearthdata.com were never allowed. Nothing in progress needs them.

## 2026-12-24, second session: commercial validation of Postline and Hachure
Branch `claude/focused-dirac-8hrfna`. Read `STARTUP_VALIDATION_MORNING_BRIEFING.md`.
- [x] Postline: planner for supply yards, local server, checked calculations, research, 37 prospects, sales kit
- [x] Hachure: any-place studio, batch orders, 31 finished artworks, practice shop, 12 listings, licensing
- [x] Comparison of the two, and a read-only second look at the other experiments (`commercial-validation/COMPARISON.md`)
- [x] Two ZIPs, made by `commercial-validation/package.sh`. Listing pictures and print-ready PDFs are in git too. The 300 dpi PNGs are only in the ZIP
- [ ] Answer `OPEN_QUESTIONS.md` (yours to do)
- [ ] Talk to ten fence yards (yours to do)
- [ ] Print one piece and photograph it (yours to do)
- [ ] Ask a lawyer about the 2015 fence-estimating patent application and about selling SVG files
- [ ] Shared `preview/` homepage and web documents not rebuilt, because other sessions use them. Run `python3 shared/build_home.py && python3 shared/build_docs.py` after merging
