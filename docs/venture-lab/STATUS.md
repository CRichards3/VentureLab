# Venture Lab review board

**Fourth review · 2026-12-25 14:51 UTC** · [Prior review](https://github.com/CRichards3/VentureLab/blob/5ca4b2bdea813dff0d4f032449e5f3c55b009254/docs/venture-lab/STATUS.md) · Manager branch `codex/venture-manager` · [main base](https://github.com/CRichards3/VentureLab/commit/9a3eb9b1616ba7887fb915c6b57c514789928d81) `9a3eb9b` for all three.

Each owner is an existing Claude Code session. All three branches have delivered briefings and review artifacts. Follow-up checkpoints are tracked below. Git cannot confirm session termination or files delivered outside Git.

| ID | Owner | Branch | Reviewed | Expected report |
|---|---|---|---|---|
| VL-01 | Video Studio | `claude/vigilant-dirac-4vhau9` | `89ba3d8` | `VIDEO_STUDIO_MORNING_BRIEFING.md` |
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

### VL-01 · [Video Studio](https://github.com/CRichards3/VentureLab/blob/89ba3d842e4b2d3b32ee658ab0f5a671a4501ace/content-studio/VIDEO_STUDIO_MORNING_BRIEFING.md) · creative review complete

**VL-01-QA returned. Use the revised files.** All six review MP4s changed. Coffee now labels owner pay before tax. The workbook distinguishes 7,788 monthly cups from 7,800 at 260 per day. Verified the example by recalculation. The full local workbook rerun timed out after 240 seconds. Verify the remaining cases before selling. Gym leaves 60 people outside. Cinema reconciles the food and drink comparison. Trillion, Cloud and Voyager have updated sources or wording. Voice import now protects inputs and rejects an overlong ending.

- Independent checks covered six stream headers, 14 subtitle timelines and script files, 18 thumbnails and 102 passing Studio tests including recording protection. Excluded the full synthetic export test from this rerun. The seven replacement archives reported outside Git remain unverified.
- **Creative review · 2026-12-25 22:17 UTC.** All six topics and the animation style received positive internal feedback. Keep the existing visual direction on both channels. Audience response remains untested. Keep the existing Coffee opening for the pilot and reserve the shorter option for a retention test.
- **Narration preference.** Use synthetic narration exclusively. Coffee V2 is the preferred Shop Math voice. Keep the warm British female delivery, clearly articulated numbers and gentle suspense before the reveal. Gym (45 s, 12 cues) and Cinema (46 s, 10 cues) used the same voice as Coffee V2. Private mixes passed listening, full decode and unchanged picture checks. The three-film review bundle is ready. For Thousandfold, review Trillion V4. V1 sounded stern and flat. V2 was too high. V3 tested a lower register. V4 uses a different synthetic narrator, conversational phrasing and pauses before reveals. The script, 18 cues, picture and 64-second runtime are unchanged. Keep the preset private. Review the voice in context before extending to Cloud and Voyager. Check commercial rights, disclosure and final approval before publishing.
- **Short fiction experiment.** One private 23-second vertical mystery pilot uses the V4 narrator. Test a second-person hook, a visible clue in the opening seconds and a payoff that explains the first shot. Await creative review. If approved for testing, compare a second opening with the same ending. Measure three-second retention, completion, replays and production time. Keep this experiment separate from the educational channels. No launch authorized.
- **Target workflow.** Research and check sources, draft script, render and mix, verify facts, captions and audio, then present the exact video and copy for explicit approval before publication. Track hands-on minutes per episode. No automated publishing enabled. Gym membership and Cloud water content still need direct verification.
- **Instagram pilot** — trialled three local tools from [Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill). Use timing and caption previews as editorial checks. No installation or account connection. Coffee's current reveal ends at 4.3 seconds. Test “Two hundred coffees sold. Still losing money.” at about 2.5 seconds if needed. The hook score changed 13 points with number formatting alone. After approved release, evaluate three-second retention, sends per reach, workbook clicks and sales at seven days. Keep results separate by channel.

## Assigned · follow-up checks at 2026-12-25 22:28 UTC

All three sessions started. Studio checkpoint `e327979` passed nine narration export tests. All 20 spoken lines match the Coffee pilot, with at most 0.05 seconds of rounding per cue boundary. WAV import still pending at that checkpoint. Specreel pushed `b4f5542` pending review. No new Startup push at this check. Keep the table as the original assignment bases until full review. Preserve newer work. Return a commit, test evidence and open risks. The manager owns shared files.

1. **VL-03-QA** · Postline gate fix and regression tests above. Limit edits to the estimator and its previews.
2. **VL-01-AI** · Studio only. Export versioned narration cues for all six, import one timed WAV without moving captions, test input preservation, mismatched revisions, timing and soundtrack levels with a local fixture. No voice generation.
3. **VL-02-QA** · Specreel scope above. Run one rights-cleared photo through download, compare frames, verify MP4 playback and time manual steps. Flag simulated stages.

## Resume on the next push or delivery

1. Open `codex/venture-manager` in a clean checkout. Read this board, `CLAUDE.md`, `PROGRESS.md` and `DECISIONS.md`. Run `python3 docs/venture-lab/review.py` and check PRs. This is manual. The old import branch is already in main.
2. Compare each recorded revision with its live head in isolation. Inspect tests before running. Record deltas, blockers, decisions, evidence and next action. Use safe IDs, producer SHAs and checksums for private artifacts. Keep contacts, private links and responses out of public Git.
3. The manager owns shared files. Assign a stable ID, owner, base, branch, scope, exclusions, acceptance tests and outputs before new work. Confirm dispatch before marking assigned. Never push into worker branches.
4. All pairwise merge simulations succeeded. Both Video Studio and Startup changed `PROGRESS.md`. Preserve both sections. After acceptance integrate Specreel, corrected Startup Validation, then completed Video Studio. Rebuild shared docs and previews once. Run each project separately as `shared/check_all.sh` misses the new Specreel app and studio build. Obtain approval before merging to main, spending, opening accounts, contacting others, using customer data, payments, deployment or publication.
