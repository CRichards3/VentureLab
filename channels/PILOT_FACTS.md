# Pilot facts: "What would a trillion dollars look like?"

Target: 45–60 s, vertical, original 2D/3D animation. Access date for every source: **2026-12-24**.

**How this was checked.** Lines marked "opened" were read on the official page on 24 December. "Seen" means only a web-search result reported the figure. What is still left to open is in section 9.
Arithmetic is in `scripts/pilot_math.py`; its output is saved in `scripts/pilot_math_output.txt`.

Tags: `[official]` government or governing body · `[third-party]` · `[calculated]` from tagged inputs · `[assumption]` ours.

## 1. The answer in one table

All in US $100 notes, packed with no air gaps. All `[calculated]`.

| | $1 million | $1 billion | $1 trillion |
|---|---|---|---|
| Notes | 10,000 | 10 million | 10 billion |
| Straps of 100 | 100 | 100,000 | 100 million |
| Bundles of 1,000 | 10 | 10,000 | 10 million |
| Weight | 10 kg / 22 lb | 10 tonnes / 22,046 lb | 10,000 tonnes / 22 million lb |
| Volume | 11.3 litres | 11.3 m³ | 11,292 m³ |
| **Solid cube, side length** | **22 cm / 8.8 in** | **2.24 m / 7 ft 4 in** | **22.4 m / 73.6 ft** |
| Single stack of notes | 1.09 m / 43 in | 1.09 km / 0.68 mi | 1,092 km / 679 mi |
| Pallets at $100M each | 1/100 of one | 10 | 10,000 |
| Same number of seconds | 11.6 days | 31.7 years | 31,688 years |

**Best visual spine:** 1,000 times the money makes a cube exactly **10 times wider** (22 cm → 2.24 m → 22.4 m). One camera pull-back per step is honest and needs no trick scale.

## 2. Source inputs

| ID | Fact | Value | Source | Status |
|---|---|---|---|---|
| F1 | Note size, all denominations | 6.14 × 2.61 in | BEP history of currency document, https://www.bep.gov/media/1081/download?inline= ; https://www.uscurrency.gov/ $100 note page | `[official]`, seen in search result |
| F2 | Note thickness | 0.0043 in (0.109 mm) | Archived 2004 BEP page: https://webharvest.gov/peth04/20041015012917/http://www.moneyfactory.com/section.cfm/19 | `[official, archived]`, seen in search result. **Not found on a current BEP page** |
| F3 | Cross-check on F2 | A mile-high stack holds "more than 14.5 million" notes | https://www.uscurrency.gov/about-us/currency-facts | `[official]`, **opened**. Implies 0.00437 in per note, 1.6% above F2, so the two agree |
| F4 | Note weight | about 1 gram, any denomination | https://www.uscurrency.gov/about-us/currency-facts | `[official]`, **opened** (454 notes to the pound) |
| F5 | Strap / bundle | 100 notes / 1,000 notes in ten straps. In $100s: $10,000 / $100,000 | https://www.frbservices.org/resources/financial-services/fedcash-services-resources/depositing-ordering/deposit-visual-reference-guide/ | `[official]`, seen |
| F6 | Cash Pak | 16,000 notes ($1.6M in $100s) | https://www.frbservices.org/resources/financial-services/fedcash-services-resources/fedcash-frequently-asked-questions/currency-coin-faq/ | `[official]`, seen |
| F7 | $100 notes in circulation, 31 Dec 2025 | 19.9 billion notes, $1,988.8 billion | https://www.federalreserve.gov/paymentsystems/coin_currcircvolume.htm and https://www.federalreserve.gov/paymentsystems/coin_currcircvalue.htm | `[official]`, **opened**, both tables. 2025 is the newest year shown |
| F8 | FIFA recommended pitch | 105 × 68 m (7,140 m²) | https://publications.fifa.com/ stadium guidelines §5.3 "Pitch dimensions and surrounding areas" | `[official]` for the sides, seen; area `[calculated]` |
| F9 | Statue of Liberty, ground to torch | 305 ft 1 in / 92.99 m | https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm | `[official]`, seen |
| F10 | Average US adult height (20+) | men 68.9 in, women 63.5 in | https://www.cdc.gov/nchs/fastats/body-measurements.htm | `[official]`, seen |
| F11 | ISS altitude | roughly 400 km / 250 mi; varies | https://www.nasa.gov/reference/international-space-station/ | `[official]`, seen. NASA pages differ (370–460 km range), so say "about" |
| F12 | 48 × 40 in wooden pallet, rated load | 2,500 lb (one product) | https://www.uline.com/Product/Detail/H-1260/ | `[vendor]`, seen. Other makers quote about 2,000–2,800 lb moving |

## 3. Volume maths, step by step

1. One note: 6.14 × 2.61 × 0.0043 in = 0.068909 in³. Multiply by 16.387 = **1.1292 cm³**.
2. **$1M** = 1,000,000 ÷ 100 = 10,000 notes. × 1.1292 cm³ = 11,292 cm³ = 11.3 L. Cube root = 22.4 cm.
3. **$1B** = 10,000,000 notes. × 1.1292 cm³ = 11.292 m³. Cube root = 2.244 m.
4. **$1T** = 10,000,000,000 notes. × 1.1292 cm³ = 11,292 m³. Cube root = 22.435 m.
5. Stack height: 10,000 × 0.0043 in = 43 in. ×1,000 = 1,092 m. ×1,000 = 1,092 km.
6. Weight: 1 g × notes = 10 kg, 10 t, 10,000 t.

**Sensitivity.** Used or loosely packed notes are thicker. At 0.0050 in per note the trillion is 13,130 m³ and the pitch depth below becomes 1.84 m. Say "about" and "packed tight".

## 4. Comparisons that survive scrutiny

- **Football pitch (recommended payoff).** 11,292 m³ ÷ 7,140 m² = **1.58 m deep (62 in)** over a full 105 × 68 m pitch. That is about 3 cm short of the average US woman's height (F10). A billion on the same pitch is **1.6 mm** deep. Same pitch, a film versus nearly head height.
  Say "soccer pitch" or "football pitch"; an American football field is a different size.
- **Statue of Liberty.** The $1T cube is 22.4 m, about 24% of ground-to-torch height. A single $1B stack is 11.7 statues tall.
- **Space.** The $1T single stack would be 1,092 km, more than twice the ISS altitude. Hypothetical only; a real stack would collapse.
- **All the hundreds.** $1T is about **half (50.3%)** of the value of every $100 note in circulation at the end of 2025 (F7). Strong closing line, and few competing videos can date it.
- **Time.** 1 million seconds = 11.6 days; 1 billion = 31.7 years; 1 trillion = 31,688 years (365.25-day years).
- **Spending.** $1M a day exhausts $1T in 2,738 years.

## 5. Pallet model (assumptions, not a standard)

No official source describes "a standard pallet of cash". Internet versions vary. Label ours on screen: *"our pallet: $100 million"*.

- Footprint 48 × 40 in. Up to 108 bundles fit per layer (18 × 6, short side along the 48 in edge). `[calculated]`
- $100M = 1,000 bundles = 9.26 full layers, so draw **10 layers, 43 in of cash**, the top one partial. `[calculated]`
- Wooden base 5 in high, total 48 in. `[assumption]`
- Load 1,000 kg / 2,205 lb of notes: inside the 2,500 lb rating in F12, before packaging.
- $1B = 10 pallets. $1T = **10,000 pallets**, a 100 × 100 grid. With no aisles that grid is 122 × 102 m, or 1.73 pitches.
- Stacked two high (2.44 m) with no aisles, all 10,000 fit on one pitch: 86 × 66 = 5,676 positions, 5,000 needed.

Use either the solid slab on the pitch or the pallet grid, not both: they give different depths, because pallets add gaps and wood.

## 6. Drawing money legally

Not legal advice. The Currency Education Program page was opened and says what is written here about colour, size, one side and deleting files. The statute text itself was not opened.

- **18 U.S.C. § 504** (https://www.law.cornell.edu/uscode/text/18/504) and **31 CFR § 411.1** (https://www.govinfo.gov/content/pkg/CFR-2025-title31-vol2/pdf/CFR-2025-title31-vol2-part411.pdf) allow *colour* illustrations of US currency only if all three hold: each part is **under 3/4 or over 1½ times** real linear size; the illustration is **one-sided**; and negatives, plates and **digital files used to make it are destroyed or deleted after final use**. The Currency Education Program repeats these: https://www.uscurrency.gov/media/currency-image-use `[official]`
- § 504 also separately restricts electronic reproduction unless Treasury authorises it. The search summary was not detailed enough to rely on; read the statute text.
- 18 U.S.C. § 475 restricts advertisements that look like US obligations, so avoid note likenesses in thumbnails and promotions too. `[official]`, mentioned in search result
- On-screen size cannot be controlled across phones and TVs, and deleting project files after "final use" does not suit a repository that re-renders. **Conclusion: do not depict notes at all.**

**Pilot rule: stylised blocks.**
- Plain matte green-grey slabs with a paper-edge line texture on the sides and a coloured band.
- The Fed table gives mustard as the $100 strap colour `[official]`, seen. It is a nice accurate detail.
- Printed text limited to our own typeface: "$10,000", "$100,000", "$100M".
- No portrait, seal, serial number, signature, border engraving, "Federal Reserve Note", or scanned texture. No stock photo or AI-generated image of a banknote.

## 7. Beat sheet (about 125 words of narration, 50–55 s)

| Time | Narration | Picture | Facts |
|---|---|---|---|
| 0–4 | "This is a million dollars. You could carry it." | 22 cm block beside a hand or backpack silhouette | F1, F2, F4 |
| 4–11 | "Ten thousand hundred-dollar bills. Twenty-two pounds." | Ten bundles snap together | F4, F5 |
| 11–20 | "Now a billion. A thousand times more money, but the cube is only ten times wider. Taller than any person you know." | Pull back; 2.24 m cube beside a 1.75 m figure | calc |
| 20–27 | "So a trillion should be a bit bigger, right?" | Hold on the billion. Silence for one beat | – |
| 27–36 | "Seventy-three feet. On every side." | Pull back; 22.4 m cube, billion cube at its foot | calc |
| 36–47 | "Spread a billion across a soccer pitch and it is thinner than two millimetres. Spread a trillion, and it comes up to here." | Same pitch twice; slab rises to 1.58 m beside a 1.61 m figure | F8, F10 |
| 47–55 | "And that is about half of all the hundred-dollar bills in circulation, anywhere." | Second identical slab ghosts in | F7 |

"Taller than any person you know" is safe at 7 ft 4 in for nearly everyone, but "taller than a basketball player" is not. The last line needs the on-screen date "Fed, end of 2025".

**On-screen source line (last 3 s):** "Note size: U.S. Bureau of Engraving and Printing. Circulation: Federal Reserve, 31 Dec 2025. Pitch: FIFA. Assumes tightly packed new $100 notes."

## 8. Do not say

- "All the money in the world" or "all the cash in America". F7 is $100 notes only; total US currency in circulation was about $2,394.9 billion `[official]`, opened.
- "This is how the Fed stores it." We have no source for that.
- "A stack would reach the space station" without "more than twice as far as".
- Any named person's wealth or a national debt figure, unless freshly sourced on publishing day.

## 9. Open by hand before publishing

Done on 24 December: note weight and mile-high stack, the $1,988.8 billion figure, and the reproduction rules. Still to open:

1. The archived BEP page in F2: 0.0043 in. The mile-high stack figure agrees with it to within 1.6%.
2. A current page for the note size, 6.14 x 2.61 in
3. https://www.cdc.gov/nchs/fastats/body-measurements.htm: 63.5 in. The site refused an automated visit.
4. FIFA stadium guidelines section 5.3: 105 x 68 m

## 10. Publishing notes that affect the pilot

- **This exact question has been answered many times.** PageTutor's SketchUp version (https://pagetutor.com/trillion, 2009) uses double-stacked $100M pallets with a red human figure; Gizmodo, CNBC and Finance Monthly all have versions. `[third-party]`, seen. Do not copy the pallet-field-with-red-figure composition. The cube progression, the pitch depth and the "half of all hundreds" line are our way in.
- **45–60 s is fine for a pilot but too short for TikTok rewards**, which need more than one minute (see `PLATFORM_POLICIES.md`). That does not matter until 10,000 followers.
- **Voice.** A human voice avoids most AI-label questions. Realistic synthetic speech needs a disclosure on Meta, and should be labelled on TikTok.
