// Builds VERIFY.md from the library, so the list can never drift from the code.
import { writeFileSync } from 'node:fs';
import { LIBRARY, provenanceTally } from '../src/engine/library';
import { CITES, QUESTIONS, wordingBlocks } from '../src/engine/blocks';
import { sampleMessy } from '../src/engine/project';
import { computeAll } from '../src/engine/calc';
const t = provenanceTally(); const m = (s: string, u?: string) => (s === 'search-confirmed' ? `[seen](${u})` : '**unverified**');
const p = sampleMessy(); const w = wordingBlocks(p, computeAll(p));
const cites = new Map([...Object.values(CITES), ...QUESTIONS.map(q => q.cite)].map(c => [c.ref, c]));
writeFileSync(process.argv[2], `# Check by hand before any real use

Generated from the code by \`npm run verify\`. Do not edit by hand.

"Seen" means an official page came up in a web search on 2026-12-24 and the search result stated the value. Those results are machine summaries of the page. **Nobody has opened the pages.** Two of the searches also had the expected numbers in the query, so for metals, radionuclides, chlorine, atrazine, PCE and TCE the search tool could partly be agreeing with us. (It did refuse to confirm several, which it later found in another search.) Treat "seen" as "probably right", and "unverified" as "from general knowledge".

Library fields: **${t.confirmed} seen, ${t.unverified} unverified** (${t.confirmed + t.unverified} in all, across ${LIBRARY.length} contaminants). Limits only: ${t.limitsConfirmed} of ${t.limitsTotal} seen. All ${LIBRARY.length} health-effects texts are our own paraphrases.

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
${LIBRARY.map(c => `| ${c.name} | ${c.limit.value ?? c.limitText} ${c.family === 'presence' ? '' : c.ccrUnit} ${c.limitKind} ${m(c.limit.prov.status, c.limit.prov.url)} | ${c.goal.value ?? 'none'} ${m(c.goal.prov.status, c.goal.prov.url)} | ${c.traditionalMgL ? `${c.traditionalMgL.value} ${m(c.traditionalMgL.prov.status, c.traditionalMgL.prov.url)}` : ''} | ${m(c.typicalSource.prov.status, c.typicalSource.prov.url)} | paraphrase |`).join('\n')}

The wording of every typical source is shortened by us, including the "seen" ones. Compare with the Appendix A wording.

Notes on limits:
${LIBRARY.filter(c => c.limit.prov.note && c.limit.prov.status === 'search-confirmed').map(c => `- ${c.name}: ${c.limit.prov.note}`).join('\n')}

## 3. Required wording to replace

The app blocks "final" until each of these is replaced and someone's name is recorded.

${w.map(b => `- [ ] ${b.title}, ${b.cite.ref}. ${b.prov.note}`).join('\n')}
- [ ] About nitrate and babies, 40 CFR 141.154(c). One sentence of the suggested wording was seen.
- [ ] Health effects text for each of the other ${LIBRARY.length - 1} contaminants, Appendix A to Subpart O.

## 4. Section numbers

${[...cites.values()].map(c => `- [ ] ${c.ref}: ${c.status === 'search-confirmed' ? `[seen](${c.url})` : '**unverified**'}`).join('\n')}

## 5. Delivery checklist

- [ ] Seen: July 1 delivery, certification within 10 days, mailing waiver only under 10,000 people, second delivery by December 31 at 10,000 or more.
- [ ] Unverified: good-faith effort, three-year record keeping, copy to the state, direct-link rule for email, and any lighter rule for systems of 500 people or fewer (searched for, not found).
`);
console.log(t);
