# Startup validation briefing: Postline and Hachure

24 December 2026. Branch `claude/focused-dirac-8hrfna`, because this cloud environment assigns its own branch name in place of `claude/startup-validation`. Nothing was merged into `main`.

## 1. Executive summary

**Pursue Postline, but only as far as ten conversations with fence yards. Run Hachure beside it as a small test with a $75 limit.**

- **Neither has a customer.** Nobody outside this project has used either one. Everything below is preparation for finding out.
- **Postline** could become a real small business: $149 a month per yard, and seven yards make $1,000 a month. The danger is that Simpson Strong-Tie and Fence Cloud already offer suppliers something close, and we found no yard complaining.
- **Hachure** is the faster way to a first $100. Five sales at $29 leave about $129. It is a crowded market, and a family buys its lake once, so it is more likely a side income than a company.
- **Before either, spend one hour on Plainwater.** Of all six experiments it still has the best evidence: a legal deadline and a published $325 fee. The open question is whether EPA's free iWriter tool covers the 2027 rule. You need a browser for that: https://sdwis.epa.gov/ccriwriter
- **Both products work, tested end to end on a Linux machine.** They should run on your Mac, which I could not try. Neither takes payments, sends email or is online.

The biggest weakness of this work: web pages were mostly closed to the research tools, so most facts come from search results, not from reading the page. Each source is marked. Open a page before you quote it to anyone.

## 2. What was actually built

### Postline, for fence supply yards

A yard puts the planner on its own website. A homeowner draws the fence, gets a parts list in the yard's own product codes, and sends it. The yard sees a counted request, not a sketch.

| Works now | Not there yet |
|---|---|
| Three invented yards, each with its own look, stock and rules | Real yards, real prices |
| Drawing on a phone or laptop, gates, corners, waste, shipping packs | Address search or satellite map |
| Parts list as PDF and CSV, quote request with reference number | **Emails are only written to a folder, not sent** |
| Yard desk: requests, prices, spreadsheet import, rules, logo and colors | One password opens every yard. Needs separate logins before a second customer |
| Two lines of code that put it on any website | Hosting, backups, privacy notice |
| A server that recounts every request itself | Link to the yard's till software |

Quantities follow published rules set out in `experiments/fence-quotes/CALCULATIONS.md`, with one job worked by hand and matched to the app. **No fence professional has checked them.** That is what a yard's five old quotes are for.

### Hachure, personal map prints

| Works now | Not there yet |
|---|---|
| Studio: find a lake or town, or paste coordinates, choose one of 20 drawings, 20 color sets, 12 letterings, borders, markers and sizes from 5×7 to 24×36 inches, and see it live | Anything for buyers online |
| Files: print-ready PDF with 1/8 inch bleed, 300 dpi PNG, SVG | SVG should not be sold until a lawyer agrees (section 16) |
| Batch orders from a spreadsheet or order file | Automatic Etsy import |
| **31 finished artworks**, each with print files | Not one has been printed on paper |
| Practice shop: 12 products you can personalise, basket, proof, approval, files, seller desk | **Takes no money.** Checkout is a rehearsal. No address lookup: the buyer types an address, you find it on a map and paste the coordinates |
| 12 complete Etsy listings, 10 pictures each | Not posted. Etsy asks for a real photo of the item, so print one first |

## 3. Screenshots

**Postline.** All 13 are in `experiments/fence-quotes/screenshots/`, names starting `yard-`.

| Drawing a fence | On a phone | The yard's desk |
|---|---|---|
| ![Planner on a laptop](experiments/fence-quotes/screenshots/yard-draw-laptop.png) | ![Planner on a phone](experiments/fence-quotes/screenshots/yard-phone-yard.png) | ![Request at the yard desk](experiments/fence-quotes/screenshots/yard-desk-request.png) |

**Hachure.** The rest are in `experiments/map-prints/screenshots/` and `experiments/map-prints/collection/previews/`.

| Shop | Product page | Studio |
|---|---|---|
| ![Practice shop](experiments/map-prints/screenshots/shop-home.png) | ![Product on a wall](experiments/map-prints/screenshots/shop-product-wall.png) | ![Studio](experiments/map-prints/screenshots/app-lake.png) |

| | | |
|---|---|---|
| ![Squam Lake](experiments/map-prints/collection/previews/26-squam.jpg) | ![This corner](experiments/map-prints/collection/previews/18-this-corner.jpg) | ![Two homes](experiments/map-prints/collection/previews/15-two-homes.jpg) |

## 4. How to run them

You need Node 22 or newer, once, from [nodejs.org](https://nodejs.org).

| | Postline | Hachure |
|---|---|---|
| Easiest | In `experiments/fence-quotes`, double-click `Start Postline.command` | In `experiments/map-prints`, double-click `Start Hachure.command` |
| If macOS blocks it | Right-click the file, choose Open | Same |
| Terminal | `npm ci`, `npm run build`, `npm start` | Same |
| Address | http://localhost:4180 | http://localhost:4173 (add `/shop.html` for the shop) |
| Without Node, from the ZIP | Open `dist/yard.html` | Open `dist-shop/shop.html` for the shop, `dist/index.html` for the studio |

The first start takes a few minutes because it downloads parts. Later starts are quick. Close the Terminal window to stop.

**Try this first.** Postline: open a yard, drag a corner, add a gate, send the list, then open that yard's desk. Hachure: open the shop, choose the lake, type your own line, move the mark, and buy it with the sample buyer.

A new Hachure place needs the internet, because map data is fetched when you ask for it.

## 5. Market research findings

**Fence yards** (about 75 searches, 38 rivals, 37 prospects)
- At least five yards still ask customers to send a hand sketch, then count it themselves.
- At least five others have built their own calculator. So the need is real to some of them, and some will never need you.
- **Unknown, and the most important missing number:** how many fence requests a yard gets a week, and how long each takes.
- Selling season is January and February. By spring they are busy.

**Map prints** (46 rivals)
- Digital files run from $3 to $30. Paper runs from $10 to $85. Wood lake maps reach $570.
- Price follows the subject and the object, not the software. A named lake earns more than a street map.
- One search term shows 880 searches a month against 72,999 listings.
- The clearest lake-map shop has 13,700 sales in 11 years, about 1,250 a year.

Full reports: `commercial-validation/postline/MARKET_RESEARCH.md`, `commercial-validation/hachure/MARKET_RESEARCH.md`.

## 6. Competitive analysis

| Product | Watch most | Why it matters | Where there is room |
|---|---|---|---|
| Postline | **Simpson Strong-Tie Fence Planner** | Yards can license it with their own brand, codes and prices | It does not run on phones. It belongs to a hardware maker |
| Postline | **Fence Cloud** | Builds a yard's catalogue into its tool free | Serves contractors, not homeowners |
| Postline | MAPQX | $149 a month plus $1,500, white label | Seems to price by the foot, not by part |
| Hachure | GeoDigitalMaps, LakeboundShop | Lake maps with thousands of sales | Plain styles. Your own line is not the main thing |
| Hachure | Mapiful, Grafomap | Known names, $28 to $60 | Reviews complain of grainy print and late post |

**The gap for Postline is real but narrow:** no product we found has a phone drawing, the yard's own codes, a request sent to the yard, a public price and no tie to one maker. Rivals could close it quickly. **Hachure's gap is taste**, which anyone can copy.

Tables: `commercial-validation/postline/COMPETITORS.md`, `commercial-validation/hachure/COMPETITORS.md`.

## 7. Evidence for and against demand

| | For | Against |
|---|---|---|
| **Postline** | Yards built their own tools. Others publish worksheets and offer 24-hour counting. Several companies sell to suppliers | No yard found complaining. No published price a yard has paid. Two large free or licensed rivals |
| **Hachure** | Thousands of reviews on map gifts. One lake listing has 2,186 favorites | Nothing shows people pay more for this drawing style. Same lakes sell for $8 |

## 8. Recommended pricing

| | Start with | You keep | Assumes |
|---|---|---|---|
| **Postline** | $500 set-up, returned if they leave within 60 days, then **$149 a month** or $1,490 a year | About $101 a month per yard | One hour of support a month at $40 |
| **Hachure lake, shore, mountain file** | **$29** | About $25.80 | US Etsy fees, no ads |
| **Hachure couples or home file** | **$24** | About $21.27 | Same |
| Hachure 18×24 paper, later | $69 | Check a printer's real quote first | Costs came from third-party price checks |

No one has been shown these prices. `Postline pricing.xlsx` has the arithmetic with cells you can change.

## 9. Prospect lists

**37 fence suppliers in 22 states**, scored, with public contact pages, in `commercial-validation/postline/sales/Postline prospects.xlsx`. Each has its own first email in `OUTREACH_DRAFTS.md`. Scores are my judgement.

Start with these five: **Western Fence Supply** (Fort Myers FL), **All Star Fence** (Spokane WA), **Dallas Cedar and Lumber** (Garland TX), **AVO Fence & Supply** (Stoughton MA), **Legacy Builder Supply** (Pflugerville TX). Each one shows a hand count on its site and looks small enough to decide quickly.

Open each website first. They were read only through search results, and some details may be old.

Hachure has no named list. Its first people are families at one lake you know, that lake's association, and two agents who sell there.

## 10. Catalogs and sales materials

| Postline, in `commercial-validation/postline/sales/` | Hachure, in `commercial-validation/hachure/` |
|---|---|
| Slides, one-page PDF | 12 listings: `sales/ETSY_LISTINGS.md` and `sales/etsy-listings.csv` |
| First emails, follow-ups, voicemail | 120 listing pictures: `etsy-images/` |
| Discovery call and demo scripts | 31 artworks: PDFs in `experiments/map-prints/collection/print-files/`, 300 dpi PNGs in the ZIP |
| Objections, pilot proposal, onboarding checklist | `sales/SHOP_HELP.md`: printing, delivery, replies |
| Prospect and pricing workbooks | `BRAND.md`, `sales/STRATEGY.md`, `sales/FIRST_FIVE_CUSTOMERS.md` |

## 11. Honest comparison and ranking

| | Postline | Hachure |
|---|---|---|
| Fifteen measures, out of 75 | **39** | **37** |
| Better at | Repeat income, size, staying power | Speed, simplicity, low upkeep |
| Worse at | Slow to sell, costly if it counts wrong | Crowded, one-off, easy to copy |

**The totals are a tie and prove nothing.** The choice rests on repeat income and staying power. Scores are judgement, shown line by line in `commercial-validation/COMPARISON.md`.

**All six, in order:**
1. **Plainwater.** Best evidence. One question open.
2. **Postline.** Worth ten calls.
3. **Hachure.** Worth $75 and some evenings.
4. **Asfound.** Park. A rival costs $1 a unit.
5. **Backyard Studio.** Park. One idea in it could become a Postline feature.
6. **Specreel.** Stay out. Rivals are free.

The films are a different bet, on an audience, and were left alone.

## 12. Recommended business

**Postline, decided by ten conversations, not by more code.** Do not add features before a yard pays.

- **Carry on** if two of ten yards pay $500.
- **Stop** if fewer than three get five fence requests a week, or if most can have Simpson's or Fence Cloud's free and like it.

**If you dislike cold calling, tell yourself now.** Postline needs about forty hours of it. Hachure done happily beats Postline left undone.

## 13. How to earn the first $100

**Hachure is the quickest route.** Four $29 files leave about $103; five leave about $129. This is before the shop set-up fee and a test print, so plan on six or seven sales to clear $100.

1. Pick one lake you or a friend knows. Make its map in the studio.
2. Print it at 18×24 and photograph it on a real wall.
3. Open the Etsy shop. Turn off Offsite Ads. Post the twelve listings: $2.40.
4. Get the five couples and home pieces up by **5 January**, in time for Valentine's Day.
5. Show the lake print to ten people who go there. Say "$29" first, then listen.
6. Send one free map to that lake's association for a raffle.
7. Count strangers only. Friends are practice.

## 14. How to pursue the first $1,000

**Postline: two yards paying $500 each**, then seven yards for $1,000 every month.

1. Send five emails by hand, then five more the next week. Call two days after each.
2. Ask how many fence requests they had last week before showing anything.
3. Demo on their phone, using a job they quoted recently.
4. Offer the same price to everyone who scores 7 or more on the call sheet: $500, returned if they leave within 60 days.
5. Load their price list, then recount five of their old quotes. Fix every difference before it goes on their site.

**The arithmetic is sobering.** If 1 in 20 says yes, which is a guess, this list of 37 gives about two yards. Seven yards needs about 140 approaches. Set-up money can be returned, so do not count it as yours until day 61.

$1,000 from Hachure alone means about 39 files at $29.

## 15. A seven-day plan

| Day | Do | Time | Finished when |
|---|---|---|---|
| 1 | Check EPA's iWriter against the 2027 rule. Run both apps | 2 h | You know if Plainwater goes first |
| 2 | Open the first five yards' websites. Fill the brackets in five emails | 3 h | Five drafts you would sign |
| 3 | Send five emails. Order one 18×24 print | 2 h | Sent |
| 4 | Read Etsy's photo and AI rules. Open the shop, Offsite Ads off | 3 h | Shop open, nothing posted |
| 5 | Photograph the print. Post the five couples and home listings | 3 h | Five live |
| 6 | Call the five yards. Write down their words | 3 h | Five attempts |
| 7 | Post the lakes. Send five more yard emails. Read your notes | 3 h | You can say what one yard told you |

If day 1 is a holiday, start on the first working day. Yards will not answer between Christmas and New Year.

## 16. Risks and limits

**Of the evidence**
- Most research came from search results, not opened pages.
- Scores, conversion rates and minutes per order are guesses until you replace them.

**Of Postline**
- A wrong count costs someone money. No professional has checked it. Every list says the yard must confirm.
- A 2015 patent application on fence estimating (US 20150363950) turned up. Its status is unknown. Ask a lawyer before charging.
- One shared password, no email, no hosting. Fine for a demo, not for two customers.

**Of Hachure**
- Map data allows selling prints and pictures if the small credit line stays on. **Vector files are a grey area:** sell PNG and PDF, hold back SVG.
- The practice shop contains map extracts. If you ever put it online, read `commercial-validation/hachure/LICENSING.md`, section 9.
- Lakes under about 60 acres draw badly, and the finder can pick the lake next door. Look at every proof.
- Three artworks need care before you sell them: Chicago and Boston are crowded, and Hawaii's lines show small beads close up. None is among the 12 listings.
- The rooms are computer drawings. Etsy asks for at least one real, unedited photo. Print a copy, photograph it, and put that picture first.
- The live map source is a public preview service that asks not to be used in production. I judge a few orders by hand to be reasonable; replace it before growing or putting the tool online.
- The name has not been checked against trademarks.

**Of the testing**
- Tested in Chromium at laptop and phone sizes. Not in Safari or Firefox, on a real phone or on a real Mac.
- Passing now, from a clean copy: Postline 168 unit and 80 browser checks; Hachure 513 unit and 83 browser checks. A lake it had never seen, Champlain, was fetched and drawn live. These show the software does what it says, not that anyone wants it.

**Not done on purpose**
- The shared `preview/` homepage and web documents were not rebuilt, because other sessions use them. After merging, run `python3 shared/build_home.py && python3 shared/build_docs.py`.

## 17. Decisions I need from you

Every open question, including those for yards, buyers and a lawyer, is in `OPEN_QUESTIONS.md`.

| Decision | My advice |
|---|---|
| Will you make cold calls for two weeks? | If no, do Hachure only |
| Plainwater before Postline? | Yes, if iWriter does not cover the 2027 rule |
| Spend up to $75 on the Hachure test? | Yes: shop fee, listings, one print |
| Which lake first? | One where you know ten people |
| What name and postal address go on the emails? | US rules ask for a real one. A PO box counts |
| Pay a lawyer for an hour? | Only after a yard says yes. Ask about the patent and the pilot terms |
| Merge this branch? | Read it first. I have not opened a pull request |
