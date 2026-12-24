# Specreel: morning briefing

24 December 2026 · branch `claude/awesome-ptolemy-benje4` · nothing deployed, sent, bought or published

## 1. Executive summary

**You can now make a finished ad from ordinary product photos, and you have everything needed to try to sell one. You do not have evidence that anyone will pay.**

| Built | State |
|---|---|
| **Specreel Studio**, the app | Works from photo upload to MP4 on your own computer. Not yet tried on a Mac |
| **21 finished films** for 15 products | Twelve products start from real shop photos. All brands are invented |
| **Website** | Finished, opens from a file, works on phones. Needs your email address |
| **Pricing model, sales kit, 50 prospects** | Ready to use. Nobody has been contacted |

**My recommendation:** sell it as a service at **$149 an ad**. Do not build a subscription product. Give it 100 personal messages, and stop if nobody pays.

## 2. Honest assessment

**A reasonable side business. A weak main one, unless agencies order repeatedly.**

**For it**
- Finished ads like these are listed at $149 to $500 by at least four businesses.
- 93% of 2,414 product pages checked by one app maker had no video.
- Free AI tools redraw products, and brands complain about it. REI's Meta ad grew an extra handlebar.

**Against it**
- **Meta, Google, Amazon and TikTok give video tools away.** One Shopify app makes 30 videos for $19.
- **Animated ads may work less well than stills.** A 2026 study of about 578,750 Meta ads gave animation a 4.57% hit rate, against 8.75% for a product photo with text. That is why every order includes stills, and why you should never promise sales.
- **I found many people selling this offer and nobody publicly buying it.**
- **Finding the buyer costs more than making the ad.** Counting all work, my base case earns about **$15 an hour**. Good case $49, weak case $4. The hours are my assumptions.
- **There is no moat.** The edge is taste and a head start on tools.

## 3. Competitive landscape

42 products compared in `specreel/research/COMPETITORS.md`. Mostly read in search results, not on the companies' own pages.

| Route | Price per video | What it means for you |
|---|---|---|
| Meta, Google, Amazon, TikTok | Free | Do not compete on price or speed |
| Shopify apps (Shaewoo and others) | $0.17-0.63 | Also keep the real photo. "Never redrawn" is not unique |
| AI ad generators | $2-11 | Billing is their loudest complaint. A flat price answers it |
| Fiverr | $100-150 | Your nearest rival on price |
| Vizualy, Buzzmybrand | From $149 | Same price. Vizualy sells ten for $599 |
| Barlo, Product Captures | $250-500 | Proof the format is sold at a higher price |

**Where you can win:** design a buyer notices in five seconds, the real product, and every number checked.

## 4. Recommended first customer

**Owner-run brands selling solid, spec-led products at $40 to $200 from their own shop, already running mostly still Meta ads.** Desk gear, lamps, keyboards, bags, pens, coffee tools.

They need three clean photos and three facts worth showing. Avoid dropshippers, supplements, clothes, glass, and any brand that runs no ads.

**Second:** small ad agencies, under their own name, once you have five pieces and one paying brand.

## 5. Recommended pricing

| Offer | Price |
|---|---|
| **One ad**: 15 seconds, 9:16 and 4:5, two extra openings, stills, one round of changes | **$149** |
| **Full set**: all four shapes and two directions | **$249** |
| **Agency pack** of five | **$595** |

**Not $49.** It becomes the price people remember. **Not a subscription** until someone has bought twice. **Not software:** $5,000 a month at $19 needs 264 subscribers in a market with free tools.

Reasoning in `specreel/business/PRICING.md`. Every assumption is a yellow cell in `specreel/business/model.xlsx`.

## 6. The app

Needs Node 22.18 or newer and Chrome. In Terminal, from the project folder:

```
cd specreel/studio
npm ci
npm run setup
npm run build
npm start
```

A browser tab opens. Choose **Open**, then any sample, and press play. Setup downloads 229 MB once. If it fails, plain backgrounds still come off without it.

**It does:** background removal with a brush to fix edges, facts pulled from pasted text, eight live directions, four shapes, 6 to 30 seconds, versions with undo, editing every line, a check for unsupported claims, MP4 and still export. It also opens a customer's brief from the website.

Full guide: `specreel/studio/README.md`.

## 7. Portfolio

The fifteen upright films are in **`specreel-ads.zip`**. Six in other shapes are in **`specreel-ads-other-shapes.zip`**. Small copies are in `specreel/site/www/media/`.

| Product | Direction | Made from |
|---|---|---|
| Corvane lamp | Salon | Shop photos |
| Ondel radio | Hearth | Shop photos |
| Marl Dutch oven | Hearth | Shop photos |
| Nokt keyboard | Circuit | Shop photos |
| Pomba suitcase | Parade | Shop photos |
| Ruvo shoe | Kinetic | Shop photos |
| Aurel headphones | Atelier | Shop photos |
| Hex 55 dumbbell | Bulletin | Shop photos |
| Brolli umbrella | Kinetic | Shop photos |
| Frame Planter | Atelier | Shop photos |
| Quillon pen | Salon | Shop photos |
| Lofta backpack | Datum | Shop photos |
| Karsk pack, Ostrel flask, Pellam lamp | Datum, Bulletin, Circuit | Our own 3D pictures, remade from your first three |

**Before-and-after pictures** for the twelve photo-based products are in `specreel-ads.zip`. Photo credits are in `specreel/portfolio/CREDITS.md`. The photos are Amazon's own-brand products, so I painted a name or mark off five of them. The credits say so. My critique of the first three ads is in `specreel/docs/CREATIVE_REVIEW.md`.

## 8. The website

Open `specreel/site/www/index.html`. It needs no server and has not been deployed.

**Before it can take orders:** put your email in `specreel/site/www/config.js`. Until then the order form tells visitors there is nowhere to send a brief. It never pretends to have sent one.

To publish later, upload the `www` folder to any static host. Check that the 48-hour promise, refund line and prices are ones you will stand behind. They are my proposals.

## 9. Finding customers

1. **Choose ten** from the list below. Open each product page, and look the brand up in Meta's free Ad Library. Skip any that run no ads.
2. **Send the drafted message by hand**, corrected to match the page. Three to five a day.
3. **Make a sample only after a yes:** two stills and a six-second cut, marked SAMPLE.
4. **Follow up on day 4 and day 10**, then stop.
5. **After five finished pieces**, write to agencies.

Templates, answers to objections, intake form, proposal and delivery checklist are in `specreel/sales/`.

## 10. First 50 prospects

Real businesses, researched from search results. **I could not open their sites**, so check every fact before sending. The full sheet, with contact channel, drafted message, reasons and source, is `specreel/sales/prospects.xlsx`.

<!-- prospects -->
| | Business | Product to pitch | Score |
|---|---|---|---|
| 1 | [Blackland Razors](https://www.blacklandrazors.com) | Vector single-edge razor (stainless and titanium) | 90 |
| 2 | [Machine Era Co.](https://www.machine-era.com) | Field Pen / Bolt | 88 |
| 3 | [Modern Lantern](https://www.modernlantern.com) | Mini Outdoor Cordless Lamp (black metal) | 88 |
| 4 | [Keebio](https://keeb.io) | Iris CE split keyboard | 88 |
| 5 | [onefortythree](https://www.onefortythree.com) | Double-jointed swing arm wall lamp (plug-in or hardwired) | 87 |
| 6 | [Spoke Design](https://spokedesign.com) | Spoke Pen / Model 2 | 87 |
| 7 | [Karas Pen Co](https://karaskustoms.com) | Bolt pen (Red, Black and Satin Olive) | 86 |
| 8 | [Decadent Minimalist](https://decadentminimalist.com) | DM1 Titanium wallet | 86 |
| 9 | [Triple Seven Home](https://www.triplesevenhome.com) | Slay Pendant | 86 |
| 10 | [Lorier](https://www.lorierwatches.com) | Neptune dive watch | 86 |
| 11 | [Woolly Made](https://woollymade.com) | Half Wallet | 83 |
| 12 | [North St. Bags](https://northstbags.com) | Woodward Backpack Pannier 32L | 83 |
| 13 | [ensso](https://www.ensso.com) | BOLT retractable-nib fountain pen, titanium | 83 |
| 14 | [Spurcycle](https://www.spurcycle.com) | Original Bell | 83 |
| 15 | [Geshelli Labs](https://geshelli.com) | TORC modular DAC | 83 |
| 16 | [TRASKA](https://www.traskawatch.com) | Commuter 38 | 83 |
| 17 | [Hilltop Packs](https://hilltoppacks.com) | 24Seven Trail Edition daypack | 81 |
| 18 | [11SIX24 Pickleball](https://11six24.com) | Pegasus Power 2 paddle | 81 |
| 19 | [Lancaster Cast Iron](https://lancastercastiron.com) | No. 8 cast iron skillet | 81 |
| 20 | [OREA](https://www.orea.uk) | OREA Brewer V4 | 80 |
| 21 | [Defy Bags](https://defybags.com) | Bucktown Backpack | 80 |
| 22 | [JDS Labs](https://jdslabs.com) | Atom Amp 2 headphone amplifier | 80 |
| 23 | [Modern Fuel](https://modernfuel.com) | The Pencil (click mechanical pencil), titanium | 79 |
| 24 | [BALOLO](https://www.balolo.de/en) | Setup Cockpit Medium (desk shelf) | 79 |
| 25 | [Boardsource](https://boardsource.xyz) | Unicorne (aluminium Corne case, MX) | 78 |
| 26 | [Andrew Neyer](https://andrewneyer.com) | Crane Light (wall-mounted swing arm) | 78 |
| 27 | [Nodus Watches](https://www.noduswatches.com) | Sector II Dive GMT | 78 |
| 28 | [Mark+Fold](https://markandfold.com) | Classic Notebook | 77 |
| 29 | [Craighill](https://craighill.co) | Kepler Pen | 76 |
| 30 | [Prometheus Lights (Dark Sucks)](https://darksucks.com) | Beta QRv3 keychain flashlight | 76 |
| 31 | [Thrive Pickleball](https://thrivepb.com) | Ignite Hybrid Foam paddle | 75 |
| 32 | [Duonamic](https://duonamic.com) | Eleviia portable pull-up handles | 75 |
| 33 | [Frictitious Climbing](https://frictitiousclimbing.com) | Port-A-Board portable hangboard | 75 |
| 34 | [Paul Component Engineering](https://www.paulcomp.com) | Klamper disc brake caliper | 75 |
| 35 | [splitkb.com](https://splitkb.com) | Halcyon Kyria split keyboard kit | 74 |
| 36 | [Atlas Pet Company](https://atlaspetcompany.com) | Lifetime Leash | 74 |
| 37 | [Okluma](https://okluma.com) | Titanium DC1 flashlight | 73 |
| 38 | [Periodic Audio](https://periodicaudio.com) | Beryllium V3 in-ear monitors | 72 |
| 39 | [Able Brewing](https://ablebrewing.com) | Kone reusable filter for Chemex | 71 |
| 40 | [LOCHBY](https://www.lochby.com) | Field Journal (Original A5) | 71 |
| 41 | [MÄNNKITCHEN](https://mannkitchen.com) | Pepper Cannon (original and travel size) | 71 |
| 42 | [fruitsuper design](https://fruitsuper.com) | Lift Trivet | 70 |
| 43 | [Ugmonk](https://ugmonk.com) | Gather Large Monitor Stand (Black/Walnut) | 70 |
| 44 | [Northwest Skillet Company](https://northwestskilletcompany.com) | Hand-forged carbon steel fry pan | 70 |
| 45 | [Hemlock & Oak](https://www.hemlockandoak.com) | Undated Vertical Weekly Planner (Paper Flex, 120 gsm) | 69 |
| 46 | [Ronbus](https://ronbus.com) | Quanta R3.16 paddle | 69 |
| 47 | [Rockgeist](https://rockgeist.com) | Mr. Fusion waterproof seat pack | 69 |
| 48 | [Fairfield Circuitry](https://fairfieldcircuitry.com) | Long Life parametric EQ pedal | 69 |
| 49 | [KRUVE](https://www.kruveinc.com) | PIQUE Double Wall Serving Carafe | 66 |
| 50 | [Erika's Originals](https://erikasoriginals.com) | Original MN strap | 62 |
<!-- /prospects -->

The sheet flags the brands in Germany, the Netherlands, the UK and Canada, where cold-email rules are stricter.

## 11. A realistic path to the first $1,000

**Four single ads and two full sets make $1,094.** In my base case that takes about 330 messages and 90 hours, unless early customers return or refer others.

| Point | Decide |
|---|---|
| 10 messages | Does anyone reply? If not, change the first line or the product you pitch |
| 50 messages | One paid order is on track. Three is a clear yes |
| 100 messages, no paid order | **Stop.** Keep the studio for your own products |
| First repeat order | Worth more than any price change. Start on agencies |

## 12. Remaining limitations

- **Not tried on a Mac**, in Safari, or on a real phone. It was built and tested in Chromium on Linux.
- **Nobody has listened to the music.** I measured loudness but cannot hear it.
- **No film has been uploaded** to TikTok, Meta, Google or Amazon.
- **Glass, chrome, fur and fine mesh** do not cut out cleanly.
- **One photo shows one side.** No hands, people or use unless you have that photo.
- **The claim check reads words, not truth.** It is not legal advice.
- **The name was not checked** for a trademark or a free domain.
- **The photo-rights wording needs a lawyer** before the first paid order.

## 13. Exactly what to do next

1. **Watch three films on your phone, with sound:** Corvane, Ruvo, Pomba. Ask yourself whether you would pay $149.
2. **Run the app on your Mac** with photos of something you own. Note anything that breaks.
3. **Decide two things:** is the sample free, and are you happy to promise 48 hours?
4. **Put your email in `config.js`**, and check the name for trademarks.
5. **Send ten messages** from the top of the list this week.

Step 5 is the only one that tells you whether this is a business.
