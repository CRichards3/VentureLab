# Check by hand before any real use

Generated from the code by `npm run verify`. Do not edit by hand.

On 2026-12-24 the text of 40 CFR Part 141 Subpart O was downloaded from eCFR and compared with the library by script. The copies are in `rule-source/`. Limits, goals, typical sources, health effects language and required statements in the app now come from that text. **No water operator, state regulator or lawyer has reviewed any of this.**

Library fields: **180 read in the rule or on EPA's site, 1 unverified**, across 36 contaminants.

## 1. Settled by reading the rule

- **Which edition applies.** 141.152(a): from January 1, 2027 systems follow the July 1, 2024 edition (except 141.153(h)(8)(i)), and from November 1, 2027 the July 1, 2025 edition. So a report on 2026 data due July 1, 2027 follows the 2024 edition: [read it here](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O).
- **Lead action level in the table is 15 ppb** for that report. The next edition prints 10.
- **The lead statement also differs** between the editions. The one on eCFR today is not the one a July 2027 report needs. The app uses the 2024 one, and the later one for reports on 2027 and after.
- **Triggers.** Arsenic above 5 and up to and including 10 ppb. Nitrate above 5 ppm but below 10. Separate fluoride notice above 2 and up to 4 ppm, within 12 months (141.208).
- **TTHM and HAA5** use the highest yearly average at any one place, with the range of single results. Every place over the limit has to be listed.
- **Lead and copper** need the 90th percentile, the number of sites over the action level, and the range.
- **90th percentile.** Samples times 0.9 gives the numbered sample. Five samples: average of the two highest. Fewer than five: the highest (141.80(c)(3), 2020 edition, still in force until November 1, 2027).
- **The front summary may use graphics** (141.156(d)).
- **Rounding** has to happen before the result is multiplied into report units.

## 2. Still open

- [ ] **90th percentile when 0.9 x n is not a whole number** (6 to 9, 11 to 19 samples and so on). The rule does not say what to do. Code takes the point between the two samples and asks the operator to use the figure in the state letter.
- [ ] **PFAS timing.** 141.6(l) requires PFAS in these reports from April 26, 2027, so a July 2027 report should carry detected PFAS. Confirm with the state for data collected in 2026.
- [ ] **PFAS limits may change.** EPA's pages (last updated October 8, 2026) still call the withdrawal of the PFHxS, PFNA, HFPO-DA and hazard index limits a proposal, and the extra two years for PFOA and PFOS too. Check for a final rule before publishing. The hazard index is not in the app.
- [ ] **Five-year cut-off.** The rule says "no data older than 5 years need be included". Code keeps results from January 1 of (report year minus 4).
- [ ] **Non-detects count as zero** in averages, sums and percentile ranking. Confirm for each group.
- [ ] **How far to round.** Code calls a result over only if it is over after rounding to the precision of the limit (10.4 is not over 10). The rule leaves this to other sections. Confirm, including for lead, copper and radium.
- [ ] **LRAA.** Code averages every sample at a place over four quarters. If some quarters have more samples, confirm whether quarterly averages come first.
- [ ] **RAA for chlorine.** Monthly averages, then quarterly, then four quarters. Confirm.
- [ ] **Quarterly chemicals.** When every place was sampled in all four quarters, code reports the highest place average, otherwise the highest result. The rule ties this to how compliance is determined, so confirm with the state.
- [ ] **Uranium.** Appendix A labels it pCi/L but sets the limit at 30 µg/L. The app uses µg/L.
- [ ] **PWSID format.** Two letters and seven digits, or EPA region 01 to 10 and seven digits. Confirm.
- [ ] **State rules.** Some states ask for more than the federal rule.
- [ ] **Not covered**: beta emitters, asbestos, most pesticides and solvents, bromate, chlorite, chlorine dioxide, acrylamide, epichlorohydrin, PFAS hazard index, state-only limits, six-month updates for systems of 10,000 or more, consecutive systems' extra duties, fifth-liter lead samples (November 2027 on). For coliform assessments and corrosion control the app asks for text but does not supply the rule's templates (141.153(h)(7) and (h)(8)(iii)).

## 3. Limits and goals, compared with Appendix A

| Contaminant | Limit | Goal | As printed, mg/L | As printed, report units |
|---|---|---|---|---|
| E. coli bacteria | See note MCL | 0 | text rule | text rule |
| Cloudiness | Treatment rule NTU TT **unverified** | none | TT | TT |
| Alpha emitters | 15 pCi/L MCL | 0 | 15 pCi/L | 15 |
| Combined radium | 5 pCi/L MCL | 0 | 5 pCi/L | 5 |
| Uranium | 30 µg/L MCL | 0 | 30 µg/L | 30 |
| Antimony | 6 µg/L MCL | 6 | .006 | 6 |
| Arsenic | 10 µg/L MCL | 0 | 0.010 | 10 |
| Barium | 2 mg/L MCL | 2 | 2 | 2 |
| Beryllium | 4 µg/L MCL | 4 | .004 | 4 |
| Cadmium | 5 µg/L MCL | 5 | .005 | 5 |
| Chromium | 100 µg/L MCL | 100 | .1 | 100 |
| Cyanide | 200 µg/L MCL | 200 | .2 | 200 |
| Fluoride | 4 mg/L MCL | 4 | 4 | 4 |
| Mercury | 2 µg/L MCL | 2 | .002 | 2 |
| Nitrate | 10 mg/L MCL | 10 | 10 | 10 |
| Nitrite | 1 mg/L MCL | 1 | 1 | 1 |
| Selenium | 50 µg/L MCL | 50 | .05 | 50 |
| Thallium | 2 µg/L MCL | 0.5 | .002 | 2 |
| Chlorine | 4 mg/L MRDL | 4 | MRDL = 4 | MRDL = 4 |
| Chloramines | 4 mg/L MRDL | 4 | MRDL = 4 | MRDL = 4 |
| Total trihalomethanes | 80 µg/L MCL | none | 0.10/.080 | 100/80 |
| Haloacetic acids | 60 µg/L MCL | none | .060 | 60 |
| Lead | 15 µg/L AL | 0 | AL = .015 | AL = 15 |
| Copper | 1.3 mg/L AL | 1.3 | AL = 1.3 | AL = 1.3 |
| PFOA | 4 ng/L MCL | 0 | 0.0000040 | 4.0 |
| PFOS | 4 ng/L MCL | 0 | 0.0000040 | 4.0 |
| PFHxS | 10 ng/L MCL | 10 | 0.00001 | 10 |
| PFNA | 10 ng/L MCL | 10 | 0.00001 | 10 |
| HFPO-DA (GenX) | 10 ng/L MCL | 10 | 0.00001 | 10 |
| Atrazine | 3 µg/L MCL | 3 | .003 | 3 |
| Tetrachloroethylene | 5 µg/L MCL | 0 | .005 | 5 |
| Trichloroethylene | 5 µg/L MCL | 0 | .005 | 5 |
| Benzene | 5 µg/L MCL | 0 | .005 | 5 |
| Vinyl chloride | 2 µg/L MCL | 0 | .002 | 2 |
| Carbofuran | 40 µg/L MCL | 40 | .04 | 40 |
| DBCP | 200 ng/L MCL | 0 | .0002 | 200 |

One correction was made to the published text: "sew age" in the nitrate source is printed as "sewage".

## 4. Sections read

- [40 CFR 141.156](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(b)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(c)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d) and Appendix A to Subpart O](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d)(4)(iv)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d)(4)(vi) and 141.80(c)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d)(6) and Appendix A to Subpart O](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(f)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(h)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.154(a)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.154(b)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.154(c)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.154(d)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d)(3)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.208](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-Q/section-141.208)
- [40 CFR 141.155](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(e)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(d)(7)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)
- [40 CFR 141.153(g)](https://www.ecfr.gov/on/2024-07-01/title-40/chapter-I/subchapter-D/part-141/subpart-O)

## 5. Delivery checklist

Every item was read in 141.155: July 1 delivery, certification within 10 days, mailing waiver only under 10,000 people (with a lighter version at 500 or fewer), good-faith effort, paper copy on request, link pages kept up for three years, copies kept for three years, second delivery by December 31 at 10,000 or more, public website at 50,000 or more.

- [ ] Your state may have its own certification form and earlier dates.
