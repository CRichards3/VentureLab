# Idea scorecard: 24 ideas

## How to read this
**The evidence is search results, not pages**, except where a line says "opened". Almost everything here comes from search listings and the search tool's own summary of them. I did not open the linked pages. Where a summary covered several pages, I linked the page it most likely came from. Check a price or legal point on the live page before relying on it. `EVIDENCE_LOG.md` lists what to check.

**Tags**, all accessed 2026-12-24: `official` (government, court, utility), `vendor` (its own site or store listing), `third-party` (directory, review, press), `competitor-authored` (a seller describing its market), `forum`, `estimate` (my assumption). Prices I suggest, conversion rates and costs are always estimates.

**Scores** run 1 (bad) to 5 (good) and are my judgement.

| Score | Weight | 1 means | 5 means | Why this weight |
|---|---|---|---|---|
| Demand evidence | 25 | Nobody visibly pays or is forced to do it | A rule forces it *and* people visibly pay | Most solo products fail here |
| Customer acquisition | 25 | Paid ads against big brands | A public list of buyers you can contact cheaply | You have no stated audience, so reach matters as much as demand |
| Differentiation | 15 | Good free or near-free versions exist | No direct product found | Matters, but small trades will switch for a better fit |
| Solo feasibility | 15 | Needs a team, licence or closed systems | Plain deterministic software | You are an engineer, so this rarely decides it |
| Operating economics | 10 | Stock, returns or heavy inference | Near-zero cost per sale | Most ideas here are cheap to run, so it separates few |
| Time to MVP | 10 | Hardware or many integrations | One screen and one document | A slow start hurts less than no buyers |

Total = sum of weight × score ÷ 5, out of 100. `score.py` calculates it from `scores.csv`. Ties break on demand, then acquisition.

**Confidence** is how sure I am of the *evidence*, not of success. High confidence can mean "clearly a bad market".

**Do not over-read small gaps.** Ranks 5 to 13 sit within 5 points, and one changed score moves a total by 2 to 5 points.

## Ranking
<!-- RANKING -->
| Rank | Idea | Customer | Demand | Differ. | Feasible | Acquire | Economics | MVP | **Total** | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Water-quality report builder (CCR) | Operators of small community water systems | 4 | 3 | 4 | 4 | 4 | 4 | **77** | Med |
| 2 | DIY reserve-study workbook | Volunteer boards of small self-managed HOAs | 4 | 2 | 4 | 3 | 5 | 5 | **73** | Med |
| 3 | Kitchen-exhaust cleaning report | Owner-operator hood cleaners | 3 | 2 | 4 | 4 | 4 | 5 | **71** | Med |
| 4 | Fence-contractor quoting kit (seed) | Small fence contractors | 4 | 2 | 4 | 3 | 4 | 4 | **69** | Med |
| 5 | EU product-safety file maker (GPSR) | Handmade sellers shipping to the EU | 3 | 3 | 4 | 3 | 4 | 4 | **67** | Low |
| 6 | Backflow test-form filler | Independent backflow testers | 4 | 2 | 2 | 4 | 4 | 3 | **66** | Med |
| 7 | Offline Mac exhibit binder | Solo attorneys and paralegals on Macs | 3 | 2 | 5 | 2 | 5 | 5 | **66** | Med |
| 8 | California balcony-inspection report assembler | Small engineering and architecture firms | 3 | 4 | 3 | 3 | 4 | 3 | **65** | Low |
| 9 | "The tide that day" print | Gift buyers with a beach and a date | 3 | 3 | 5 | 2 | 3 | 5 | **65** | Low |
| 10 | Accessible agenda-packet builder | Clerks of special districts and small towns | 4 | 2 | 3 | 3 | 4 | 3 | **64** | Med |
| 11 | Pool-permit sheet for fence contractors | Fence contractors in one metro | 4 | 2 | 3 | 3 | 3 | 4 | **64** | Low |
| 12 | Chimney inspection report writer | Owner-operator chimney sweeps | 3 | 2 | 4 | 3 | 4 | 4 | **64** | Med |
| 13 | Court-interpreter claim calculator | Freelance court interpreters | 2 | 3 | 4 | 3 | 4 | 4 | **62** | Low |
| 14 | Property inspection reports (seed) | Small landlords | 4 | 1 | 4 | 2 | 3 | 5 | **61** | High |
| 15 | Lead-safe renovation job binder (RRP) | Renovators and painters in pre-1978 homes | 3 | 1 | 4 | 3 | 3 | 5 | **61** | Med |
| 16 | Family logic-puzzle book | Gift buyers for puzzle-loving relatives | 2 | 4 | 4 | 2 | 4 | 4 | **60** | Low |
| 17 | Cottage-food label and batch sheet | Home bakers and hobby food makers | 3 | 2 | 4 | 2 | 3 | 5 | **59** | Low |
| 18 | Personalised map and route prints (seed) | Runners/cyclists/couples buying gifts | 4 | 1 | 4 | 1 | 3 | 5 | **56** | High |
| 19 | Offline caption auditor for meeting video | Local-government media staff | 3 | 1 | 4 | 2 | 4 | 4 | **56** | Med |
| 20 | Estate-sale lot sheet and tag printer | Small estate liquidators | 2 | 2 | 3 | 3 | 4 | 3 | **54** | Low |
| 21 | Property-tax appeal evidence packet | Homeowners who think they are over-assessed | 4 | 2 | 2 | 2 | 3 | 2 | **52** | Med |
| 22 | Backyard Studio fit/cost/scope packet (seed) | Homeowners planning a yard project | 3 | 2 | 3 | 2 | 3 | 3 | **52** | Med |
| 23 | Product video from supplied photos (seed) | Small online sellers | 3 | 1 | 3 | 1 | 2 | 4 | **44** | High |
| 24 | Desk departure board | Commuters and train enthusiasts | 2 | 3 | 2 | 2 | 1 | 1 | **39** | Low |
<!-- /RANKING -->

### Does the order survive different weights?
"Demand-heavy" puts 40 on demand. "Builder-friendly" puts 45 on feasibility and time to MVP combined. The first two places hold in all three. The backflow idea swings most.

<!-- SENSITIVITY -->
| Idea | Base rank | equal | demand-heavy | builder-friendly |
|---|---|---|---|---|
| Water-quality report builder (CCR) | 1 | 1 | 1 | 1 |
| DIY reserve-study workbook | 2 | 2 | 2 | 2 |
| Kitchen-exhaust cleaning report | 3 | 3 | 5 | 4 |
| Fence-contractor quoting kit | 4 | 5 | 3 | 6 |
| EU product-safety file maker (GPSR) | 5 | 6 | 9 | 7 |
| Backflow test-form filler | 6 | 12 | 4 | 19 |
| Offline Mac exhibit binder | 7 | 4 | 10 | 3 |
| California balcony-inspection report assembler | 8 | 8 | 11 | 14 |
| "The tide that day" print | 9 | 7 | 13 | 5 |
| Accessible agenda-packet builder | 10 | 13 | 6 | 17 |
| Pool-permit sheet for fence contractors | 11 | 14 | 7 | 15 |
| Chimney inspection report writer | 12 | 9 | 12 | 8 |
| Court-interpreter claim calculator | 13 | 10 | 19 | 9 |
| Property inspection reports | 14 | 15 | 8 | 11 |
| Lead-safe renovation job binder (RRP) | 15 | 16 | 15 | 12 |
| Family logic-puzzle book | 16 | 11 | 20 | 10 |
| Cottage-food label and batch sheet | 17 | 17 | 16 | 13 |
| Personalised map and route prints | 18 | 18 | 14 | 16 |
| Offline caption auditor for meeting video | 19 | 19 | 18 | 18 |
| Estate-sale lot sheet and tag printer | 20 | 20 | 22 | 20 |
| Property-tax appeal evidence packet | 21 | 22 | 17 | 23 |
| Backyard Studio fit/cost/scope packet | 22 | 21 | 21 | 21 |
| Product video from supplied photos | 23 | 23 | 23 | 22 |
| Desk departure board | 24 | 24 | 24 | 24 |
<!-- /SENSITIVITY -->

**Stress test on first place:** if water operators turn out happy with the free EPA template, demand and acquisition both drop to 3 and the total falls from 77 to 67. That is level with fifth. The lead depends on one unproven assumption.

## Profiles

### 1. Water-quality report builder (CCR) — 77
- **What:** turn lab results into the annual water-quality report ("Consumer Confidence Report") that community water systems must send customers.
- **Customer, pain, frequency:** operators of small systems. Yearly; systems serving 10,000 or more must distribute twice a year ([Mass.gov](https://www.mass.gov/info-details/epa-2027-consumer-confidence-report-rule-revisions) `official, 2026-12-24`). Revised rules start 1 January 2027, first affecting reports due 1 July 2027 ([EPA crosswalk](https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf) `official, 2026-12-24`).
- **Willingness to pay:** one vendor lists $299, $699 and $1,499 per report ([TapWaterData](https://www.tapwaterdata.com/ccr/ccr-software-pricing) `vendor, 2026-12-24`). That shows an asking price, not sales.
- **Alternatives:** the EPA's free iWriter, which that same vendor says some systems should use instead of paying; free help from state and rural water groups ([Washington DOH](https://doh.wa.gov/tr/node/5572) `official, 2026-12-24`); a Florida template ([FL Health](https://hillsborough.floridahealth.gov/wp-content/uploads/sites/30/2026/03/Final-2025-CCR-Template-And-Instructions.pdf) `official, 2026-12-24`). I found no operator complaints.
- **Build, running cost, upkeep:** medium. Contaminant table, unit conversion, required wording, state variants, PDF. Near-zero running cost. Upkeep is rule changes.
- **Distribution and friction:** EPA offers downloadable system data ([ECHO](https://echo.epa.gov/node/422) `official, 2026-12-24`), but I could not confirm it includes contact details. Friction: cautious public buyers and a free alternative.
- **Economics:** $149 per report leaves about $144 after card fees. 100 systems is about $14,400 a year before support `estimate`.
- **Risks:** a wrong contaminant statement is a public compliance error. The operator must review and sign off. EPA data is public.
- **Fastest disproof:** hand-build three reports from published ones, then contact 40 small systems before spring. Fail if fewer than 4 would pay $99 or more, or most say the free template is fine.

### 2. DIY reserve-study workbook — 73
- **What:** a guided tool that lists shared components, projects 30 years of repair costs and prints a board-ready funding plan.
- **Customer, pain, frequency:** volunteer boards of small associations, yearly at budget time. A trade body lists 12 states requiring reserve studies or schedules for condominiums ([CAI, June 2026](https://www.caionline.org/getmedia/2caa5b0d-8693-49f6-b2ca-fd6a5b06fb62/Summary-of-State-Reserve-Fund-LawsJune2026.pdf) `third-party, 2026-12-24`).
- **Willingness to pay:** guides put a professional study for a small association at about $1,500 to $3,500 ([PropFusion](https://www.propfusion.com/hoa-reserve-study/how-much-do-hoa-reserve-studies-cost) `competitor-authored, 2026-12-24`).
- **Alternatives:** a $499 DIY kit ([Association Reserves](https://www.reservestudy.com/services/do-it-yourself-reserve-study-kit/) `vendor, 2026-12-24`); its uPlanIt tool at $399 ([same firm](https://reservestudy.com/uplanit) `vendor, 2026-12-24`); spreadsheets at $59.99 to $79.99 ([Gumroad](https://adamboesel.gumroad.com/l/uNrpQ) `vendor, 2026-12-24`); a free percent-funded calculator ([Boardstack](https://boardstack-web.pages.dev/free/reserve-fund-calculator/) `vendor, 2026-12-24`).
- **Build, running cost, upkeep:** low to medium, all arithmetic, no servers needed. Upkeep is cost tables and state notes.
- **Distribution and friction:** search and HOA forums. Boards decide slowly, by vote, and change members.
- **Economics:** $149 once leaves about $144 `estimate`. Repeat sales are weak unless yearly updates are sold.
- **Risks:** some states want an independent preparer. Hawaii's 2026 law does, with a waiver for some associations under 20 units ([HB 1824](https://data.capitol.hawaii.gov/sessions/session2026/bills/HB1824_CD1_.pdf) `official, 2026-12-24`). Never call the output a professional reserve study.
- **Fastest disproof:** a landing page with a sample plan plus 10 board interviews. Fail if boards say only a professional's signature counts, or if the $60 spreadsheet is good enough.

### 3. Kitchen-exhaust cleaning report — 71
- **What:** photos in, dated before/after report and deficiency list out, before the crew leaves.
- **Customer, pain, frequency:** hood cleaners, every job. Utah's fire marshal expects a completion or deficiency report with before and after photos ([Utah](https://firemarshal.utah.gov/licensing-and-certification/kitchen-exhaust-duct-cleaning-systems-2) `official, 2026-12-24`). New York tells restaurants to ask for time-stamped photos ([FDNY](https://www.nyc.gov/assets/fdny/downloads/pdf/business/Support/fire-safety-in-commercial-cooking-locations.pdf) `official, 2026-12-24`).
- **Willingness to pay:** HoodOps is listed at $99 a month ([GetApp](https://www.getapp.com/all-software/a/hoodops/) `third-party, 2026-12-24`).
- **Alternatives:** QuoteIQ from $29.99 a month ([QuoteIQ](https://myquoteiq.com/crm-for-hood-vent-cleaning/) `vendor, 2026-12-24`); Smart Service, no price found ([Smart Service](https://www.smartservice.com/industry/hood-cleaning-software) `vendor, 2026-12-24`). Two searches found **no** cleaner complaining about paperwork.
- **Build, running cost, upkeep:** low. Photo handling, checklist, PDF. Photos can stay on the phone. Little upkeep.
- **Distribution and friction:** some fire departments publish contractor lists ([Bryan, TX](https://docs.bryantx.gov/fire/Commercial-Hood-Contractor-Contact-List.pdf) `official, 2026-12-24`), so a call list is possible. Friction: owners work nights and may already use a general field app.
- **Economics:** $29 a month leaves about $27.80; 100 customers is about $2,780 a month `estimate`.
- **Risks:** NFPA text is copyrighted, so do not reproduce it. One vendor's claim that NFPA 96 now requires digital records is unconfirmed. Photos may show private premises.
- **Fastest disproof:** call 20 cleaners from public lists and offer to turn last night's photos into a report free. Fail if fewer than 5 send photos or none would pay $29.

### 4. Fence-contractor quoting kit — 69
- **What:** draw the line, get posts, panels, concrete, price and a customer quote.
- **Customer, pain, frequency:** small fence contractors, several quotes a week `estimate`.
- **Willingness to pay:** the clearest price evidence of any seed. Fence Cloud $175 a month ([SourceForge](https://sourceforge.net/software/product/Fence-Cloud/) `third-party, 2026-12-24`), Fence Forger $160 ([Capterra](https://www.capterra.com/p/10040512/Fence-Forger/) `third-party, 2026-12-24`), Visual Fence Pro $150 ([Capterra](https://www.capterra.com/p/10038635/Visual-Fence-Pro/) `third-party, 2026-12-24`), FenceTracer CA$180 ([Capterra](https://www.capterra.com/p/10045959/FenceTracer/) `third-party, 2026-12-24`).
- **Alternatives and complaints:** QuoteIQ starts at $29.99 ([QuoteIQ](https://myquoteiq.com/top-10-fencing-estimating-software-in-2026/) `competitor-authored, 2026-12-24`), so "cheaper" alone is not a position. No complaints surfaced. My search did not surface Fenceworks.ai or its free tier, which `DECISIONS.md` mentions.
- **Build, running cost, upkeep:** medium. Geometry and materials logic, no servers needed. Users maintain their own prices.
- **Distribution and friction:** business listings, calls, supplier counters. Setting up a price list is the main barrier.
- **Economics:** $49 a month leaves about $47; 50 customers is about $2,360 a month `estimate`.
- **Risks:** a material error costs the contractor money. State the assumptions on every quote.
- **Fastest disproof:** re-quote three past jobs each for 8 contractors. Fail if the material count is off by more than 5%, or fewer than 2 would pay $49.

### 5. EU product-safety file maker (GPSR) — 67
- **What:** a questionnaire by product type that produces the risk assessment, technical file and label text.
- **Customer, pain, frequency:** handmade sellers shipping to the EU, once per product type plus updates. There is no general craft or micro-business exemption ([Craftybase](https://craftybase.com/blog/what-is-gpsr) `vendor, 2026-12-24`). One seller thread is titled "Total Nightmare" ([Shopify Community](https://community.shopify.com/t/eu-ni-general-product-safety-regulations-gpsd-gpsr-total-nightmare/338849/11) `forum, 2026-12-24`).
- **Willingness to pay:** EaseCert lists a technical file at €400 ([EaseCert](https://easecert.com/a/s/products/gpsr-technical-file-documentation) `vendor, 2026-12-24`); a Fiverr seller offers documentation and labels at $20 to $50 ([Fiverr](https://fiverr.com/osanda_c/help-prepare-gpsr-technical-documentation-and-labels-for-eu-marketplaces) `vendor, 2026-12-24`).
- **Alternatives:** a free label tool ([Maker Label Studio](https://maker-label-studio.vercel.app/gpsr-label/) `vendor, 2026-12-24`), and simply not shipping to the EU. I found no dedicated file generator, though I only searched twice.
- **Build, running cost, upkeep:** low to medium. The hard part is a sound hazard library for each craft. Upkeep is following guidance.
- **Distribution and friction:** Etsy and craft groups, search. Friction: sellers still need an EU Responsible Person, which this does not supply.
- **Economics:** $39 for up to 10 products leaves about $37.50 `estimate`. Mostly one-off.
- **Risks:** highest liability of the top five. Avoid toys, cosmetics and electricals. EU rules are being simplified, but I found no GPSR exemption for micro-businesses.
- **Fastest disproof:** make a $39 candle-only pack and show it to 20 sellers. Fail if fewer than 3 buy, or most have stopped selling to the EU.

### 6. Backflow test-form filler — 66
- **What:** enter a test once, get each water provider's own form filled in, plus due-date reminders.
- **Customer, pain, frequency:** independent testers, daily in season. Tampa wants results within seven days ([Tampa](https://www.tampa.gov/water/water-quality/backflow-testing) `official, 2026-12-24`).
- **Willingness to pay:** testers already pay portal fees: $10 per passing test in Longmont ([Longmont](https://longmontcolorado.gov/wp-content/uploads/2026/02/Backflow-Website-FAQs-SC-Edits-2026.pdf) `official, 2026-12-24`), $14.95 in Broomfield ([Broomfield](https://broomfield.org/DocumentCenter/View/50283) `official, 2026-12-24`), $18 in Portland, Maine ([PWD](https://www.pwd.org/wp-content/uploads/2026/01/VEPO_Inspector_Letter_Final_1.22.2026.pdf) `official, 2026-12-24`). Those fees are compulsory, so they do not prove demand for another tool.
- **Alternatives:** C3Backflow from $15 a month ([Capterra](https://www.capterra.com/p/165034/C3Backflow/) `third-party, 2026-12-24`), Syncta from $29 ([Capterra](https://www.capterra.com/p/208106/Syncta/) `third-party, 2026-12-24`), Backflow Assistant $9.99 ([App Store](https://apps.apple.com/ca/app/the-backflow-assistant/id6746165015) `vendor, 2026-12-24`). App reviews for Syncta are mixed.
- **Build, running cost, upkeep:** easy for one form, painful for hundreds. Upkeep is constant.
- **Distribution and friction:** some utilities publish tester information ([Colorado Springs](https://www.csu.org/Pages/BackflowTesters.aspx) `official, 2026-12-24`). Portals are replacing paper forms, which shrinks the need each year.
- **Economics:** $15 a month leaves about $14.25; 200 testers is $2,850 a month `estimate`.
- **Risks:** portal terms may ban automated entry. A wrong reading is a safety record error.
- **Fastest disproof:** ask 15 testers in one metro how many providers still accept a PDF. Fail if most volume already goes through mandatory portals.

### 7. Offline Mac exhibit binder — 66
- **What:** drop in a folder, get stamped, numbered exhibits with an index, all on your Mac.
- **Customer, pain, frequency:** solo attorneys and paralegals, each filing or production.
- **Willingness to pay:** PDF Page Number Stamper is $19 once, $99 for an office ([Flavio Copes](https://flaviocopes.com/apps/pdf-page-number-stamper/) `vendor, 2026-12-24`); PDF Splitter Pro is $99 ([CoolUtils](https://www.coolutils.com/PDFSplitterPro/Add-Bates-Stamps-to-PDF) `vendor, 2026-12-24`).
- **Alternatives:** Bundle Builder already offers exhibit stamps and an index ([App Store](https://apps.apple.com/app/id6780907186) `vendor, 2026-12-24`), which is close to this exact idea. Acrobat and PDF Expert also number pages.
- **Build, running cost, upkeep:** low. No servers. Upkeep is macOS updates and odd PDFs.
- **Distribution and friction:** Mac App Store search and legal blogs. Low volume and hard to reach directly.
- **Economics:** $39 once at a 15% store fee leaves about $33 `estimate`. No recurring income.
- **Risks:** a skipped page in a filing is serious. "Files never leave your Mac" is the real selling point.
- **Fastest disproof:** compare against Bundle Builder on one 200-page set. Stop if you cannot name two things it does badly.

### 8. California balcony-inspection report assembler — 65
- **What:** sampling calculator, photo log and report assembly for the state's balcony laws.
- **Customer, pain, frequency:** small engineering and architecture firms. Every six years for apartments, nine for condominiums ([Structure Magazine](https://www.structuremag.org/article/elevated-accountability-the-role-of-california-sb-326-sb-721-in-exterior-elevated-element-safety/) `third-party, 2026-12-24`).
- **Why software fits:** one law asks for at least 15% of each element type, the other for a 95%-confidence sample. Reports must cover condition, expected service life and photos, and later ones must include earlier reports ([SB 721](https://legiscan.com/CA/text/SB721/2017) `official, 2026-12-24`).
- **Willingness to pay:** unknown. Two searches found no prices for inspections or software.
- **Alternatives:** Word templates and general inspection apps `estimate`. I found no dedicated product, which could mean a gap or no market.
- **Build, running cost, upkeep:** medium. Large photo sets, statistics, city forms such as [Oakland's](https://www.oaklandca.gov/Planning-Building/Building-Inspections/Building-Inspections/Inspections-of-Balconies-Decks-and-other-Exterior-Elements) `official, 2026-12-24`.
- **Distribution and friction:** a small, findable set of firms. Engineers guard their report formats.
- **Economics:** $79 per report leaves about $76 `estimate`.
- **Risks:** first deadlines (January 2025 and 2026) have passed, so the rush may be over. Results conflict on who may sign condominium inspections.
- **Fastest disproof:** call 12 firms and ask how many reports they expect in 2027. Fail if most say under 10.

### 9. "The tide that day" print — 65
- **What:** the tide curve, moon and sunrise for one beach on one date, such as a wedding or a birth.
- **Customer, pain, frequency:** gift buyers, once per occasion.
- **Willingness to pay:** custom nautical chart prints sell from about $37.50 to $159 on Etsy ([Etsy](https://www.etsy.com/listing/843670000) `vendor, 2026-12-24`); a local tide calendar is $14.95 ([Hansen's](https://www.hansensurf.com/products/encinitas-2026-tide-calendar) `vendor, 2026-12-24`).
- **Alternatives:** a Maine tide poster by [Tideland Prints](https://reach.dog/shop/kit-supply-co/products/2025-tide-chart) `third-party, 2026-12-24`; free tide calendars ([Santa Monica Bay](https://cms.santamonicabay.org/?p=26744) `third-party, 2026-12-24`). I found no "your date, your beach" version, but Etsy is poorly covered by search.
- **Build, running cost, upkeep:** very low. NOAA covers over 3,000 US locations ([NOAA](https://tidesandcurrents.noaa.gov/PageHelp.html) `official, 2026-12-24`).
- **Distribution and friction:** Etsy, coastal shops, wedding venues. Discovery is the whole problem.
- **Economics:** $45 print, less about $15 printing, $7 shipping and $4.50 fees, leaves about $18.50 before ads `estimate`.
- **Risks:** say "predicted tide, not for navigation". Check the licence for non-US data. Easy to copy.
- **Fastest disproof:** list 5 real beaches on Etsy with a $30 ad cap. Fail if there are no sales in 300 visits.

### 10. Accessible agenda-packet builder — 64
- **What:** write the agenda once, publish an accessible web page and tagged PDF, instead of repairing PDFs later.
- **Customer, pain, frequency:** clerks, every meeting. Deadline 26 April 2027 for populations of 50,000 or more, 26 April 2028 for smaller places and special districts ([Federal Register](https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web) `official, 2026-12-24`).
- **Willingness to pay:** a vendor estimates accessible agendas add 20% to 40% to preparation time ([PublicInput](https://publicinput.com/wp/ada-compliance-in-public-meetings-risks-that-clerks-need-to-know/) `competitor-authored, 2026-12-24`). An SBA slide suggests roughly $6,000 to $12,000 upfront per small city ([SBA Advocacy](https://advocacy.sba.gov/?p=35072) `official, 2026-12-24`).
- **Alternatives:** Streamline's DocAccess and CivicPlus (search summary, no prices found).
- **Build, running cost, upkeep:** medium to high. Tagged PDF is fiddly, and packets include other people's scans.
- **Distribution and friction:** associations and clerk networks. Slow budgets, and the deadline already moved once.
- **Economics:** $49 a month leaves about $47 `estimate`.
- **Risks:** never promise legal compliance. Hosting public records adds duties.
- **Fastest disproof:** rebuild two real packets and show 10 clerks. Fail if attachments, not agendas, are most of the pain.

### 11. Pool-permit sheet for fence contractors — 64
- **What:** a short weekly list of new pool permits in one metro, sold to fence contractors. The premise that pools usually need a barrier is background knowledge I did not source `estimate`.
- **Customer, pain, frequency:** contractors wanting early leads, weekly.
- **Willingness to pay:** DataSignal lists $99 to $499 a month for Florida roofing permits ([DataSignal](https://datasignalai.pages.dev/contractors) `vendor, 2026-12-24`); Shovels lists $599 ([AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-acu5gjcotmk4c) `vendor, 2026-12-24`).
- **Alternatives:** over a dozen permit scrapers on Apify, one at $10 per 1,000 rows ([example](https://apify.com/larkmoor/us-building-permits) `vendor, 2026-12-24`). Raw data is a commodity.
- **Build, running cost, upkeep:** one city is easy. Each new city is another fragile feed.
- **Distribution and friction:** calls, plus the same buyers as the fence kit. Leads must turn into jobs quickly or they cancel.
- **Economics:** $49 a month leaves about $47 `estimate`. Capped by contractors per metro.
- **Risks:** homeowner names and addresses. Check portal terms and mail or call rules.
- **Fastest disproof:** hand-build four weekly sheets for 5 contractors. Fail if nobody books an estimate.

### 12. Chimney inspection report writer — 64
- **What:** guided inspection with photos, producing a plain-language homeowner report.
- **Customer, pain, frequency:** sweeps, most jobs in season.
- **Willingness to pay:** SweepNspect lists $49 a month, but looks like an early-access offer ([SweepNspect](https://sweepnspect-website.pages.dev/) `vendor, 2026-12-24`). Homeowners pay $150 to $1,000 for a Level 2 inspection ([Fixr](https://www.fixr.com/costs/chimney-inspection) `third-party, 2026-12-24`).
- **Alternatives:** Chimspect ([App Store](https://apps.apple.com/us/app/id1359289262) `vendor, 2026-12-24`), QuoteIQ from $29.99, a free ServiceTitan template ([ServiceTitan](https://www.servicetitan.com/templates/chimney-sweep/inspection-report) `vendor, 2026-12-24`). No complaints surfaced.
- **Build, running cost, upkeep:** low to medium, near-identical to the hood report.
- **Distribution and friction:** trade associations and calls. Avoid launching in autumn, their busy season `estimate`.
- **Economics:** $29 a month leaves about $27.80 `estimate`.
- **Risks:** NFPA 211 text is copyrighted. Reports can end up in insurance disputes.
- **Fastest disproof:** redo 5 old reports for 5 sweeps. Fail if none would swap their current method.

### 13. Court-interpreter claim calculator — 62
- **What:** log the assignment, apply that court's rules, fill in its claim form.
- **Customer, pain, frequency:** freelance interpreters, each assignment.
- **Why software fits:** rules differ by court. Northern Illinois pays no travel time under 50 miles ([ILND form](https://www.ilnd.uscourts.gov/_assets/_documents/_forms/_public/CONTRACT%20INTERPRETER%20LOCAL%20TRAVEL%20EXPENSE%20FORM.pdf) `official, 2026-12-24`); Idaho pays mileage after 30 miles and travel time after 40 ([Idaho](https://isc.idaho.gov/interpreters/Interpreter_Invoice-Instructions.pdf) `official, 2026-12-24`); Middle Florida counts travel in the day rate ([FLMD](https://www.flmd.uscourts.gov/sites/flmd/files/forms/flmd-2026-interpreter-claim-for-compensation-and-expenses-effective-07-01-2026.pdf) `official, 2026-12-24`).
- **Willingness to pay:** none found, and no complaints either. That is why demand scores 2.
- **Alternatives:** OneTerp, usage-priced ([Capterra](https://www.capterra.com/p/10048974/OneTerp/) `third-party, 2026-12-24`); interpretingWorks ([App Store](https://apps.apple.com/app/id6477602063) `vendor, 2026-12-24`); free court forms.
- **Build, running cost, upkeep:** low for five courts. Forms change, sometimes twice a year.
- **Distribution and friction:** interpreter associations. An interpreter who works for one court needs no tool.
- **Economics:** $9 a month leaves about $8.40; 300 users is about $2,530 a month `estimate`.
- **Risks:** case details are sensitive, so store them locally. Wrong claims to a court are serious.
- **Fastest disproof:** ask 10 interpreters how many courts they billed last quarter. Fail if the median is under 3.

### 14. Property inspection reports — 61
- **What:** dated move-in and move-out photo record for deposits.
- **Customer, pain, frequency:** small landlords, at each turnover.
- **Rule:** California AB 2801 requires photos at move-in, after move-out and after repairs that will be deducted ([San Francisco](https://www.sf.gov/upcoming-changes-to-security-deposit-laws-photograph-requirements) `official, 2026-12-24`). Results conflict on start dates.
- **Alternatives:** RentCheck, $1.00, $1.25 or $1.75 per unit a month after a 14-day trial, with no free plan shown ([RentCheck](https://www.getrentcheck.com/plan-pricing) `vendor, opened 2026-12-24`). A directory still lists a free plan for up to 10 units; that looks outdated ([TrustRadius](https://www.trustradius.com/products/rentcheck/pricing) `third-party, 2026-12-24`). myInspections has an $8 landlord plan and a free version ([Capterra](https://www.capterra.com/p/10029009/myInspections/) `third-party, 2026-12-24`). **This weakens the "no unit minimums" wedge in `DECISIONS.md`.**
- **Willingness to pay:** weak for small landlords. A phone camera also satisfies most of the need.
- **Build, running cost, upkeep:** low; already being prototyped.
- **Distribution and friction:** landlord forums and associations. Used a few times a year, so easily forgotten.
- **Economics:** $15 per turnover leaves about $14.25 `estimate`.
- **Risks:** photos of tenants' homes. Do not suggest it decides what may be deducted.
- **Fastest disproof:** ask 10 small landlords to compare it with RentCheck at $1 a unit. Fail if fewer than 4 prefer it.

### 15. Lead-safe renovation job binder (RRP) — 61
- **What:** checklist, photos and signed notices for work on pre-1978 homes, kept for three years.
- **Customer, pain, frequency:** renovators and painters, each qualifying job.
- **Rule and pain:** firms must keep records three years. ReArch paid $18,715 in 2026 over alleged violations ([Construction Owners](https://www.constructionowners.com/news/rearch-company-reaches-epa-settlement-over-lead-safety-violations-at-new-hampshire-housing-renovation) `third-party, 2026-12-24`).
- **Alternatives:** the EPA's free checklist ([EPA](https://www.epa.gov/lead/sample-renovation-recordkeeping-checklist) `official, 2026-12-24`); LeadSafe Job Binder at $7.99 a month ([App Store](https://apps.apple.com/app/id6792638807) `vendor, 2026-12-24`); Lead Masters, free ([App Store](https://apps.apple.com/us/app/lead-masters/id6470849379) `vendor, 2026-12-24`).
- **Willingness to pay:** capped near $8 a month by that app.
- **Build, running cost, upkeep:** low.
- **Distribution and friction:** training providers could bundle it. Many non-compliant firms do not see a problem.
- **Economics:** $49 a year leaves about $47 `estimate`.
- **Risks:** never claim it proves compliance. Some states run their own programmes.
- **Fastest disproof:** ask 5 RRP trainers whether they would hand it out. Fail if they already give paper forms and see no need.

### 16. Family logic-puzzle book — 60
- **What:** answer questions about your relatives, get a printable book of logic-grid puzzles that are proven to have one solution. The most original software here.
- **Customer, pain, frequency:** gift buyers, once a year.
- **Willingness to pay:** adjacent only. A cover-personalised crossword book is $11 ([Bookscloud](https://bookscloud.io/products/great-grandmas-book-of-crosswords-100-novelty-crossword-puzzles-paperback) `vendor, 2026-12-24`); Uncommon Goods sells a [personalised crossword print](https://uncommongoods.com/product/personalized-crossword-print) `vendor, 2026-12-24`.
- **Alternatives:** Fiverr makers of custom crossword books ([Fiverr](https://fiverr.com/nafretiti/create-custom-themed-crossword-puzzles) `vendor, 2026-12-24`). I found no custom logic-grid book.
- **Build, running cost, upkeep:** medium. A constraint solver and good clue wording. No paid inference.
- **Distribution and friction:** Etsy and puzzle groups. The questionnaire is work, and buyers must grasp the idea quickly.
- **Economics:** $24 download leaves about $23 `estimate`.
- **Risks:** family details, so generate in the browser. Awkward clues ruin gifts.
- **Fastest disproof:** make 5 for friends of friends at $15. Fail if recipients do not finish even one puzzle.

### 17. Cottage-food label and batch sheet — 59
- **What:** recipe in, state-correct label and batch record out. Suits bakers and honey or jam sellers.
- **Customer, pain, frequency:** home food sellers, each new product.
- **Rule:** states differ. Michigan wants sub-ingredients and metric weights ([Michigan](https://www.michigan.gov/mdard/food-dairy/cottage-food/labeling) `official, 2026-12-24`); Minnesota wants a set "homemade" notice ([Minnesota](https://extension.umn.edu/cottage-food/labeling-cottage-food-items) `official, 2026-12-24`).
- **Alternatives:** ReciPal ([ReciPal](https://www.recipal.com/nutrition-labels/cottage-foods) `vendor, 2026-12-24`), BulkWork Suite ([Scriptstribe](https://scriptstribe.com/production/cottage-food-calculator-suite.html) `vendor, 2026-12-24`), Etsy spreadsheets. No prices or complaints found.
- **Willingness to pay:** unproven, and these are small hobby budgets.
- **Build, running cost, upkeep:** low per state. 50 sets of rules is the upkeep.
- **Distribution and friction:** farmers' market groups and extension courses.
- **Economics:** $29 a year leaves about $27.80 `estimate`.
- **Risks:** a missed allergen can hurt someone.
- **Fastest disproof:** a free single-state tool. Fail if under 5% of users would pay $9 for saved labels.

### 18. Personalised map and route prints — 56
- **What:** posters of a place or a recorded route.
- **Customer, pain, frequency:** gift buyers and runners, once per event.
- **Willingness to pay:** proven. Etsy route posters run from about $14 to $56 ([Etsy](https://www.etsy.com/listing/1259302151) `vendor, 2026-12-24`).
- **Alternatives:** PathPosters ([Product Hunt](https://www.producthunt.com/posts/pathposters) `third-party, 2026-12-24`), Mapiful ([Trustpilot](https://au.trustpilot.com/review/www.mapiful.com) `third-party, 2026-12-24`), MyAdventureMaps ([Trustpilot](https://ie.trustpilot.com/review/myadventuremaps.com) `third-party, 2026-12-24`) and many Etsy shops. Crowded and easy to copy.
- **Build, running cost, upkeep:** low.
- **Distribution and friction:** paid ads or marketplace ranking against established sellers. This is what kills it.
- **Economics:** $40 less about $26 of printing, shipping and fees leaves $14 before ads `estimate`. One ad-driven sale can wipe that out.
- **Risks:** map-data attribution and Strava's terms were not checked.
- **Fastest disproof:** 5 listings with $50 of ads. Fail if ad cost per sale is over $14.

### 19. Offline caption auditor for meeting video — 56
- **What:** check a folder of caption files for gaps, speed and sync, fix the easy ones and export an audit list.
- **Customer, pain, frequency:** local-government media staff, each meeting plus old archives.
- **Rule:** the same accessibility rule and dates as idea 10. Video needs captions under it ([3Play](https://www.3playmedia.com/blog/ada-title-ii-for-public-entities/) `competitor-authored, 2026-12-24`).
- **Alternatives:** Subtitle Edit, free ([VideoHelp](https://www.videohelp.com/software/subtitle-edit) `third-party, 2026-12-24`); a Mac subtitle checker ([Flavio Copes](https://flaviocopes.com/apps/subtitle-checker/) `vendor, 2026-12-24`); free browser checkers.
- **Willingness to pay:** none found for checking alone. Buyers want captions made, not marked.
- **Build, running cost, upkeep:** low, runs locally.
- **Distribution and friction:** local-government media groups, slow purchasing.
- **Economics:** $199 a year leaves about $193 `estimate`.
- **Risks:** software cannot judge whether the words are right.
- **Fastest disproof:** audit 3 cities' public archives free. Fail if nobody asks for the rest.

### 20. Estate-sale lot sheet and tag printer — 54
- **What:** photograph items by room, get price tags, lot sheets and a family settlement report.
- **Customer, pain, frequency:** small estate liquidators, each sale.
- **Alternatives and price:** PROSALE from $29 a month with inventory and label printing ([Software Advice](https://www.softwareadvice.com/retail/prosale-profile) `third-party, 2026-12-24`); Xpert Auction at $295 per user ([Capterra](https://www.capterra.com/p/146086/Xpert-Auction-Software/) `third-party, 2026-12-24`).
- **Willingness to pay:** thin. The only complaint found was slow photo uploads in PROSALE.
- **Build, running cost, upkeep:** medium. Label printers and offline sync. Pricing items is judgement, not software.
- **Distribution and friction:** public sale directories make them findable `estimate`. Habits are strong.
- **Economics:** $19 a month leaves about $18 `estimate`.
- **Risks:** photos of a deceased person's belongings, and money owed to families.
- **Fastest disproof:** attend 3 local sales and watch setup. Fail if tagging is not among the top two time costs.

### 21. Property-tax appeal evidence packet — 52
- **What:** flat-fee comparable-sales packet for a homeowner to file.
- **Customer, pain, frequency:** homeowners, yearly, in a short window.
- **Willingness to pay:** Ownwell is reported to take 25% to 35% of savings ([Money Crashers](https://www.moneycrashers.com/ownwell-review/) `third-party, 2026-12-24`). Reviews complain about billing and cancellation ([Trustpilot](https://www.trustpilot.com/review/ownwell.com?page=2) `third-party, 2026-12-24`).
- **Alternatives:** AppealDesk's $49 packet, which is this exact idea ([AppealDesk](https://www.appealdesk.com/blog/ownwell-pricing-review) `competitor-authored, 2026-12-24`). Counties point out that appealing is free ([AJC](https://www.ajc.com/news/2025/07/some-companies-offer-paid-help-with-taxes-county-officials-say-its-free) `third-party, 2026-12-24`).
- **Build, running cost, upkeep:** high. Sales data differs by county and may need a licence `estimate`.
- **Distribution and friction:** expensive consumer search ads, one short season.
- **Economics:** $49 leaves about $47 before sales data and ads `estimate`.
- **Risks:** some states regulate paid tax representatives. Check before offering advice.
- **Fastest disproof:** build 10 packets by hand in one county. Fail if fewer than 6 show a real case.

### 22. Backyard Studio fit/cost/scope packet — 52
- **What:** will it fit, roughly what will it cost, and a scope contractors can bid on.
- **Customer, pain, frequency:** homeowners, perhaps once a decade `estimate`.
- **Willingness to pay:** real for design. Yardzen lists packages from $995 to $1,995 ([Yardzen](https://yardzen.com/packages) `vendor, 2026-12-24`). Nothing found shows people paying for a *scope packet* without a designer.
- **Alternatives:** free or cheap apps such as Yard AI ([App Store](https://apps.apple.com/us/app/id6747615328) `vendor, 2026-12-24`) and iScape, listed at $29.99 a month for Pro ([Dupple](https://dupple.com/learn/best-ai-landscape-design-tools) `third-party, 2026-12-24`); free contractor estimates.
- **Build, running cost, upkeep:** medium to high. Local costs, setbacks and rules go stale.
- **Distribution and friction:** a new customer every time, against funded brands.
- **Economics:** $79 leaves about $76 before ads `estimate`.
- **Risks:** wrong cost or setback figures cause real harm. Contractors may ignore the packet.
- **Fastest disproof:** give 5 finished packets to 10 contractors. Fail if fewer than 5 would bid from one without a visit first.

### 23. Product video from supplied photos — 44
- **What:** short product clips from still photos.
- **Customer, pain, frequency:** small online sellers, each product.
- **Alternatives:** Shopify's AI Product Video app from $0.99 a month ([Shopify](https://apps.shopify.com/ai-product-video) `vendor, 2026-12-24`); Animate Product AI from $6.50 ([Shopify](https://apps.shopify.com/animate-image) `vendor, 2026-12-24`); CapCut and Amazon have free options ([HeyGen roundup](https://www.heygen.com/blog/best-ai-video-tools-ecommerce-product-videos) `competitor-authored, 2026-12-24`).
- **Willingness to pay:** exists, but falling prices take it away. One review says Creatify retired its standalone product-video tool in 2026 (search summary).
- **Build, running cost, upkeep:** template video is cheap. Matching generated video needs heavy paid inference, which the brief rules out.
- **Distribution and friction:** app stores full of rivals.
- **Economics:** $9 a month leaves about $8.40 before rendering `estimate`.
- **Risks:** supplied-photo rights, and motion that misrepresents the product.
- **Fastest disproof:** show 10 sellers your clip beside a $0.99 app's. Fail if they cannot tell why yours costs more.

### 24. Desk departure board — 39
- **What:** a small physical board showing your next trains.
- **Customer, pain, frequency:** commuters and train fans, one purchase.
- **Willingness to pay:** one eBay seller lists a UK version at about £85 ([eBay](https://www.ebay.com/itm/157621697848) `vendor, 2026-12-24`).
- **Alternatives:** a phone. No consumer rivals surfaced, but the search was thin.
- **Build, running cost, upkeep:** high. Parts, assembly, certification, shipping, returns, and a data feed that must work for years.
- **Distribution and friction:** marketplaces and hobby press.
- **Economics:** $119 less about $84 of parts, shipping and fees leaves $35 before returns `estimate`.
- **Risks:** electrical safety and radio approval, feed licences, stock.
- **Fastest disproof:** a pre-order page with a rendered image clearly marked as a concept. Fail under 20 sign-ups in 500 visits.

## Searched and left out
- **Farriers:** at least four dedicated apps, one with a free tier ([FarrierPlanner](https://www.capterra.com/p/10183106/FarrierPlanner/) `third-party, 2026-12-24`).
- **Piano tuners:** Gazelle, Mazurka Suite at $29.99 a month ([Mazurka](https://mazurka-suite.web.app/) `vendor, 2026-12-24`), PianoCal and Vivace already share a small trade.
- **Church bookkeepers:** ChurchTrac is listed from $9 a month ([Capterra](https://capterra.com/p/125787/ChurchTrac/) `third-party, 2026-12-24`). People do complain about Aplos price rises, but a cheap switch exists.
- **Small cemeteries:** Cemify from $799 a year ([Cemify](https://www.cemify.com/learn/pricing) `vendor, 2026-12-24`), but Everspot is listed as free.
