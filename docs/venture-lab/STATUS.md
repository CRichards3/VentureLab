# Venture Lab review board

**Third review · 2026-12-25 06:23 UTC** · [Prior review](https://github.com/CRichards3/VentureLab/blob/8d50b69306025d3a9644016b1e747377f3d5aa6b/docs/venture-lab/STATUS.md) · Manager branch `codex/venture-manager` · [main base](https://github.com/CRichards3/VentureLab/commit/9a3eb9b1616ba7887fb915c6b57c514789928d81) `9a3eb9b` for all three.

Each owner is an existing Claude Code session. All three branches have delivered briefings and review artifacts. Only Video Studio advanced since the last review (nine commits). Git cannot confirm session termination or files delivered outside Git. No open PRs at review.

| ID | Owner | Branch | Reviewed | Expected report |
|---|---|---|---|---|
| VL-01 | Video Studio | `claude/vigilant-dirac-4vhau9` | `3fe0c48` | `VIDEO_STUDIO_MORNING_BRIEFING.md` |
| VL-02 | Specreel | `claude/awesome-ptolemy-benje4` | `3b93a3e` | `SPECREEL_MORNING_BRIEFING.md` |
| VL-03 | Startup Validation | `claude/focused-dirac-8hrfna` | `fcdf2f3` | `STARTUP_VALIDATION_MORNING_BRIEFING.md` |

## Decision and next checkpoint

**Validate Postline before building more.** No verified paying customers or interviews. Start with three short yard interviews after outreach approval. Cap the first round at 90 minutes of owner time. Verify the contact and current quoting process first. Ask about eligible requests last week, minutes spent on the last quote, rework, free alternatives and willingness to compare five past jobs.

The [pilot](https://github.com/CRichards3/VentureLab/blob/fcdf2f31e75ea4c8d2d9e886f178b8c1e77b5295/commercial-validation/postline/sales/PILOT_PROPOSAL.md) costs $500 refundable setup plus $149/month. With setup retained, $40/hour labor and 52 weeks, saving 13.2 minutes per eligible request covers year one at five requests/week, or 6.6 minutes at ten. Assumptions only. Continue toward ten interviews if one yard shows plausible savings and agrees to a comparison. Require two paid pilots before expanding. Track sales, onboarding and support time. Keep Plainwater, Asfound and Backyard Studio parked.

## Branch decisions

### VL-03 · [Startup Validation](https://github.com/CRichards3/VentureLab/blob/fcdf2f31e75ea4c8d2d9e886f178b8c1e77b5295/STARTUP_VALIDATION_MORNING_BRIEFING.md) · unchanged

Scope covers `commercial-validation/`, `experiments/{fence-quotes,map-prints}/`, their generated previews, report and open questions.

- **Postline is suitable for demos with invented data.** No change to the estimator since `317e9bc`. Three yards and 37 prospect sites. [Pool gates still double-count hinges](https://github.com/CRichards3/VentureLab/blob/fcdf2f31e75ea4c8d2d9e886f178b8c1e77b5295/experiments/fence-quotes/src/engine/takeoff.ts#L194-L197). A local manager fix based on `fcdf2f3` removes the $21.99 extra set per leaf in Two Wells. The yard build and 170 tests passed. Its HTML matches the prior build that passed 42 browser checks over localhost. Before integration, port the fix, check single and double gates in both modes, verify PDF/CSV and rebuild previews. Hold real quotes until a professional checks counts. Shared login and draft-only email remain.
- **Hachure builds again.** Verified 31 PDFs (26 designs and five variants) with expected dimensions and bleed, 120 images for 12 listing drafts, and a new 5400×7200 PNG at 300 dpi. Previous compile errors resolved. Independent run passed 511 of 513 tests. Both timeouts passed separately with an extended timeout. The full PNG bundle remains unverified.
- Hold listings. The drafts promise PDFs while the [catalog](https://github.com/CRichards3/VentureLab/blob/fcdf2f31e75ea4c8d2d9e886f178b8c1e77b5295/experiments/map-prints/collection/catalog.json) reserves vector files for internal use pending review. Align the offer around attributed PNGs, verify the extract offer including buildings, address inspection-only tiles and check one physical proof before selling.

### VL-02 · [Specreel](https://github.com/CRichards3/VentureLab/blob/3b93a3eeab6fddc9c539ff52afa875f0e2fecffe/SPECREEL_MORNING_BRIEFING.md) · unchanged

Scope covers `specreel/`, `experiments/product-video/` and the report. **Accept the portfolio for internal review.** The storefront now builds with all 17 web clips across 15 products, eight style images and three comparisons. Chromium checks at 390 and 1440 px, 28 selected tests and 35 pin checks passed. Sampled frames from lamp, speaker and suitcase matched their briefs.

Hold expansion. The two masters archives (`specreel-ads.zip`, `specreel-ads-other-shapes.zip`, 21 reported films) remain unverified. Repeat photo-to-download with the same product throughout. The current test mixes a lamp and speaker. Email configuration is blank. Verify credits, rights and Mac export before fulfillment. The $149 service model estimates $9/hour for a one-off order including acquisition. No merchant demand demonstrated by the 50 leads.

### VL-01 · [Video Studio](https://github.com/CRichards3/VentureLab/blob/3fe0c4879286c5cded6c4cba6000cb03f7fa0bca/content-studio/VIDEO_STUDIO_MORNING_BRIEFING.md) · six review cuts delivered

**Hold publication.** Cinema, Trillion, Cloud and Voyager join Coffee and Gym. The studio build and 87 tests passed. All six captioned cuts decoded in full with audio at 1080×1920, 30 fps. Checked timing for 14 subtitle files, matching script presence and 18 thumbnails. The seven reported archives with clean and alternate exports remain unverified. Narration, human listening, primary sources, rights and the under-30-minute Mac workflow remain open.

**VL-01-QA · ready to send.** Proposed owner is the existing Studio session on its branch at `3fe0c48`, limited to `content-studio/`. Correct Coffee first to test interest in the workbook. Deliver an updated review MP4, workbook, scripts, QA and briefing. Rerun studio tests and full decode. Check one narrated export on a phone and time the work before increasing volume. No new episodes.

- Protect recordings. [Voice import](https://github.com/CRichards3/VentureLab/blob/3fe0c4879286c5cded6c4cba6000cb03f7fa0bca/content-studio/tools/studio.mjs#L64-L80) clears its scratch directory before reading input and can trim an overlong ending. Keep originals outside `out/`. Test input preservation and reject truncation.
- Coffee shows the correct 260 cups for bills and 323/day with $5,000 monthly owner pay. Correct “take home” to “before tax.” In `workbook/Break-Even-Workbook.xlsx`, distinguish 7,788 monthly minimum cups from 7,800 at a steady daily target in Answers D14–D16. Retest with changed payroll and days.
- Gym shows 7,260 members but claims 18 gyms at 400 places each would hold everyone. At 13 seconds use “Even 18 gyms would leave 60 people waiting.” Update the visual, captions and script. Label 400 as an assumption. Separate simultaneous capacity from daily attendance.
- Cinema needs a food-and-drink comparison and reconciliation of $6.27 versus $6.28 against the filing. Check Trillion's fiscal data, specify water droplets in Cloud and date Voyager's signal time with NASA.

## Resume on the next push or delivery

1. Open `codex/venture-manager` in a clean checkout. Read this board, `CLAUDE.md`, `PROGRESS.md` and `DECISIONS.md`. Run `python3 docs/venture-lab/review.py` and check PRs. This is manual. The old import branch is already in main.
2. Compare each recorded revision with its live head in isolation. Inspect tests before running. Record deltas, blockers, decisions, evidence and next action. Use safe IDs, producer SHAs and checksums for private artifacts. Keep contacts, private links and responses out of public Git.
3. The manager owns shared files. Assign a stable ID, owner, base, branch, scope, exclusions, acceptance tests and outputs before new work. Confirm dispatch before marking assigned. Never push into worker branches.
4. All pairwise merge simulations succeeded. Both Video Studio and Startup changed `PROGRESS.md`. Preserve both sections. After acceptance integrate Specreel, corrected Startup Validation, then completed Video Studio. Rebuild shared docs and previews once. Run each project separately as `shared/check_all.sh` misses the new Specreel app and studio build. Obtain approval before merging to main, spending, opening accounts, contacting others, using customer data, payments, deployment or publication.
