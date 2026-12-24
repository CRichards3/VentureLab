# Fence rules checked against published sources

**What this says.** The post, bay and picket arithmetic agrees with every usable published example to within one picket (section 8); chain link rolls and rails do not. The product rules do not hold up as well. The worst case is 6 ft vinyl: an 8 ft post, 24 in deep, at 8 ft spacing. No maker found supports that combination, and one maker's own table allows only 66 in between posts at 24 in deep. Fix the defects in section 9 before a supply yard uses this for an order.

## How to read it

- **Every source here is `[search]`.** No manufacturer page could be opened from this environment, so figures come from search extracts, and several extracts said a PDF table was garbled. Open the PDF before quoting any number to a yard. Accessed 2026-12-24.
- **Links.** Where one search covered several pages of a site, the link is the page the figure most likely came from.
- **Who is speaking:** `[vendor]` maker or seller, `[official]` standards or code body, `[third-party]` anyone else.
- **Not a standard:** ASTM F567 is sold, not free, and was not read. What is attributed to CLFMI below is the trade body's own guide text, which cites F567.
- **Engine line numbers.** `T` = `experiments/fence-quotes/src/engine/takeoff.ts`, `L` = `layout.ts`, `S` = `systems.ts`, `B` = `book.ts`, `J` = `jobs.ts`, all at **commit 9a3eb9b**. The engine was being extended while this was written. `T+` and `S+` are the **uncommitted working copy of 17:34 UTC**, which adds aluminum, wood panels, split rail, routed post types and whole gate leaves. Its line numbers will move, so search for the symbol named.
- **Verdict:** *matches*, *differs* or *missing*. A recommended rule is our judgement from the sources beside it `[assumption]`, not a quotation.

Shared engine rules used below: embed = the greatest of 24 in, a third of the height **above ground**, and frost (T:15). Post stock = next length up (T:12, T:57). Concrete = hole cylinder less the post, over the whole embed (T:17-20). Frost starts at **0** on a new job (J:8).

---

## 1. Wood: privacy, board-on-board, spaced picket, ready-made panels

| Rule | What sources say | Source and tag | Engine now | Verdict | Recommended rule |
|---|---|---|---|---|---|
| Post spacing | 8 ft on center, matching 8 ft panels | [Lowe's](https://www.lowes.com/n/how-to/install-a-wood-fence) `[vendor]` | 8 ft max, even bays (S:5) | matches | Keep |
| Spacing, steel posts in a wood fence | Rail length + 1-1/2 in (97-1/2 in), a second sheet says + 2 in. Tolerance ±1/8 in | [PostMaster sheet](http://pdf.lowes.com/productdocuments/d9a48b24-67f9-46f4-9b73-6ad532c1326a/10150247.pdf), [Master Halco](https://www.masterhalco.com/hubfs/PostMaster%20Traditional%20Vertical%20Instalation-3.pdf) `[vendor]` | No steel post option | missing | Add as a product with its own spacing. Many yards stock it |
| Ready-made panel spacing | Depends on mounting. 96 in panels are quoted at 96 in centers by Lowe's (above). For **bracketed** panels one maker's rule (written for vinyl) is panel width + post width, plus 3/8 to 3/4 in for brackets | [Barrette Glendale](https://www.barretteoutdoorliving.com/wp-content/uploads/2021/06/73013796-GLENDALE-INSTRUCTIONS-3-21.pdf), [Freedom sheet](https://pdf.lowes.com/productdocuments/c0cc7b9a-da9c-4446-b4ce-c813297ba092/05439384.pdf) `[vendor]` | 8 ft centers **and** brackets between posts (S+:22, `wp-bracket` T+:121) | differs | Ask "face-mounted or between posts?" Face = 96 in. Between = panel + post, about 99-1/2 in for a full 96 in panel. As written, every panel would need about 3-1/2 in cut off |
| Post length, 6 ft fence | 7 ft 6 in or 8 ft steel post at 8 ft spacing | [PostMaster FAQ](https://www.masterhalco.com/postmaster/faq) `[vendor]` | 8 ft (T:12) | matches this maker | Offer 8 ft and 9 ft; the yard sets its default |
| | A third of the **post's length** goes in the ground, so 6 ft above needs 9 ft | [Lowe's-hosted panel guide](https://pdf.lowes.com/installationguides/090489877156_install.pdf) `[vendor]`; post = 1.5 × height, [Omni](https://www.omnicalculator.com/construction/fence-material) `[third-party]` | 8 ft | **differs** | See embed |
| Post length, 8 ft fence | 10 ft or 12 ft post, but only **4 ft** apart | [PostMaster FAQ](https://www.masterhalco.com/postmaster/faq) `[vendor]` | 12 ft post at **8 ft** (S:11, 32 in embed) | **differs** | Over 6 ft: default spacing 6 ft or less and warn that the maker or an engineer must confirm |
| Embed, line posts | 1/3 of overall post height; an older sheet says 1/2 of the above-ground height; a how-to page says 1/3 to 1/2 of above-ground length plus 6 in | [Quikrete 50 lb sheet](https://www.quikrete.com/pdfs/data_sheet-fast%20setting%20concrete%20mix%201004-50.pdf), [60 lb sheet](https://www.quikrete.com/pdfs/data_sheet-fast%20setting%20concrete%20mix%20%201004-60.pdf), [how-to](https://www.quikrete.com/athome/settingposts.asp) `[vendor]` | 1/3 of height **above ground**: 24 in for 6 ft | **differs** | "A third" has two meanings. A third of total length = half of above-ground = 36 in for 6 ft. Ours is the shallowest reading |
| | 24 in minimum for line posts; 30 to 36 in | [PostMaster FAQ](https://www.masterhalco.com/postmaster/faq), [Hoover](https://www.hooverfence.com/faq/wood) `[vendor]` | 24 in | within range, low end | Make embed a yard setting per system. Suggest 30 in for solid 6 ft, 24 in for 4 ft |
| Embed, corner, end and gate posts | At least 6 in deeper than line posts; 30 in where line posts are 24 in | [Lowe's-hosted guide](https://pdf.lowes.com/installationguides/090489877156_install.pdf), [PostMaster Plus](http://pdf.lowes.com/installationguides/048856336683_install.pdf) `[vendor]` | Same depth for all posts (T:52, T:56) | missing | Add +6 in for end, corner and gate posts, then re-pick stock length |
| Hole diameter | 3 × post width; 10 to 12 in | [Quikrete](https://www.quikrete.com/athome/settingposts.asp), [Hoover](https://www.hooverfence.com/faq/wood) `[vendor]` | 12 in line, 16 in gate (S:5) | matches | Keep |
| Frost | Set posts below frost | [Hoover](https://www.hooverfence.com/how-to-install-fence-posts) `[vendor]` | Embed never less than frost (T:15) | matches | Keep, but ask for frost depth. A silent 0 is unsafe |
| Gravel | 6 in under the post; dig 6 in extra. Another source says 3 to 4 in | [Quikrete](https://www.quikrete.com/athome/settingposts.asp), [Lowe's](https://pdf.lowes.com/installationguides/090489877156_install.pdf); [Home Depot, split rail](https://www.homedepot.com/c/ah/how-to-install-split-rail-fence/9ba683603be9fa5395fab9066ead458) `[vendor]` | 4 in (S:5) | differs, small | 6 in default |
| Bag yield | 50 lb 0.375, 60 lb 0.45, 80 lb 0.60 cu ft | [Quikrete 1101](https://www.quikrete.com/pdfs/data_sheet-concrete%20mix%201101.pdf) `[vendor]` | Same (T:11) | **matches** | Keep |
| Concrete per hole | Two 50 lb bags for a 3 in square post, 9 in hole, 30 in deep; two for a 4 in post, 10 in hole, 2 ft deep; "about two bags" for a 6 ft fence | [Quikrete data](https://www.quikrete.com/pdfs/data_sheet-fast%20setting%20concrete%20mix%201004-50.pdf), [spec](https://www.quikrete.com/pdfs/spec_data-fastsettingconcretemix.pdf), [Sakrete](https://www.sakrete.com/project-guide/setting-posts-poles/) `[vendor]` | By volume. 4x4, 12 in × 24 in = 1.40 cu ft = 3.7 bags of 50 lb | matches as volume, above trade habit | Keep the volume. Say why it is above "two bags": the hole is wider. The Quikrete calculator was reported at 4 bags for 12 × 24 in ([Lowe's Q&A](https://www.lowes.com/questions/quikrete-100450-concrete-cement-and-stucco-mixes/3006121/9729faff-ecab-5f2b-8c01-9a7f139430ff) `[third-party]`) |
| Gate post | 6x6 from about a 4 ft leaf in one source, over about 5 ft or any solid gate in another; 36 to 42 in deep in 14 to 16 in holes | [calculator](https://buildrule.com/gate-post-calculator/), [guide](https://fenceadvisors.com/blog/fence-gate-installation-guide) `[third-party]` | 6x6 for every gate, 16 in hole (T:54, S:5), depth same as line | size matches, depth differs | Keep 6x6. Add depth |
| Gate width and clearance | Walk gates 36 to 48 in; vehicle gates usually double, 10 to 16 ft; about 1/2 in clear each side | same `[third-party]` | Any width; warns over 6 ft single (L:123). Boards counted on the full opening (T:97) | matches | Keep. Warn over 5 ft for wood |
| Rails | 2 to 4 ft high, 3 at 6 ft, 4 at 8 ft | [Lowe's](https://pdf.lowes.com/howtoguides/1001456054_how.pdf), [panel guide](https://pdf.lowes.com/installationguides/090489877156_install.pdf), [Home Depot](https://www.homedepot.com/c/ah/how-to-build-a-fence/9ba683603be9fa5395fab90a485b4ce) `[vendor]` | Same (S:21) | **matches** | Keep |
| Pickets, butted or gapped | Length in inches ÷ (picket + gap), rounded up | [Lowe's](https://pdf.lowes.com/howtoguides/1001456054_how.pdf) `[vendor]`, [Inch](https://www.inchcalculator.com/fence-calculator/) `[third-party]` | n boards and n-1 gaps, to the **outside** of the end posts, per stretch (T:22, T:96) | matches; ours runs up to 1 or 2 boards higher | Keep |
| Drying shrinkage | Butt wet boards tight. Gaps of 1/8 to 1/4 in open up. Cedar moves less, rarely over 1/16 in | [YellaWood](https://www.yellawood.com/resources/building-with-yellawood/building-tips/), [Big Jerry's](https://bigjerrysfencing.com/warranty-big-jerrys-fencing/) `[vendor]`, [picket guide](https://fencepicketspacingcalculator.com/blog/how-wide-is-a-fence-picket/) `[third-party]` | Zero gap for privacy (S:6). The customer is not told | count matches, note missing | Add a line on the pine option: gaps of up to 1/4 in are normal |
| Board-on-board | Pickets = (length − width) ÷ (width − overlap) + 1. 5-1/2 in at 1-1/2 in overlap = 24 per 8 ft | [Omni](https://www.omnicalculator.com/construction/board-on-board-fence) `[third-party]` | Same formula; 1-1/2 in overlap (T:22, S:6) | **matches** | Keep |
| Fasteners per board | 2 nails per picket per rail. Another source: 2 or 3 depending on width | [Hoover calculator](https://www.hooverfence.com/calculators/wood-fence), [Home Depot](https://www.homedepot.com/c/ah/how-to-build-a-fence/9ba683603be9fa5395fab90a485b4ce) `[vendor]` | 2 (T:112) | **matches** | Keep |
| Fasteners per rail | 2 per rail end. 3 in #8 deck screws or 10d galvanized nails | same `[vendor]` | 4 screws per rail piece (T:112) | **matches** | Keep |
| Nail type | Hot-dipped galvanized, stainless or aluminum. Ring shank holds better. Written for cedar siding, not fences | [Real Cedar](https://www.realcedar.com/outdoor/fasteners) `[vendor]` | "Galvanized ring-shank" (B:13) | matches | Say "hot-dipped" |
| Waste | Add 10% to pickets | [Lowe's](https://pdf.lowes.com/howtoguides/1001456054_how.pdf) `[vendor]` | 5% on boards, rails, cap, trim (S:5) | differs | Yard setting. 10% on pickets, 5% on rails |

Not found: any American Wood Council or Southern Pine Council document written for fences. The AWC guide that surfaced is for decks.

## 2. Chain link

| Rule | What sources say | Source and tag | Engine now | Verdict | Recommended rule |
|---|---|---|---|---|---|
| Line post spacing | Not over 10 ft | [CLFMI guide spec](https://chainlinkinfo.org/wp-content/uploads/2017/04/CLFMI-Productmanual-pages-31-32-13.pdf) `[official]` | 10 ft max (S:15) | **matches** | Keep |
| Spacing with slats or screen | About 8 ft, with larger posts; wind factors reduce spacing | [Hoover](https://www.hooverfence.com/faq/chainlink) `[vendor]`, [CLFMI wind guide](https://chainlinkinfo.org/wp-content/uploads/2023/02/WLG-Final-2.12-23-ml.pdf) `[official]` | No slats option | missing | If the note mentions slats or screen, send to the yard |
| Footing depth | 24 in, plus 3 in for each foot over 4 ft: 27, 30 and 36 in for 5, 6 and 8 ft | [CLFMI guide spec](https://chainlinkinfo.org/wp-content/uploads/2017/04/CLFMI-Productmanual-pages-31-32-13.pdf), [step-by-step](https://chainlinkinfo.org/wp-content/uploads/2018/03/StepbyStepBrochure-rev-March-2018-WD.pdf) `[official]` | 24, 24, 32 in (T:15) | **differs** over 4 ft | `24 + 3 × max(0, height − 4)`, then frost |
| | DIY sheet: line holes 6 in × 18 to 24 in; terminal 8 in × 30 in | [Lowe's-hosted parts guide](https://pdf.lowes.com/installationguides/047274786308_install.pdf) or its [tips sheet](https://www.lowes.com/pdf/1303_-_Chain_Link_Fence_Installation_Tips-Installing_Posts_and_Hardware.pdf); the extract did not say which `[vendor]` | as above | conflicts with CLFMI | Prefer CLFMI |
| Post height above ground | Terminal = fabric + 2 in. Line = fabric − 2 in, to leave room for the top rail | [CLFMI step-by-step](https://chainlinkinfo.org/wp-content/uploads/2018/03/StepbyStepBrochure-rev-March-2018-WD.pdf) `[official]` | Both = fabric height (T:56) | differs | Use +2 and −2 in |
| Post length, 4 ft | Line 6 ft; terminal 6 ft or 6 ft 6 in | [100 ft kit](https://americasfencestore.com/products/100-length-4-galvanized-steel-chain-link-complete-fence-package), [Hoover kit](https://www.hooverfence.com/galvanized-chain-link-fence-kit-includes-all-parts) `[vendor]` | 6 / 6 | matches | Add 6 ft 6 in terminals |
| Post length, 5 ft | Line **7 ft**; terminal 7 ft or 7 ft 6 in | [200 ft kit](https://americasfencestore.com/products/200-length-5-galvanized-steel-chain-link-complete-fence-package), Hoover kit `[vendor]` | 8 / 8, because 7 ft is not in the list (T:12) | **differs** | Add 7 ft and 7 ft 6 in |
| Post length, 6 ft | Line 8 ft; terminal 8 ft | 100 ft kit, Hoover kit `[vendor]` | 8 / 8 | matches | Keep for residential |
| | Hoover's rule of thumb: terminal = height + 36 in (9 ft); line = height + 30 in (8 ft 6 in) | [Hoover manual](https://www.hooverfence.com/chain-link-fence-installation-manual) `[vendor]` | 8 / 8 | differs | Commercial grade: use this rule |
| Hole diameter | 4 × post OD, up to 4 in OD | CLFMI `[official]` | 8 in for a 1-7/8 in line post; the same 8 in for 2-3/8 in terminals (T:73, S:15) | line matches; **terminal is about 9-1/2 in** | Size each hole from its own post |
| Post diameters | Residential kits: line 1-5/8 in, terminal 2-1/2 in | kits above `[vendor]` | 1-7/8 and 2-3/8 in (B:16-17) | differs by grade | Let the yard set OD by grade. OD must drive band and cap size |
| Gate post OD | Leaf up to 4 ft: 2.375 in. Over 4 to 10 ft: 2.875 in. Over 10 to 18 ft: 4.0 in | [BAI manual, hosted by Hoover](https://www.hooverfence.com/mas_assets/theme/hooverfence/pdfs/chain-link-fence-product-guide.pdf) `[vendor]` | 2-7/8 in for all (B:18) | matches to 10 ft | Fine for homes |
| Gate widths | Walk 36, 39, 42, 48 in. Double 10 or 12 ft | [Hoover](https://www.hooverfence.com/faq/chainlink) `[vendor]` | Priced per foot (T:143); whole leaves 3 to 6 ft (T+:16) | better in T+ | Sell by nominal opening |
| Gate clearance | A gate for a 48 in **opening** measures about 44-1/4 in | same `[vendor]` | Opening is post face to post face (L:68) | **matches** | Label sizes "for a 48 in opening" |
| Tension bars | One per fabric end: 1 per end or gate post, 2 per corner | kits, [Hoover](https://www.hooverfence.com/chain-link-fence-installation-manual) `[vendor]` | 2 × pulls (T:133) | **matches** | Keep |
| Tension bands | Height − 1, minimum 3. Kits: 3, 4, 5 per bar at 4, 5, 6 ft. Hoover's two manuals disagree on 5 ft | Hoover, kits `[vendor]` | Same (T:132) | **matches** | Keep |
| | Spaced 10 to 12 in; bolts 12 in or less | CLFMI `[official]` | 4 ft: 3 bands | conflicts slightly | Offer "one per foot" for commercial |
| Brace bands, top rail | One per rail end | kits `[vendor]` | 2 per pull (T:135) | **matches** | Keep |
| Brace bands, bottom tension wire | One more at each termination if a bottom wire is fitted | [Hoover manual](https://www.hooverfence.com/chain-link-fence-installation-manual) `[vendor]` | Wire always ordered (T:139), bands for it never | **missing** | `cl-bband = 2 × pulls × (1 + bottomWire)` |
| Rail ends, loop caps, post caps | One rail end per rail end; one loop per line post; one cap per terminal | kits `[vendor]` | Same (T:136-138) | **matches** | Keep |
| Carriage bolts | Kits list one per band (24 for 18 + 6) | 100 ft kit `[vendor]` | "Band with bolt" (B:21) | matches if the yard sells sets | Setting |
| Ties, line posts | 12 in or less | CLFMI `[official]`; 1 per foot, Hoover `[vendor]` | 1 per foot (T:130) | **matches** | Keep |
| Ties, top rail | 12 in in the newer CLFMI text, 18 in in the older; Hoover no more than 24 in | CLFMI `[official]`, Hoover `[vendor]` | 24 in (T:130) | at the loose limit | 18 in |
| Hog rings | 12 in newer, 18 in older | CLFMI `[official]` | 24 in (T:140) | **differs** | 18 in |
| Bottom tension wire | Specified. Retail kits leave it out | CLFMI `[official]`, kits `[vendor]` | Always added | differs from kits | Make it optional |
| Top rail | Sold in 21 ft sticks. Kits: 105 ft (5) for 100 ft; 147 ft (7) for 150 ft with a gate; 210 ft (10) for 200 ft; Hoover 12 for 250 ft | kits `[vendor]` | 20.5 ft cover **plus** 3%: 6, 8, 10 and 13 | one stick over in 3 of 4 | Drop the 3% here. The sleeve loss already covers it |
| Fabric rolls | 50 ft rolls are the usual unit `[assumption]`. Kits send exactly 100, 150 or 200 ft | kits `[vendor]` | (Fence + 3%) ÷ 50, up (T:127) | **differs: 100 ft gives 3 rolls** | Round up on net length less gates. If the overrun is under about 3%, show a note, not a roll. Offer sale by the foot |
| Brace rail and truss rod | Terminal posts braced and trussed at **6 ft and over**, and at 5 ft with no top rail. Center rail at 12 ft and over | [CLFMI](https://chainlinkinfo.org/wp-content/uploads/2017/04/CLFMI-Productmanual-pages-31-32-13.pdf) `[official]`, [BAI](https://www.hooverfence.com/mas_assets/theme/hooverfence/pdfs/chain-link-fence-product-guide.pdf) `[vendor]` | Nothing | **missing** | At 6 ft and over: per fabric end, 1 brace rail (one bay), 1 truss rod with tightener, 2 rail ends, extra bands. Default on for 8 ft and commercial. 6 ft retail kits leave it out |
| Ground clearance | 2 in or less | CLFMI `[official]` | Not stated | missing | Crew note |
| Waste | Kits show none on fabric or rail | kits `[vendor]` | 3% (S:15) | differs | 0% on fabric and rail; add spare ties |

## 3. Vinyl privacy

| Rule | What sources say | Source and tag | Engine now | Verdict | Recommended rule |
|---|---|---|---|---|---|
| Spacing, 6 ft panels | 72 in; 72 to 73 in with 5x5 posts; 73-1/4 in | [Weatherables](https://weatherables.com/media/wysiwyg/Installation_Instructions/Fencing_Master_Instructions.pdf), [Bufftech guide](https://bufftech.com/wp-content/uploads/sites/2/2023/10/bufftech-install-guide-e-2201cts.pdf), [Lowe's](https://www.lowes.com/n/how-to/install-vinyl-fencing) `[vendor]` | No 6 ft panel | **missing** | Panel width is part of the product. Bay = that maker's figure |
| Spacing, 8 ft panels | 96 in; 97 in with 5x5 posts | Weatherables, [Bufftech/SimTek 4.24](https://bufftech.com/wp-content/uploads/sites/2/2024/07/BOL-Bufftech-and-Simtek-Instructions-4-24.pdf) `[vendor]` | 96 in for every height (S:17) | matches one maker | Yard setting, per product |
| Spacing, bracket panels | Panel width + post width, + 3/8, 1/2 or 3/4 in | [Glendale](https://www.barretteoutdoorliving.com/wp-content/uploads/2021/06/73013796-GLENDALE-INSTRUCTIONS-3-21.pdf), [Freedom](https://pdf.lowes.com/productdocuments/c0cc7b9a-da9c-4446-b4ce-c813297ba092/05439384.pdf) `[vendor]` | n/a | missing | Same field. Do not calculate it: routed and bracketed systems differ |
| Actual panel width | "6 × 8" is sold as 94 in, 7.82 ft, 7.83 ft and 7.56 ft wide | [Lowe's 94 in](https://www.lowes.com/pd/Freedom-6-ft-H-x-8-ft-W-Sand-Vinyl-Flat-top-Fence-Panel/5015350837), [7.56 ft](https://www.lowes.com/pd/Freedom-Common-6-ft-x-8-ft-Actual-5-83-ft-x-7-56-ft-Ready-To-Assemble-Bolton-White-Vinyl-Privacy-Fence-Panel/50374080) `[vendor]` | Item is `vy-panel-6` with no width (T:119) | **missing** | Put width in the SKU |
| Post length, 6 ft fence | 102 in; 105 in (8.75 ft); 108 in (9 ft) | [Bufftech catalog](https://bufftech.com/wp-content/uploads/sites/2/2023/10/bufftech-molded-extruded-product-catalog-e-us-2301cts.pdf), [Home Depot](https://www.homedepot.com/b/Lumber-Composites-Fencing-Gates-Vinyl-Fencing-Vinyl-Fence-Posts/N-5yc1vZc3ld), [Barrette 2024](https://www.barretteoutdoorliving.com/wp-content/uploads/2024/02/51013107_2024-BOL-Profence-Vinyl-Catalog_LOW.pdf) `[vendor]` | **8 ft (96 in)** at zero frost (T:12, T:56) | **differs** | 9 ft default. Stock list 7, 8.5, 8.75, 9, 12 ft, set by the yard |
| Post length, 4 ft fence | 84 in posts are sold; which height they pair with was not shown | Barrette 2024 `[vendor]` | 8 ft (7 ft in T+:13) | likely over | 7 ft |
| Post length, 8 ft fence | 140 in posts and 142 in gate posts are listed; the extract did not tie them to a height | [Weatherables](https://dev.weatherables.com/products/vinyl-fencing/vinyl-privacy-fence/augusta-privacy-fence/8.html), Bufftech catalog `[vendor]` | 12 ft | matches | Keep |
| Embed | 30 in or frost; 30 to 36 in; 36 in footer for 6 ft privacy; 40 in for 8 ft; 48 in for 8 ft SimTek | Bufftech, Weatherables, [Hoover](https://www.hooverfence.com/faq/vinyl), [Ultraguard](https://ultraguardfence.com/ug/wp-content/uploads/2019/10/Fencing-Master-Instructions-UG.pdf), Bufftech 4.24 `[vendor]` | 24 in at 4 to 6 ft, 32 in at 8 ft (T:15) | **differs** | 30 in minimum to 6 ft, 40 in at 8 ft, then frost |
| Wind, depth and spacing | Most spacing allowed. Exposure B: 97 in at 30 in deep, **66 in at 24 in deep**. C: 88 in at 36, 68 in at 30. D: 75 in at 36, 56 in at 30 | [Bufftech/SimTek 4.24](https://bufftech.com/wp-content/uploads/sites/2/2024/07/BOL-Bufftech-and-Simtek-Instructions-4-24.pdf) `[vendor]` (table garbled in the extract, so check it) | 96 in at 24 in deep | **differs: outside this maker's table** | Ask "open or coastal site?" and look up depth and spacing |
| Hole diameter | 12 in for 5x5, 10 in for 4x4. Freedom: 10 in and 8 in | Weatherables, Bufftech; [Freedom](https://pdf.lowes.com/productdocuments/53073249-4620-4c0e-a32a-e85315872976/62971209.pdf) `[vendor]` | 12 in; gates 16 in, taken from the shared base (S:5) | line matches | Vinyl gate holes: 12 in unless the maker says more |
| Frost | Frost depth + 6 in of gravel. Example: 36 in frost = 12 in gravel + **24 in** of post in concrete | Freedom `[vendor]` | The whole embed drops to frost, so 42 in frost orders 10 ft posts | differs, safe but costly | Yard choice: "post to frost" or "gravel to frost" |
| Concrete per hole | Two 80 lb bags per 5 in post; another page says 280 lb. Stop 3 in, or 4 in, below grade | [Weatherables](https://weatherables.com/blogs/articles/vinyl-fencing-installation-made-easy-get-it-done-in-6-easy-stages), [layout page](https://weatherables.com/pages/vinyl-fence-layout-and-post-installation) `[vendor]` | By volume to grade: 12 × 30 in = 1.53 cu ft = 2.5 bags of 80 lb | matches between the two | Take off the top 3 in |
| Post types | Line, end, corner and blank are separate items. Corner cost $62.99 against $44.73 for line. End and gate are often one item | [Home Depot](https://www.homedepot.com/b/Lumber-Composites-Fencing-Gates-Vinyl-Fencing-Vinyl-Fence-Posts/9-ft/N-5yc1vZc3ldZ1z1s7ml), Barrette 2024 `[vendor]` | One `vy-post` (T:54); split by routing in T+:65 | **missing at commit, added in T+** | Keep T+. Add a 3-way for T junctions. No 3-way listing was found, so expect a blank routed on site |
| Gate posts | Hinge, latch and end posts: two pieces of 1/2 in rebar in concrete, plus an aluminum stiffener. Insert highly recommended on the hinge side | Bufftech 4.24, Weatherables `[vendor]` | One insert per gate post (T:121) | partly matches | Add rebar or in-post concrete as a yard option |
| Blank as hinge post | Not recommended: it leans and the gate sags | [Hoover](https://www.hooverfence.com/calculators/vinyl-fence) `[vendor]` | T+ gives a blank where gates sit side by side | differs in that case | Warn |
| Tall or windy | Over 6 ft or high wind: reinforce **every** post to at least 22 in above grade | [Weatherables tall fence guide](https://weatherables.com/blogs/articles/the-tall-fence-guide-7-ft-and-8-ft-privacy-fencing) `[vendor]` | Inserts at gates only, even at 8 ft (T:121) | **missing** | One insert per post at 7 ft and over |
| Gate widths and gap | Sold for 4 ft and 5 ft openings; actual 3.83 and 4.83 ft. Barrette: 46 and 58 in. Gap 1 in hinge, 3/4 to 1 in latch, 1 in more for a double | [Lowe's](https://www.lowes.com/pd/Freedom-Common-6-ft-x-5-ft-Actual-6-ft-x-4-83-ft-Emblem-White-Rail-Sand-Infill-Vinyl-Fence-Gate/1000041997), Barrette, Bufftech, Weatherables `[vendor]` | Any width, priced per foot (T:123); T+ uses 3, 4, 5, 6 ft leaves | T+ closer. 3 and 6 ft vinyl leaves not confirmed | Yard sets leaf sizes. Kits trim down, never up |
| Racking | Privacy: **about 3 in over the section**. Others: 7 in per 8 ft; slopes of 10 degrees or less. Pickets cut 3 or 5 degrees. SimTek panels cannot rack | [Hoover](https://www.hooverfence.com/vinyl-fence-uneven-terrain), [Signet](https://fenceline.signetfence.com/2012/02/installing-fence-on-slope-option-1.html), Bufftech `[vendor]` | Warns only over 15% = 14.4 in per 8 ft bay (T:124) | **differs** | Privacy: warn over 3 in per bay (about 3% at 8 ft, 4% at 6 ft); block over 7 in |
| Stepping | Longer end posts; the second side is cut on site | [Hoover](https://www.hooverfence.com/vinyl-fence-uneven-terrain) `[vendor]` | Adds the bay drop to the post (L:110) | length matches | Stepped vinyl: order blanks, or flag field routing |
| Gates on a slope | Made gates do not rack. Hang from the high side | same `[vendor]` | No warning | missing | Warn when a gate sits on a sloped side |
| Corners off 90° | Corner posts are routed for 90°. Between 45 and 90° a corner post may do; other angles need special posts and cutting | [Hoover](https://www.hooverfence.com/faq/vinyl) `[vendor]` | At commit, any turn of 10° or more is a plain corner (L:13); T+ warns | T+ matches | Keep T+ |

## 4. Aluminum and steel ornamental panels (only in the working copy)

| Rule | What sources say | Source and tag | Engine now (T+, S+) | Verdict | Recommended rule |
|---|---|---|---|---|---|
| Spacing, 6 ft panels | 72-1/2 in with 2 in posts, 73 in with 2-1/2 in ([GreatFence](https://greatfence.com/post-charts/)); 72-1/2 in Jerith Liberty, 72-1/2 or 73 in others, 71-1/2 in some ([Jerith](https://www.jerith.com/site-documents/contractor-resources/product-documents/Aluminum%20Fence%20Installation.pdf)); 72 in Ideal ([Hoover](https://www.hooverfence.com/faq/aluminum)); 71-1/2 in ([Ultra](https://www.ultrafence.com/assets/files/specs/UltraGeneral3PartSpec.pdf)); 73-3/8 in ([Alumi-Guard](https://alumi-guard.com/wp-content/uploads/AG-Aluminum-Fence-Installation-Instructions.pdf)); 72 in ([DSI](https://diggerspecialties.com/wp-content/uploads/1000-SRS-Install-Instruction-10.17.2022.pdf)) | `[vendor]` | 72-1/2 in (S+:23) | **matches the most common** | Keep as default. Must be set per product |
| Spacing, 8 ft panels | 100-3/4 in Jerith Aero; 96 in DSI Regis; steel Montage about 94 to 95-1/2 in by bracket, and 96-3/4 in residential | [Aero](https://www.jerith.com/us/en/content-fragments/products/aero/assets/documents/Jerith%20Aero%20Series%20Brochure.pdf), [Regis](https://diggerspecialties.com/wp-content/uploads/5000-SRS-Install-Instruction-10.17.2022.pdf), [Montage](https://www.ameristarperimeter.com/site-documents/resource-pages/catalog/montage/Montage%20Residential-Catalog.pdf) `[vendor]` | none | missing | Same product field |
| Post length | 6, 7, 8 ft for 4, 5, 6 ft fences, 2 ft in the ground, deeper for frost | [GreatFence](https://greatfence.com/product/residential-aluminum-line-posts/) `[vendor]` | 6, 7, 8 ft | **matches** | Keep |
| | Ideal: 72, 88, 102 in for 4, 5, 6 ft. Freedom "6 ft" is 70 in | [Hoover](https://www.hooverfence.com/ideal-blank-gate-posts), [Lowe's](https://www.lowes.com/pd/Freedom-Common-2-in-x-2-in-x-6-ft-Actual-2-in-x-2-in-x-5-83-ft-Standard-Black-Aluminum-Fence-Corner-Post/3599664) `[vendor]` | n/a | differs by maker | Post length follows fence height as a pair the yard enters, not "next stock length up" |
| Embed | Minimum 18 in for 36, 48 and 60 in fences; 24 in for 42, 54 and 72 in; 36 in for 84 and 96 in | Jerith `[vendor]` | 24 in | matches or exceeds | Keep |
| Hole | 6 in; 6 to 8 in; 8 to 9 in | [Barrette](https://www.barretteoutdoorliving.com/wp-content/uploads/2022/05/BARRETTE-WEB_AFPreBuilt.pdf), Alumi-Guard, DSI `[vendor]` | **10 in** line, 12 in gate | differs | 8 in. A 10 in hole uses roughly 60% more concrete |
| Frost | Below frost; bell the bottom. One manual: 12 in below | Alumi-Guard, DSI, Barrette `[vendor]` | Embed ≥ frost | matches | Deep frost needs longer posts than the standard pair. Flag as special order |
| Post types | Line, end, corner and gate are separately punched. Gate posts have heavier walls | [GreatFence](https://greatfence.com/knowledge-base/aluminum-fence-gate-calculation-tutorial/), Jerith `[vendor]` | Four types (T+:65) | **matches** | Add blank |
| Gate post size | 4 in posts for larger leaves; residential single-picket style: over 24 sq ft | [Hoover](https://www.hooverfence.com/calculators/ornamental-aluminum-fence) `[vendor]` | One size for all | **missing** | Leaf width × height over 24 sq ft: 4 in post, or refer |
| Gate widths | 3, 4, 5, 6 ft single; 8, 10, 12 ft double | Hoover (Jerith), [Infinity](https://www.ironfenceshop.com/aluminum-fence) `[vendor]` | 3 to 6 ft leaves | **matches** | Keep |
| Gate opening | Conflict: opening = gate width (Jerith); 48 in gate posts at 50 in centers, 2 in posts (Alumi-Guard); gate + 1-1/2 in (Barrette, a 46-1/2 in gate for 48 in); 48 in gate + 3 hinge + 1 latch (Infinity) | as linked, [Infinity](https://www.ironfenceshop.com/sites/default/files/knowledge-center/installation/infinity_aluminum_install_july22rev.pdf) `[vendor]` | Clear opening = leaf size (L:68) | matches two of four | Add a "gate allowance" per product |
| Double gate | Jerith: opening about 1/2 to 3/4 in **less** than the pair | Jerith `[vendor]` | Exact | small | Same field |
| Racking | GreatFence: 6 in or less standard, 6 to 20 in for rackable. Infinity: 8 to 10 in. DSI Hundred: 20 in per 6 ft; Regis 17 in per 8 ft | [GreatFence](https://greatfence.com/aluminum-fence-frequently-asked-questions/), Infinity, [DSI](https://www.diggerspecialties.com/products/fencing-2/courtyard-aluminum-fencing/residential-hundred-series/hundred-series-0230/) `[vendor]` | Warns over 20% = 14-1/2 in per panel (T+:127) | **differs** | Warn over 6 in per panel (8%); limit set per product. Spacing is measured **along the grade** |
| Corners | Line post flexes to 8 to 10°. Corner post for 80 to 100°. Other angles: blank or end post with swivel mounts, 4, 6 or 8 for 2, 3 or 4 rails | [GreatFence](https://greatfence.com/knowledge-base/fence-calculation-tutorial/) `[vendor]` | Line under 10°; warns outside 82 to 98°, still orders a corner post (T+:110) | **matches**; parts missing | Order blank + swivels, or take that corner off the list and say so |
| Rail screws | One per rail-to-post connection. Supplied with GreatFence panels | GreatFence `[vendor]` | Rails × 2 per panel | matches | Do not sell twice. Setting |
| Not rackable | Jerith Patriot must be stepped | [Jerith](https://www.jerith.com/us/en/content-fragments/products/patriot/assets/documents/Jerith%20Patriot%20Specification.doc) `[vendor]` | n/a | missing | "Can rack: no" flag |

## 5. Split rail and vinyl ranch rail

| Rule | What sources say | Source and tag | Engine now | Verdict | Recommended rule |
|---|---|---|---|---|---|
| Section length | 11 ft rails give 10 ft 4 in to 10 ft 6 in. Cedar 10 ft rails butt at exactly 10 ft. 8 ft 6 in rails suit 8 ft | [Split Rail Store](https://www.splitrailstore.com/faqs) `[vendor]` | 10 ft (S+:24) | matches cedar | Rail type sets the bay |
| Rails per section | 2-rail or 3-rail is a product choice. A 7 ft, 3-rail post set 30 in deep puts the top rail at 4 ft | same `[vendor]` | From height: **4 ft gives 2 rails** (`railsFor`, S:21) | **differs** | Rails must be its own choice. 3 ft = 2, 4 ft = 3 |
| Post length | 3-rail 7 ft (cedar 6 ft 6 in); 2-rail 6 ft (cedar 5 ft 4 in) | same `[vendor]` | 5.5 ft and 6.5 ft (T+:68) | matches cedar only | Follow rail type |
| Embed | 30 in; cedar 24 in | same; [Hoover](https://blog.hooverfence.com/index.php/tag/fence-how-to/) `[vendor]` | 24 in, not used to choose the post | matches cedar | 30 in for pine |
| Backfill | Tamped soil, no concrete. Retailers add 3 to 6 in of gravel | Split Rail Store, Hoover, [Lowe's](https://www.lowes.com/n/how-to/install-a-split-rail-fence) `[vendor]` | Tamped; gate posts in concrete | **matches** | Optional gravel |
| Post types | Line, corner and end posts are different pieces | Split Rail Store `[vendor]` | Yes (T+:65) | **matches** | Keep |
| Vinyl ranch rail | 8 ft centers. 16 ft rails with staggered joints. 2, 3 or 4 rails. 2 locking rings per rail | [Hoover](https://www.hooverfence.com/vinyl-post-and-rail-fence-estimating) `[vendor]` | No such system | missing | Section 8, example 7 is a ready test |
| Vinyl ranch posts | 68, 84 or 96 in by rail count, for 30 to 36 in in the ground | [Catalyst at Hoover](https://www.hooverfence.com/bufftech-large-vinyl-ribbed-rails-certagrain) `[vendor]` | n/a | missing | As above |

## 6. Composite (Trex Seclusions only)

The engine has no composite system. This one is documented well enough to add. All `[vendor]`.

| Rule | What the source says | Source | Recommended |
|---|---|---|---|
| Spacing | Up to 96 in on flat ground; 91 in clear. (Horizons: 97 in) | [Trex](https://om.trex.com/academy/how-to-guides/all-guides/how-to-install-trex-composite-fencing/), [mounts sheet](https://trexfencing.com/wp-content/uploads/2019/11/Z-Concrete-Post-Mounts.pdf) | 96 in |
| Kit | One post, cap, four brackets, one top rail and **19 pickets** per section. The bottom rail is aluminum | [install guide](https://pdf.lowes.com/productdocuments/affb85f6-b587-47e0-89e4-08cd872ecae7/72537227.pdf) | One kit per bay plus an end post |
| Hole | 30 in deep, 12 in wide. Four 50 lb bags per post | Trex | Engine volume for a 5 in post gives 4.1 bags of 50 lb, so it agrees |
| Post | Top 74-1/2 in above ground for a 6 ft fence; 12 ft post for 8 ft, 36 in deep | install guide, [Lowe's](https://www.lowes.com/pd/Trex-Fencing-Trex-Seclusions-Woodland-Brown-8ft-H-x-8ft-W-Fence-Panel-Kit/5017529671) | 9 ft for 6 ft is our arithmetic `[assumption]` |
| Frost | Says posts typically do not need to go below frost, as they hold up no occupied structure | Trex | Conflicts with Hoover, Jerith and DSI. Keep frost as a local choice |
| Gate opening | 46-1/4 in in one guide, 91-1/2 in in another (perhaps a double) | both guides | Do not add gates until the guide is opened |

## 7. When the tool should stop and send the job to a person

The engine at 9a3eb9b has none of these except the 811 text on the crew sheet and proposal. A new yard layer appeared while this was written (`src/yard/estimate.ts`, `notesFor`, uncommitted). It adds advisory notes for pools, fences over 6 ft, slopes of 25% or more, 12 ft gates, 811 and property lines. It has none for retaining walls, wind or slats, and its pool note does not stop a 3 ft or split rail fence.

| Trigger | What sources say | Source and tag | Recommended behaviour |
|---|---|---|---|
| Pool | Barrier at least 48 in, measured outside. No 4 in sphere may pass. Gap under: 2 in over grass or gravel, 4 in over solid ground (2018 and 2024 editions) | [ISPSC ch. 3](https://codes.iccsafe.org/content/ISPSC2018P4/chapter-3-general-compliance) `[official]` | Ask "does this enclose a pool?" If yes, warn, refuse heights under 4 ft and refuse split rail |
| Pool gates | Open away from the pool, self-close, self-latch. If the release is under 54 in: pool side, 3 in below the top, no opening over 1/2 in within 18 in. The 2024 edition differs | same; [CPSC 362](https://www.poolsafely.gov/wp-content/uploads/2016/04/Safety-Barrier-Guidelines-for-Residential-Pools.pdf) `[official]` | Add self-closing hinges and a pool latch; our `gate-latch` is not one |
| Chain link at a pool | Mesh opening not over 1-3/4 in. Seen only on a code slide, not in code text | [ICC slides](https://www.iccsafe.org/wp-content/uploads/Layers-of-Protection-2018-ISPSC-compressed.pdf) `[official]` | Warn: a common home mesh is 2-1/4 in |
| Permit | The model residential code exempts fences up to 7 ft. Local rules differ: Renton WA needs one over 6 ft | [IRC R105.2](https://codes.iccsafe.org/s/IRC2024P1/part-i-administrative/IRC2024P1-Pt01-Ch01-SecR105.2), [Renton](https://www.codepublishing.com/WA/Renton/html/Renton04/Renton0404/Renton0404040.html) `[official]` | Always "ask your town". Stronger warning at 7 ft and over |
| Tall or windy | PostMaster: 8 ft fence at 4 ft spacing, and ask a contractor or engineer. Bufftech: see its wind table. CLFMI: consider wind at 8 ft and over with 1 in mesh or less | sections 1 to 3 | 8 ft: "maker or engineer must confirm" |
| Retaining wall | Millcreek UT: none on the wall or within 4 ft. Lake Oswego OR: combined height 8 ft within 5 ft. LA County: rules of its own | [Millcreek](https://www.millcreekut.gov/DocumentCenter/View/5062/1866-Fences-and-Retaining-Walls-Code), [Lake Oswego](https://www.ci.oswego.or.us/planning/fences-walls-and-retaining-walls), [LA County](https://dpw.lacounty.gov/bsd/lib/fp/Building/Building%20Code%20Manuals/2014/BCM%20106.3%20A1%20-%20Fence%20Constructed%20Atop%20Retaining%20Wall%2009-15-14.pdf) `[official]` | Ask. If yes, no order without a person |
| 811 | Free. Notice varies: 2 business days in WA and FL, 3 in NJ and NC | [811](https://811beforeyoudig.com/before-you-dig/) `[third-party]`, [PHMSA](https://primis.phmsa.dot.gov/stakeholder-comms/CBYD/) `[official]` | On the crew sheet, and now in the yard notes. Keep it on the printed list |

**Separate sections of fence.** Each run gets its own ends and is rounded on its own (L:37, L:42), which is how aluminum sellers tell buyers to measure. Two gaps: a run that starts from the middle of another (a T) gets two posts in one place, and a run that starts at a house wall always gets a post.

---

## 8. Worked examples to use as tests

Figures are as the search extract gave them; open the page before copying one into a public claim. "Engine" was run on 2026-12-24 at commit 9a3eb9b. The working copy gave the same results. Waste was set to 0 where the source has none.

**1. Wood, 100 ft, 6 ft high.** [Inch Calculator](https://www.inchcalculator.com/fence-calculator/) `[third-party]`. 8 ft spacing, 3 rails, 5.5 in pickets, 2 in gaps.
Published: **14 posts, 39 rails, 160 pickets.** It rounds 13.5 posts up to 14, takes sections as posts − 1, and 1,200 ÷ 7.5 = 160 exactly.
Engine: 14, 39, **161**. Ours covers to the outside faces of the end posts. Test: posts and rails exact, pickets 160 to 162.

**2. Wood, 120 ft with a gate.** [Lowe's worksheet](https://pdf.lowes.com/howtoguides/1001456054_how.pdf) `[vendor]`. 8 ft spacing, 5.5 in pickets.
Published: **15 sections, 17 posts (15 + 1 + 1 gate), 262 pickets**, then suggests 10% more. 1,440 ÷ 5.5 = 261.8, rounded up. A second extract gave 2 in gaps in the same worksheet; that would be 192, so 262 is the butted case.
Engine, no gate: 15 bays, 16 posts, 263 pickets. With a 4 ft gate mid-run: 17 posts. That match is partly luck: Lowe's adds a post per gate and does not take the opening out. Test: no-gate sections exact, pickets 262 to 264.

**3. Board-on-board, one 8 ft section.** [Omni](https://www.omnicalculator.com/construction/board-on-board-fence) `[third-party]`.
Published: 5-1/2 in pickets with 1-1/2 in overlap = **24**; 3-1/2 in with 1 in = **38**. 23.6 rounds up; the second is exact.
Engine `picketsFor(8, 5.5, -1.5)` = 24 and `picketsFor(8, 3.5, -1)` = 38. Exact. A full 8 ft job gives 25, because it also covers the end posts.

**4. Chain link kits, 100, 150 and 200 ft.** America's Fence Store `[vendor]`: [100 × 4](https://americasfencestore.com/products/100-length-4-galvanized-steel-chain-link-complete-fence-package), [100 × 5](https://americasfencestore.com/products/100-length-5-galvanized-steel-chain-link-complete-fence-package), [100 × 6](https://americasfencestore.com/products/100-length-6-galvanized-chain-link-complete-fence-package), [150 × 4](https://americasfencestore.com/products/150-length-4-galvanized-steel-chain-link-complete-fence-package), [200 × 5](https://americasfencestore.com/products/200-length-5-galvanized-steel-chain-link-complete-fence-package).

| Kit | Line | End and gate posts | Bars | Tension bands | End (brace) bands | Rail ends | Top rail | Ties | Fabric |
|---|---|---|---|---|---|---|---|---|---|
| 100 × 4, U shape | 8 | 4 | 6 | 18 | 6 | 6 | 105 ft | 100 | 100 ft |
| 100 × 5 | not shown | not shown | 6 | 24 | not shown | not shown | not shown | not shown | 100 ft in the title |
| 100 × 6 | 8 | 4 | 6 | 30 | 6 | not shown | not shown | 100 | 100 ft |
| 150 × 4, one 4 ft gate | 11 | 7 | 10 | 30 | 10 | 10 | 147 ft | 200 | 150 ft |
| 200 × 5, two 4 ft gates | 15 | 10 | 14 | 56 | 14 | 14 | 210 ft | 200 | 200 ft |

Side lengths are not published, so line posts depend on the sides you pick. With 35/30/35 ft sides the engine gives 8 line, 4 terminal, 6 bars, 18, 24 and 30 bands, 6 brace bands and 6 rail ends: **all match**. With 30/50/40/50/30 ft sides and two gates it gives 15, 10, 14, 56, 14, 14 and 10 rails: **all match**.
It differs on fabric (**3 rolls for 100 ft**, 4 for the 150 ft kit) and rail (6 sticks where the kit has 5; 8 where it has 7).
Relations worth testing on any open run: `pulls = terminals − 1 − gates`, `bars = brace bands = rail ends = 2 × pulls`, `bands = bars × (height − 1)`. All five kits satisfy every one that can be checked.

**5. Chain link kits, 250 and 500 ft.** [Hoover Fence](https://www.hooverfence.com/galvanized-chain-link-fence-kit-includes-all-parts) `[vendor]`, 4 ft high.
Published, 250 ft: **12 top rails (21 ft), 18 line posts (6 ft), 10 terminals (6 ft 6 in), 18 loop caps, 10 post caps, 14 bars, 42 tension bands.** One extract also gave 14 brace bands and 14 rail ends; another said they were not listed for this size.
500 ft: **24 top rails, 43 line posts, 12 terminals, 16 bars, 48 tension bands, 16 brace bands, 16 rail ends.** The 6 ft, 500 ft kit has 80 tension bands.
The relations in example 4 hold with 2 and 3 gates (gate counts are inferred). 18 line posts + 7 pulls = 25 bays, which is 250 ft at 10 ft. 12 × 21 = 252 ft of rail, so Hoover adds no waste; the engine gives 13 sticks for a 250 ft run.

**6. Aluminum, 46 ft and 87 ft straight runs.** [GreatFence tutorial](https://greatfence.com/knowledge-base/aluminum-fence-gate-calculation-tutorial/) `[vendor]`, 6 ft panels.
Published: 46 ft = **8 panels, 7 line posts**. 87 ft = **15 panels, 14 line posts**. The last panel is cut. End posts are counted apart.
Engine at 72-1/2 in: 8 and 7; 15 and 14. **Exact.**

**7. Vinyl 3-rail, one 75 ft side between two corners.** [Hoover](https://www.hooverfence.com/vinyl-post-and-rail-fence-estimating) `[vendor]`. 8 ft centers, 16 ft rails.
Published: **2 corner posts, 9 line posts, 14 sixteen-foot rails, 1 eight-foot rail, 11 post caps, 32 locking rings.** 9.375 rounds to 10 sections. 14 × 16 + 8 = 232 ft of rail for 225 ft of fence. The ring count allows for 16 rail pieces; the extract does not say how they are cut.
Engine: 10 bays, 9 line posts, 11 posts and caps. The rails cannot be tested until a ranch-rail system exists.

**8. Vinyl panels, 100 ft.** [Inch Calculator](https://www.inchcalculator.com/vinyl-fence-calculator/) `[third-party]`. 8 ft panels, 1 corner, 2 ends.
Published: **13 panels, 14 posts, 11 line posts**, a cap for each. 12.5 rounds up.
Engine, sides 56 + 44 ft: 13, 14, 11. **Exact.** It rounds each side, so 50 + 50 ft gives 14 panels. The source divides the total; ours is the safer way.

**9. Concrete for 20 posts.** [Inch Calculator](https://www.inchcalculator.com/post-hole-concrete-calculator/) `[third-party]`. 3.5 in round posts, 2 ft deep, hole three times as wide.
Published: **1.2026 cu ft per hole, 0.1336 cu ft of post, 1.069 cu ft of concrete each, 21.38 cu ft for 20.**
Engine `20 × holeConcrete(10.5, 24, 3.5, false)` = 21.380. **Exact.** Do not use the page's bag count: it belongs to a different volume (5.1 cu ft).

**Left out.** Omni's 1,000 ft example: the extract pairs 10 ft spacing with 144 posts, which only works at 7 ft. Several small calculator sites whose own totals do not add up. Nothing found gave a full parts list for an L-shaped yard with a gate, so that common case still needs a real yard order as its test.

---

## 9. Defects and gaps in our engine

Ordered by harm to a real order. HEAD = commit 9a3eb9b; WT = working copy at 17:34 UTC.

1. **6 ft vinyl gets an 8 ft post, 24 in deep, at 96 in.** T:15, T:12, T:56-57, S:17, with frost 0 from J:8. Vinyl makers found want 30 in or more, and sell 102, 105 or 108 in posts for this. Every post on the order is wrong and none can be made longer. Entering 30 in of frost gives a 9 ft post, so the default hides the fault. *Fix: minimum embed per system (vinyl 30 in; 40 in at 8 ft) and a yard-set stock list. WT does not fix this.*
2. **4 ft split rail orders 2 rails and 2-hole posts.** WT: `railsFor` S+:28 (HEAD S:21) with S+:24, and the 6.5 ft post at T+:68. A 100 ft run gives 20 rails, not 30, on 6 ft 6 in posts, which is the 3-rail cedar length. A third of the rails are missing and every post is the wrong piece. *A later save at about 17:40 UTC makes 4 ft split rail 3 rails, which fixes the count. The 5.5 and 6.5 ft posts still fit cedar only, and rails should be the user's choice.*
3. **All vinyl posts are one item.** HEAD T:54. A corner cannot be built from line posts. *Fixed in WT (T+:65); needs tests for gate next to corner, gate next to gate, and T junctions.*
4. **Ready-made wood panels with brackets between posts at 96 in centers.** WT S+:22, T+:121. A 96 in panel does not fit the 92-1/2 in gap. *Fix: ask how the panel mounts.*
5. **Chain link fabric: 3% waste is added before rounding to 50 ft rolls.** T:127. 50 ft gives 2 rolls, 100 ft gives 3, 200 ft gives 5, 500 ft gives 11. At our sample prices the extra roll is $110 to $345. A yard will notice on the first try. *Fix: round on net length.*
6. **Racking warnings come far too late.** Vinyl T:124: silent up to 14.4 in of rise per 8 ft bay, against about 3 in for privacy panels. WT aluminum T+:127: silent up to 14-1/2 in, against 6 in for standard panels. Panels that cannot be fitted. *Fix: inches per bay, limit set per product.*
7. **No panel width in the vinyl product.** S:17, T:119, B:23. 6 ft panels cannot be ordered, and `vy-panel-6` does not say which it is. A 100 ft run needs 13 panels at 8 ft or 17 at 6 ft.
8. **8 ft fences are treated like 6 ft ones.** S:11-13, S:17, T:121. Wood at 8 ft spacing where PostMaster allows 4 ft; vinyl with inserts only at gates where Weatherables wants every post reinforced. HEAD gives no warning; the yard layer now says to have it confirmed. *Fix: change the default spacing, embed and inserts too, not just the note.*
9. **Chain link over 4 ft: footings too shallow and no bracing.** T:15, T:125-145. 24 in at 6 ft, against 30 in. No brace rail, truss rod or their fittings at 6 ft and over. Retail 6 ft kits leave bracing out too, so this matters most for 8 ft and commercial work.
10. **5 ft chain link posts are ordered at 8 ft.** T:12 has no 7 ft length. Every post is a size too long.
11. **Wood: "a third" is read the shallow way, and end, corner and gate posts are no deeper.** T:15, T:52. 24 in is within PostMaster's minimum, but below Hoover (30 to 36 in) and Quikrete's third of overall height (36 in). It decides between 8 ft and 9 or 10 ft posts, so the yard must choose. The stock list also has no 9 ft wood post.
12. **Safety questions are missing or only advisory.** Nothing at HEAD. The yard layer now has notes for pools and fences over 6 ft (see section 7), but still nothing for wind or retaining walls, and a pool job can go out at 3 ft high. This is the largest liability in a tool that carries a supplier's name. The standard `gate-latch` (T:147) is not a pool latch.
13. **Frost starts at 0 and nothing says so.** J:8. In a cold state every post may be short. The new yard settings also default to 0 (`src/yard/suppliers.ts`), though each yard can set its own. *Fix: require an answer.*
14. **Brace bands for the bottom tension wire are missing.** T:135 with T:139. Short by one per termination: 6 on the 100 ft U.
15. **Aluminum gate posts are one size, and odd corners still order a corner post.** WT T+:65, T+:110. The odd corner is flagged, but the wrong part stays on the list and swivel mounts are not added.
16. **Vinyl gates are priced per foot with no stock sizes.** HEAD T:123. *Fixed in WT (T+:16-17), but one size list serves every material, and `leafSize` accepts an opening about 3 in wider than the leaf's nominal size. Vinyl kits can be trimmed, not widened.*
17. **Hole sizes.** Chain link terminals use the 8 in line-post hole (T:73, S:15), against about 9-1/2 in. WT aluminum uses 10 in, against 6 to 9 in.
18. **Concrete is counted to ground level.** T:19, T:73. Makers stop 2 to 4 in below, so 24 in deep holes are over by about 9 to 20%, before the 10% waste.
19. **Top rail usually one stick over.** T:128-129. 3% is added on top of the 6 in sleeve loss.
20. **Hog rings at 24 in** against CLFMI's 12 to 18 in (T:140); rail ties at the loose end (T:130). Usually hidden by bags of 100.
21. **T junctions and walls.** L:53-60. Two posts at a T; no way to start at a house wall without a post.
22. **Smaller:** 4 in gravel against 6 in (S:5); 5% picket waste against Lowe's 10% (S:5); no note on pine shrinkage; no steel post for wood fences; no warning for a gate on a slope.

**Correct as it stands:** bag yields; hole volume; bays never over the limit; rails by height for wood; picket and overlap counts; nails and screws; chain link bars, tension bands, rail ends, loop and post caps; 10 ft chain link spacing; 72-1/2 in and 6, 7, 8 ft aluminum posts (WT); each side rounded on its own.

**The underlying fault.** Spacing, embed, post length and racking limit are treated as properties of a *material*. The sources treat them as properties of a *maker's product*: aluminum centers alone run from 71-1/2 to 73-3/8 in for a "6 ft" panel. A yard needs one table per product line: panel width, center spacing, post length by height, minimum embed, hole size, rack limit in inches, gate leaf sizes and gate allowance. Most of 1, 4, 6, 7, 10, 16 and 17 then become data the yard corrects, not code.

## 10. Not found or not verified

- ASTM F567 text; an AWC, Southern Pine Council or cedar trade guide written for fences.
- Searches that included the Merchants Metals and OZCO sites returned nothing usable. Master Halco only for PostMaster. ActiveYards only through Bufftech and Barrette sheets it hosts.
- Maker racking limits for Barrette and Freedom vinyl; a 3-way vinyl post listing; which fence height an 84 in vinyl post pairs with.
- Sakrete's own bag yields. Quikrete's are confirmed.
- A maker's bracketed wood-panel spacing. The 99-1/2 in figure is panel + post.
- Whether 50 ft is the only roll length a given yard sells.
- Local code for any place not named. The model codes above bind only where adopted, and the edition matters.
