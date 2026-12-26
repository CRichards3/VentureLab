# Venture Lab review board

**Follow-up review · 2026-12-26 UTC** · [Prior board](https://github.com/CRichards3/VentureLab/blob/9625c40/docs/venture-lab/STATUS.md) · Manager branch `codex/venture-manager` · [main base](https://github.com/CRichards3/VentureLab/commit/9a3eb9b1616ba7887fb915c6b57c514789928d81) `9a3eb9b` for all three.

All three previous follow-up deliveries are in Git. The owner confirmed dispatch of the three [current Studio assignments](#active-studio-work). A push shows a checkpoint. Completion requires review of a specific commit. No open PRs at last check.

| ID | Owner | Branch | Reviewed | Expected report |
|---|---|---|---|---|
| VL-01 | Video Studio | `claude/vigilant-dirac-4vhau9` | `53a6f94` | `VIDEO_STUDIO_MORNING_BRIEFING.md` |
| VL-02 | Specreel | `claude/awesome-ptolemy-benje4` | `260a435` | `SPECREEL_MORNING_BRIEFING.md` |
| VL-03 | Startup Validation | `claude/focused-dirac-8hrfna` | `db782aa` | `STARTUP_VALIDATION_MORNING_BRIEFING.md` |

## Decision and next checkpoint

**Validate Postline before building more.** No verified paying customers or interviews. Start with three short yard interviews after outreach approval. Cap the first round at 90 minutes of owner time. Verify the contact and current quoting process first. Ask about eligible requests last week, minutes spent on the last quote, rework, free alternatives and willingness to compare five past jobs.

The proposed [pilot](https://github.com/CRichards3/VentureLab/blob/db782aaa32e01f83be04c9878da44e9e921be175/commercial-validation/postline/sales/PILOT_PROPOSAL.md) costs $500 refundable setup plus $149/month. With setup retained, $40/hour labor and 52 weeks, saving 13.2 minutes per eligible request covers year one at five requests/week, or 6.6 minutes at ten. Assumptions only. Continue toward ten interviews if one yard shows plausible savings and agrees to a comparison. Require two paid pilots before expanding. Track sales, onboarding and support time. Keep Plainwater, Asfound and Backyard Studio parked.

## Branch decisions

### VL-03 · [Startup Validation](https://github.com/CRichards3/VentureLab/blob/db782aaa32e01f83be04c9878da44e9e921be175/STARTUP_VALIDATION_MORNING_BRIEFING.md) · QA follow-up reviewed

Scope covers `commercial-validation/`, `experiments/{fence-quotes,map-prints}/`, their generated previews, report and open questions.

- **VL-03-QA · Postline accepted for invented-data demos.** The worker fix supersedes the earlier local patch. Chain-link pool gates use one self-closing hinge set per leaf. Independent Two Wells checks found a $21.99 single and $43.98 double reduction. Ordinary gates were unchanged. The build and 182 tests passed. All 57 Chromium checks passed over localhost. Screen, CSV and PDF quantities and desk totals agreed in 16 scenarios across all three sample yards. The rebuilt contractor preview matched the checked-in HTML.
- Hold live quotes until professional review. Shared login and draft-only email remain. Three sample yards and 37 prospect sites are research inputs.

- **Hachure builds again.** Verified 31 PDFs (26 designs and five variants) with expected dimensions and bleed, 120 images for 12 listing drafts, and a new 5400×7200 PNG at 300 dpi. Previous compile errors resolved. Independent run passed 511 of 513 tests. Both timeouts passed separately with an extended timeout. The full PNG bundle remains unverified.
- Hold listings. The drafts promise PDFs while the [catalog](https://github.com/CRichards3/VentureLab/blob/db782aaa32e01f83be04c9878da44e9e921be175/experiments/map-prints/collection/catalog.json) reserves vector files for internal use pending review. Align the offer around attributed PNGs, verify the extract offer including buildings, address inspection-only tiles and check one physical proof before selling.

### VL-02 · [Specreel](https://github.com/CRichards3/VentureLab/blob/260a435f553c04c28938f20806f96ecb54d3459f/SPECREEL_MORNING_BRIEFING.md) · QA follow-up reviewed

Scope covers `specreel/`, `experiments/product-video/` and the report. **Accept the portfolio for internal review.** The storefront now builds with all 17 web clips across 15 products, eight style images and three comparisons. Chromium checks at 390 and 1440 px, 28 selected tests and 35 pin checks passed. Sampled frames from lamp, speaker and suitcase matched their briefs.

**VL-02-QA · One-photo export demonstrated.** All three fixture photos now show the same lamp. Decoded the full 450-frame, 15-second vertical H.264/Opus export and checked the product against the source. The worker reports matches in 29 of 29 sampled frames. The 37 unit checks passed across reruns, including two soundtrack cases that failed on the first run. The browser export was worker-run. The review copy keeps the same encoded picture with audio converted to AAC. The worker committed an 11.7 MB export despite the request to keep large exports out of Git. Keep future binaries outside Git. Preserve the Amazon.com photo credit, source, edits and CC BY 4.0 attribution on any reuse.

Hold expansion. The 70 seconds of hands-on time is a model. The scripted trial took 13 seconds for background removal and 440 seconds for rendering. Before promising fulfillment, time a real operator, address bowed straight edges and podium alignment, and verify AAC playback on the target devices. The two master archives remain unverified. The $149 service model estimates $9/hour for one-off work including acquisition. The 50 leads provide no evidence of willingness to pay.

### VL-01 · [Video Studio](https://github.com/CRichards3/VentureLab/blob/4a15356f6c0d29cb9dcf582047dee8fcbee6ea65/content-studio/VIDEO_STUDIO_MORNING_BRIEFING.md) · creative review complete

**VL-01-QA returned. Use the revised files.** All six review MP4s changed. Coffee now labels owner pay before tax. The workbook distinguishes 7,788 monthly cups from 7,800 at 260 per day. Verified the example by recalculation. The full local workbook rerun timed out after 240 seconds. Verify the remaining cases before selling. Gym leaves 60 people outside. Cinema reconciles the food and drink comparison. Trillion, Cloud and Voyager have updated sources or wording. Voice import now protects inputs and rejects an overlong ending.

- Earlier independent checks covered six stream headers, 14 subtitle timelines and script files, 18 thumbnails and 102 passing Studio tests including recording protection. Excluded the full synthetic export test from this rerun. The seven replacement archives reported outside Git remain unverified.
- **Creative review · 2026-12-25 22:17 UTC.** All six topics and the animation style received positive internal feedback. Keep the existing visual direction on both channels. Audience response remains untested. Keep the existing Coffee opening for the pilot and reserve the shorter option for a retention test.
- **Narration preference.** Use synthetic narration exclusively. Coffee V2 is the preferred Shop Math voice. Keep the warm British female delivery, clearly articulated numbers and gentle suspense before the reveal. Gym (45 s, 12 cues) and Cinema (46 s, 10 cues) used the same voice as Coffee V2. Private mixes passed listening, full decode and unchanged picture checks. The three-film review bundle is ready. **Trillion V4 is the approved Thousandfold narrator.** Retain its conversational delivery and pauses before reveals. Keep the preset private. Cloud and Voyager now use V4 in private review cuts. Both are on fact-check hold. Verify the fiscal-year figure before releasing Trillion. Narrator approval covers the voice only.
- **Short fiction · lead experiment.** Keep the approved 23-second pilot as the control. Two new private cuts run 25 and 24 seconds. All three use the V4 narrator with a quieter delivery. Only the pilot has creative approval. Measure three-second retention, completion, replays and production time separately from the educational channels. No launch authorized.
- **Target workflow.** Research and check sources, draft script, render and mix, verify facts, captions and audio, then present the exact video and copy for explicit approval before publication. Track hands-on minutes per episode. No automated publishing enabled. Gym membership and Cloud water content still need direct verification.
- **Instagram pilot** — trialled three local tools from [Instagram Agent Skill](https://github.com/Jakeschincariol/instagram-agent-skill). Use timing and caption previews as editorial checks. No installation or account connection. Coffee's current reveal ends at 4.3 seconds. Test “Two hundred coffees sold. Still losing money.” at about 2.5 seconds if needed. The hook score changed 13 points with number formatting alone. After approved release, evaluate three-second retention, sends per reach, workbook clicks and sales at seven days. Keep results separate by channel.

## VL-01-AI · narration workflow

All six main scripts exported with 89 timed lines. Trillion matched the original manifest byte for byte. Coffee V2, Gym, Cinema and Trillion V4 passed the timing checks without warnings. 122 checks passed across two runs, including a timing test that initially timed out. The two full HD export cases were excluded from that suite. Separately, a full import of the approved Trillion WAV against a blank test picture produced two decodable 64-second files at 1080 × 1920. Both had identical audio. The app reported a 12 dB soundtrack reduction under speech. All 18 line offsets measured zero by waveform correlation at 16 kHz. The WAV, clean picture stream and subtitle file were unchanged. This environment required a localhost page in the test copy because the browser blocked file URLs. The clean production master was unavailable.

For production, pair the original cue file and full WAV with the corresponding clean picture master. The importer verifies the script revision and checks speech activity, but cannot check spoken words or prove the picture matches. Listen to the whole output and check the voiced captions, timing, rights and disclosure before requesting approval to post.

## Batch 02 · private cuts · 2026-12-26 UTC

All four new exports passed full decode and listening checks. All are vertical 1080 × 1920 at 30 fps with captions. Cloud (48.5 s, 13 cues) and Voyager (57 s, 16 cues) retain the Studio 4a15356 encoded picture tracks. The two original animated mysteries use a recurring character, bespoke scenes and separate effects. Review package, audio, scripts and private rebuild files remain outside Git. Scheduling and release remain unapproved.

## Fiction profiles · registration pending

The owner approved a name and authorized dedicated Instagram, YouTube and TikTok profiles. The private kit includes an avatar, logo, banner, watermark, three episode covers and profile copy. All three signup pages were inaccessible in the cloud browser. No handles verified or accounts created. Owner signup is the next step. Keep the name and candidate handles out of public Git until secured.

## Batch 03 · private cuts and new evidence

- The owner selected opening B for episode 01 (SHA-256 prefix `41dec3b4d257f8d3`). Preserve A for comparison. Episodes 04 and 05 are rendered at 1080 × 1920, 30 fps, with narration, effects, captions and individual covers. Full decode, voice and sampled picture checks passed for 22 and 24 seconds respectively. Private checksums begin `c4bacdad3164b799` and `d39ce1e9dd43e135`. Owner liked both concepts. Cuts 02–05 need review. Account setup deferred by owner. No publication or scheduling approved.
- **VL-01-SOURCES delivered.** Studio advanced from 4a15356 to 53a6f94 with three documentation files only. The worker identifies script and picture fixes. Hold Cloud and Voyager pending corrections, review and new exports. The instant answer is hypothetical. The cloud scenario requires qualified water content and a supported storm comparison. No independent verification of the external pages in this pass.

## Active Studio work

All three sessions dispatched. Each owns only its directory under `content-studio/experiments/`. The shared Studio base is [53a6f94](https://github.com/CRichards3/VentureLab/commit/53a6f94a3f97177d6a8c698a60aa169714179db4). The Reviewed column marks the last inspected head. Read the decisions below for acceptance.

| Task | Branch | Base | Directory | Reviewed |
|---|---|---|---|---|
| VL-01-RIG | claude/vl01-character | 53a6f94 | character-motion | 329344f |
| VL-02-QA | claude/vl02-short-qa | 53a6f94 | short-qa | pending |
| VL-03-STORY | claude/vl03-story | 53a6f94 | story-room | pending |

### Decisions and feedback

- **VL-01-RIG** · [329344f](https://github.com/CRichards3/VentureLab/compare/53a6f94...329344f) · Accepted as an isolated prototype. All 23 paths in scope. Manager reran 47 tests successfully, measured 0.0046 px maximum painted drift over 604 samples and reviewed the contact sheet. Independently rendered and decoded all 180 frames at 1080 × 1920. Retain the skin interface. Check sleeve occlusion and hand contact with a production skin before integration. No further worker changes requested at this head.
- **VL-02-QA** · Awaiting first visible push. Verify full decode, audio and timing failures, safe area evidence, skipped checks and input preservation using synthetic fixtures.
- **VL-03-STORY** · Awaiting first visible push. Check six standalone and two paired examples, deterministic constraints and continuity errors. Judge the part-two stories independently.
- **Fiction** · Review four cuts. Test five self-contained releases before deciding on a connected pair. Measure equal-age completion, follows per thousand views, shares and production time. Keep creative material private.

### Git handoff

The current prompts allow branch pushes. Those are sufficient. No need to change active tasks. Use the workflow below for future assignments with PR permission.

1. Worker pushes an early checkpoint. Open one draft PR per task against the assigned parent branch. For this batch the parent is `claude/vigilant-dirac-4vhau9`, pinned at `53a6f94`. If it moves, compare to the recorded base and flag drift before integration. Keep worker commits on the assigned branch.
2. Title the PR with the task ID. Keep the description current with scope, latest progress, open blockers, test commands and results, limitations and next action. Keep durable run instructions in the task README. If PR access is missing, use a short section there for handoff. No duplicate report or shared file edits.
3. Manager runs `python3 docs/venture-lab/review.py` and checks [open PRs](https://github.com/CRichards3/VentureLab/pulls) at review time. Inspect each new SHA, test in isolation, record a decision here and, when authorized, leave actionable feedback in the PR. Include severity, path, reproduction, expected fix and retest. Use this board for branch-only reviews. No automatic polling or agent wake-up.
4. Worker checks review threads, PR conversation and this board before resuming and before final handoff. Read without merging via `git fetch origin codex/venture-manager && git show FETCH_HEAD:docs/venture-lab/STATUS.md`. Reply with the fix SHA and test result or explain remaining disagreement. Push corrections to the same branch. Review each new SHA. Ready for review does not authorize merging.
5. Keep public handoffs sanitized. No private links, credentials, customer data, private media or unreleased branding. Owner retains merge and release decisions.

### Other projects on hold

1. **VL-03-INTERVIEWS · optional from db782aa.** Consolidate existing sales research into a 15-minute interview sheet and scorecard only if one is missing. Obtain approval before outreach. No new product features.
2. **Specreel.** Pause until evidence of demand.

## Resume on the next push or delivery

1. Open `codex/venture-manager` in a clean checkout. Read this board, `CLAUDE.md`, `PROGRESS.md` and `DECISIONS.md`. Run `python3 docs/venture-lab/review.py` and check PRs. This is manual. The old import branch is already in main.
2. Compare each recorded revision with its live head in isolation. Inspect tests before running. Record deltas, blockers, decisions, evidence and next action. Use safe IDs, producer SHAs and checksums for private artifacts. Keep contacts, private links and responses out of public Git.
3. The manager owns shared files. Assign a stable ID, owner, base, branch, scope, exclusions, acceptance tests and outputs before new work. Confirm dispatch before marking assigned. Never push into worker branches.
4. Merge simulations were clean at the earlier heads including 4a15356. Recheck with 53a6f94 before integration. No branches merged. Both Video Studio and Startup changed `PROGRESS.md`. Preserve both sections. Before any integration, resolve the Specreel export size exception and retest the combined tree. Rebuild shared docs and previews once. Run each project separately as `shared/check_all.sh` misses the new Specreel app and studio build. Obtain approval before merging to main, spending, opening accounts, contacting others, using customer data, payments, deployment or publication.
