# Check by hand before any real use

Generated from the code by `npm run verify`. Do not edit by hand.

"Seen" means an official page came up in a web search on 2026-12-24 and the search result stated the value. Those results are machine summaries of the page. **Nobody has opened the pages.** Two of the searches also had the expected numbers in the query, so for metals, radionuclides, chlorine, atrazine, PCE and TCE the search tool could partly be agreeing with us. (It did refuse to confirm several, which it later found in another search.) Treat "seen" as "probably right", and "unverified" as "from general knowledge".

Library fields: **75 seen, 106 unverified** (181 in all, across 36 contaminants). Limits only: 29 of 36 seen. All 36 health-effects texts are our own paraphrases.

## 1. Read these first

- [ ] **Lead action level.** Code uses 15 ppb for samples up to 2027-10-31 and 10 ppb after. A search result showed that the current Appendix A to Subpart O already prints AL = 10. Confirm which number a report on 2026 data must print in the table.
- [ ] **PFAS.** PFOA and PFOS limits of 4.0 ppt stood as of October 18, 2026. Limits for PFHxS, PFNA, HFPO-DA and the hazard index were proposed for withdrawal in May 2026. The hazard index is not in the library. Check for a final rule, and whether PFAS results must be in the report on 2026 data.
- [ ] **90th percentile when 0.9 x n is not a whole number** (6 to 9, 11 to 19 samples and so on). Code interpolates and asks the operator to check. Find the EPA or state rule for rounding.
- [ ] **90th percentile, LCRI sampling.** From November 2027 lead uses first-liter and fifth-liter pairs. Code has no fifth-liter handling.
- [ ] **Five-year cut-off.** Code keeps results from January 1 of (report year minus 4). Confirm that is how "five years" is counted.
- [ ] **Non-detects count as zero** in averages, sums and percentile ranking. Confirm for each group.
- [ ] **Rounding.** A result counts as over only if it is over after rounding to the precision of the limit (10.4 is not over 10). Confirm, including for lead, copper and radium.
- [ ] **LRAA.** Code averages every sample at a place over four quarters. If some quarters have more samples than others, confirm whether quarterly averages come first.
- [ ] **RAA for chlorine.** Monthly averages, then quarterly, then four quarters. Confirm.
- [ ] **Quarterly chemicals.** When every place was sampled in all four quarters, code reports the highest place average. Otherwise the highest result. Confirm against 141.153(d)(4).
- [ ] **Radium 226 + 228.** Added with non-detects as zero. Confirm.
- [ ] **Nitrate as NO3** is multiplied by 14.007 / 62.004.
- [ ] **PWSID format.** Two letters and seven digits, or EPA region 01 to 10 and seven digits. Confirm.
- [ ] **Triggers.** Arsenic above 5 to 10 ppb, nitrate above 5 to 10 ppm (seen). Fluoride above 2 to 4 ppm under 141.208 (unverified).
- [ ] **What the summary page must contain** (141.156), including whether our own chart and headline can sit in it.
- [ ] **Things not covered**: beta emitters, asbestos, most pesticides and solvents, bromate, chlorite, chlorine dioxide, acrylamide, epichlorohydrin, state-only limits, six-month updates for systems of 10,000 or more, consecutive systems' extra duties, lead public education.

## 2. Limits, goals and sources

| Contaminant | Limit (report units) | Goal | mg/L form | Typical source | Health text |
|---|---|---|---|---|---|
| E. coli bacteria | See note  MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 0 **unverified** |  | **unverified** | paraphrase |
| Cloudiness | Treatment rule NTU TT **unverified** | none **unverified** |  | **unverified** | paraphrase |
| Alpha emitters | 15 pCi/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) |  | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | paraphrase |
| Combined radium | 5 pCi/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) |  | **unverified** | paraphrase |
| Uranium | 30 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.03 **unverified** | **unverified** | paraphrase |
| Antimony | 6 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 6 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.006 **unverified** | **unverified** | paraphrase |
| Arsenic | 10 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.01 [seen](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf) | **unverified** | paraphrase |
| Barium | 2 mg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 2 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 2 **unverified** | **unverified** | paraphrase |
| Beryllium | 4 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 4 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0.004 **unverified** | **unverified** | paraphrase |
| Cadmium | 5 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 5 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 0.005 **unverified** | **unverified** | paraphrase |
| Chromium | 100 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 100 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0.1 **unverified** | **unverified** | paraphrase |
| Cyanide | 200 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 200 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.2 **unverified** | [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | paraphrase |
| Fluoride | 4 mg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 4 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 4 **unverified** | [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | paraphrase |
| Mercury | 2 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 2 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 0.002 **unverified** | **unverified** | paraphrase |
| Nitrate | 10 mg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 10 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 10 **unverified** | **unverified** | paraphrase |
| Nitrite | 1 mg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 1 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O) | 1 **unverified** | **unverified** | paraphrase |
| Selenium | 50 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 50 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.05 **unverified** | **unverified** | paraphrase |
| Thallium | 2 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.5 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.002 **unverified** | **unverified** | paraphrase |
| Chlorine | 4 mg/L MRDL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 4 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 4 **unverified** | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | paraphrase |
| Chloramines | 4 mg/L MRDL **unverified** | 4 **unverified** | 4 **unverified** | **unverified** | paraphrase |
| Total trihalomethanes | 80 µg/L MCL [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | none [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.08 [seen](https://www.epa.gov/system/files/documents/2024-05/202404-dbpr-101-final.pdf) | **unverified** | paraphrase |
| Haloacetic acids | 60 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | none [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 0.06 [seen](https://www.epa.gov/system/files/documents/2024-05/202404-dbpr-101-final.pdf) | **unverified** | paraphrase |
| Lead | 15 µg/L AL [seen](https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri) | 0 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.015 [seen](https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri) | **unverified** | paraphrase |
| Copper | 1.3 mg/L AL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 1.3 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 1.3 **unverified** | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | paraphrase |
| PFOA | 4 ng/L MCL [seen](https://www.epa.gov/sdwa/proposed-pfoa-and-pfos-compliance-extension-rule) | 0 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | 0.000004 [seen](https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141) | **unverified** | paraphrase |
| PFOS | 4 ng/L MCL [seen](https://www.epa.gov/sdwa/proposed-pfoa-and-pfos-compliance-extension-rule) | 0 [seen](https://www.epa.gov/sdwa/proposed-pfoa-and-pfos-compliance-extension-rule) | 0.000004 **unverified** | **unverified** | paraphrase |
| PFHxS | 10 ng/L MCL **unverified** | 10 **unverified** | 0.00001 **unverified** | **unverified** | paraphrase |
| PFNA | 10 ng/L MCL **unverified** | 10 **unverified** | 0.00001 **unverified** | **unverified** | paraphrase |
| HFPO-DA (GenX) | 10 ng/L MCL **unverified** | 10 **unverified** | 0.00001 **unverified** | **unverified** | paraphrase |
| Atrazine | 3 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 3 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 0.003 **unverified** | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | paraphrase |
| Tetrachloroethylene | 5 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 0 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | 0.005 **unverified** | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141) | paraphrase |
| Trichloroethylene | 5 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0.005 **unverified** | [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | paraphrase |
| Benzene | 5 µg/L MCL **unverified** | 0 **unverified** | 0.005 **unverified** | **unverified** | paraphrase |
| Vinyl chloride | 2 µg/L MCL **unverified** | 0 **unverified** | 0.002 **unverified** | **unverified** | paraphrase |
| Carbofuran | 40 µg/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 40 **unverified** | 0.04 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | **unverified** | paraphrase |
| DBCP | 200 ng/L MCL [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | 0 **unverified** | 0.0002 [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141) | **unverified** | paraphrase |

The wording of every typical source is shortened by us, including the "seen" ones. Compare with the Appendix A wording.

Notes on limits:
- E. coli bacteria: The search result described the entry: a routine sample and its repeat are both total-coliform positive and one is E. coli positive, or required repeat sampling was not done.
- Lead: 0.015 mg/L until November 1, 2027, then 0.010 mg/L. The search result showed that current Appendix A already prints AL = 10.

## 3. Required wording to replace

The app blocks "final" until each of these is replaced and someone's name is recorded.

- [ ] Definitions, 40 CFR 141.153(c). Search results showed the opening sentence of the MCL and MCLG definitions only, so the full official text still has to be pasted in.
- [ ] What can be in drinking water, 40 CFR 141.153(h). Paraphrase from general knowledge.
- [ ] People who may be more at risk, 40 CFR 141.154(a). A search result showed the first sentence of the official text only.
- [ ] About lead in drinking water, 40 CFR 141.154(d). A search result showed two sentences of the official figure, not the whole statement.
- [ ] Please share this report, 40 CFR 141.156. A search result confirmed the requirement, not the wording.
- [ ] About arsenic, 40 CFR 141.154(b). A search result showed one sentence of the suggested wording.
- [ ] Health effects: total trihalomethanes, 40 CFR 141.153(d)(6) and Appendix A to Subpart O. Paraphrase. Replace with the official Appendix A wording.
- [ ] About nitrate and babies, 40 CFR 141.154(c). One sentence of the suggested wording was seen.
- [ ] Health effects text for each of the other 35 contaminants, Appendix A to Subpart O.

## 4. Section numbers

- [ ] 40 CFR 141.156: [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/section-141.156)
- [ ] 40 CFR 141.153(b): **unverified**
- [ ] 40 CFR 141.153(c): [seen](https://www.federalregister.gov/documents/2024/05/24/2024-10919/national-primary-drinking-water-regulations-consumer-confidence-reports)
- [ ] 40 CFR 141.153(d) and Appendix A to Subpart O: [seen](https://www.law.cornell.edu/cfr/text/40/141.153)
- [ ] 40 CFR 141.153(d)(4): **unverified**
- [ ] 40 CFR 141.153(d) and 141.80(c): [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-I/section-141.80)
- [ ] 40 CFR 141.153(d)(6) and Appendix A to Subpart O: [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/section-141.156)
- [ ] 40 CFR 141.153(f): [seen](https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/section-141.156)
- [ ] 40 CFR 141.153(h): **unverified**
- [ ] 40 CFR 141.154(a): [seen](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf)
- [ ] 40 CFR 141.154(b): [seen](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf)
- [ ] 40 CFR 141.154(c): [seen](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf)
- [ ] 40 CFR 141.154(d): [seen](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf)
- [ ] 40 CFR 141.153(d): [seen](https://www.law.cornell.edu/cfr/text/40/141.153)
- [ ] 40 CFR 141.208: **unverified**
- [ ] 40 CFR 141.155: [seen](https://www.federalregister.gov/documents/2024/05/24/2024-10919/national-primary-drinking-water-regulations-consumer-confidence-reports)
- [ ] 40 CFR 141.153(e): **unverified**
- [ ] 40 CFR 141.153(g): **unverified**

## 5. Delivery checklist

- [ ] Seen: July 1 delivery, certification within 10 days, mailing waiver only under 10,000 people, second delivery by December 31 at 10,000 or more.
- [ ] Unverified: good-faith effort, three-year record keeping, copy to the state, direct-link rule for email, and any lighter rule for systems of 500 people or fewer (searched for, not found).
