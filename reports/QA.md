# What was tested

Each prototype was built by one agent and then checked again separately by the lead: tests re-run, the built file compared with the preview copy, and the main screens and output files looked at. All of it ran in Chromium on Linux with made-up data on 24 December 2026.

| Project | Unit tests | Browser checks on the built file | Output looked at |
|---|---|---|---|
| Plainwater | 171 of 171 | 47 of 47 | Report PDFs |
| Postline | 102 of 102 | 38 of 38 | Customer proposal and crew sheets |
| Asfound | 56 of 56 | 41 of 41 | All 11 pages of the comparison PDF |
| Backyard Studio | 61 of 61 | 39 of 39 | All 6 pages of the owner packet |
| Specreel | 170 of 170 | 41 of 41 | Contact sheets of all three videos, plus the claim check |
| Hachure | 118 of 118 | 22 of 22 | Seven print PDFs, one 300 dpi PNG, printed map credits |
| Content studio | 17 of 17 | No browser suite | Sampled frames from all five films |

"Browser checks" open the finished offline file, do the main job from start to finish, and fail on any console error or network request.

## Checks worth knowing about
- **Postline:** the text of the customer PDF was searched for cost, margin, markup, overhead and profit. None appear.
- **Asfound:** photos pulled back out of the PDF match their printed codes.
- **Backyard Studio:** bid totals and gravel volume were re-added by hand and match.
- **Marbles film:** the final count (4,875 escaped, 5,125 did not) comes from the simulation with seed 7.

- **Hachure:** print files have the right page sizes, and the OpenStreetMap, USGS and Natural Earth credits are readable on the sheets checked.
- **Specreel:** writing "best" or changing 24 hours to 36 blocks export until the line is backed up.
- **ZIP:** unpacked in an empty folder, then every project installed, tested and built from there.

## Fixed during review
- **Shop Math film:** cups slid behind the large counter near the end and made it hard to read. The top now fades to the floor colour.
- **Marbles film:** compressed from 51 MB to 18 MB.
- **Backyard Studio:** chairs could hang off the paving, and one check was missing sideways scroll on three phone screens (found and fixed by its builder).
- **Hachure:** the "One line" print drew its map strips at the wrong angle, and a title box hid the start of a route (found and fixed by its builder).
- **Specreel:** long product names overflowed one layout, and adding several photos at once kept only the first (found and fixed by its builder).

- **Plainwater, after ecfr.gov was allowed:** every limit and goal was compared with the rule's own table by a test. None was wrong. The paraphrased statements were replaced with the rule's text, and a required sentence that slipped alone onto page 2 was moved back to the front page.

## Not tested
- Real phones, Safari and Firefox.
- Screen readers. Contrast, labels, focus and keyboard use were checked by the builders only.
- Real customer data: no real lab file, fence job, property, yard or GPS track.
- Claims on pages that still will not open: Reddit, EPA's report tool, CDC, Instagram help.

Run it all again with `bash shared/check_all.sh`.
