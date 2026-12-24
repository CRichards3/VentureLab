# Licensing and legal notes

**Not legal advice.** This is a plain-language reading by a non-lawyer, for planning. Have a lawyer check the customer terms before taking money. Accessed 2026-12-24. `[opened]` = read at the source. `[search]` = read in a search result only.

## What to do

| Area | Rule for Specreel | Risk |
|---|---|---|
| **Cut-out model** | Do not use BRIA RMBG 1.4 or 2.0 commercially without a paid licence. **Check rembg: its current default is RMBG-2.0** | High, easy to get wrong |
| **Customer photos** | Customer confirms in writing that they own or may adapt every photo | High |
| **Claims** | Written source for every factual claim. Refuse health, safety and "clinically proven" claims | High |
| **Samples for prospects** | Keep private. Do not publish a brand's photos without permission | Medium |
| **Music** | Our own synthesised audio, or silent. Never ship a platform library track inside a file | Low if followed |
| **Demo photos (ABO)** | Commercial use allowed with credit | Low |
| **Fonts** | OFL fonts are fine in video. Keep licence files with the app | Low |
| **AI labels** | Usually not needed for our method. Re-check if any generative step is added | Low |
| **H.264** | No action for making and delivering files | Low |

## Customer photos

- The photographer is normally the first owner. Paying for a shoot does not change that. The US Copyright Office says so `[search]` https://www.copyright.gov/engage/photographers.
- Exceptions: a staff photographer (employer owns), or a signed agreement. Freelance product photos often do not fit the "work made for hire" categories, so brands usually need an assignment or a licence `[search]` https://copyrightalliance.org/education/industry/photographers/.
- **Animating a photo makes an adapted version.** A licence for "web use" may not cover it, or paid ads. We did not find a source on this exact point; treat it as an open question `[estimate]`.
- Supplier and marketplace photos are a common trap. A dropshipper usually does not own them `[estimate]`.
- Studio terms vary. Ask former studio clients to check theirs.

**Intake wording to have reviewed:** "I own these photos or have permission to adapt them and use them in paid advertising. I will cover claims arising if that is not true."

**Spec samples:** making a sample from a brand's public photo and sending it only to that brand is common practice, not a legal right. Watermark it, delete it on request, and never post it.

## Fonts

- The Open Font License lets you use fonts for "any kind of design work". Its FAQ names **"video titling"** and says no acknowledgement is required `[opened]` https://raw.githubusercontent.com/silnrsi/font-gentium/master/OFL-FAQ.txt.
- Finished videos are not bound by the OFL. The font files are. If the app ships them, include the copyright notice and licence text, and do not sell the font alone `[opened]` https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt.
- If a customer supplies a brand font, they must hold a licence that covers our use.

## Music

| Source | Can we put it in a delivered file? |
|---|---|
| Sound we synthesise ourselves | Yes. We own it. Best default |
| TikTok Commercial Music Library | **No.** Commercial use outside TikTok is "not permitted". Each track also has listed "Usable Placements" `[search][vendor]` https://www.tiktok.com/legal/page/global/commercial-music-library-user-terms/en |
| Meta Sound Collection | **No.** Reported as licensed only for Meta's own apps `[search][third-party]` https://www.lilachbullock.com/meta-sound-collection/. Meta's terms were not read |
| Instagram's main music library | No for business use. Described as personal, non-commercial `[search][third-party]` https://sriplaw.com/blog/instagram-business-accounts-and-copyright/ |
| Paid stock music | Only if the licence covers client work and paid ads. Keep the certificate |

- TikTok business accounts are shown only commercial-library sounds `[search][vendor]` https://ads.tiktok.com/resources/help/article/commercial-music-library?lang=en.
- **Deliver two files: one with our audio and one silent.** The customer can then add a library track inside each platform.

## Background-removal models

Code and weights can carry different terms, and training data adds a third question.

| Model | Code | Weights | Training data | For a paid product |
|---|---|---|---|---|
| **BiRefNet** | MIT `[opened]` | MIT. Author: **"yes, the released weights may be used commercially"** `[opened]` | Includes DIS5K and others, some non-commercial | **Best open choice.** Keep the MIT notice. The author calls his view "not legal advice" |
| **U2-Net** | Apache 2.0 `[opened]` | In the same repo; mirrors treat as Apache 2.0 `[search]` | DUTS. Terms unclear: "unknown" on one card, non-commercial on another `[search]` | Usable with some residual doubt |
| **IS-Net / DIS** | Apache 2.0 `[opened]` | **No clear licence.** Written permission was requested on 20 Aug 2026; still open with no author reply `[opened]` | DIS5K | Avoid until the author answers |
| **RMBG-1.4** (BRIA) | n/a | Non-commercial; paid agreement needed `[search]` | Not checked | **Do not use** without a licence |
| **RMBG-2.0** (BRIA) | n/a | Paid agreement needed for commercial use `[opened]` in the rembg README | Not checked | **Do not use** without a licence |
| **BEN3** (Prama) | MIT, per rembg README `[opened]` | Same | Not checked | Possible alternative |
| **IMG.LY background-removal-js** | **AGPL** `[opened]` | Not checked | Not checked | Avoid in a closed app without a commercial licence |

**DIS5K terms** `[opened]`: "available for non-commercial use in research or educational purpose", and "commercial use of this dataset is prohibited even after copying, editing, processing". They cover the **dataset**. Whether they reach a model trained on it is not settled. BiRefNet's author argues they do not, because weights hold no copies and users never accepted the dataset terms.

**The rembg trap.** rembg itself is MIT, but it downloads models with their own licences. Its README now lists `bria-rmbg` (RMBG-2.0) as **"The default"** and says it needs a paid agreement for commercial use `[opened]`. Always name the model, for example `new_session("birefnet-general")`, and record it in the build.

**Lowest-risk option:** ask the customer for a transparent PNG, or cut out by hand.

Sources, all opened: https://github.com/ZhengPeng7/BiRefNet and issue https://github.com/ZhengPeng7/BiRefNet/issues/331, https://github.com/xuebinqin/U-2-Net, https://github.com/xuebinqin/DIS (terms PDF in the repo) and issue https://github.com/xuebinqin/DIS/issues/150, https://github.com/danielgatis/rembg, https://github.com/imgly/background-removal-js. Search only: https://huggingface.co/briaai/RMBG-1.4.

## Amazon Berkeley Objects photos in demos

- Licence is **CC BY 4.0**. It changed from the non-commercial version in 2023, and older papers still show the old one `[opened]` https://github.com/awslabs/open-data-registry/blob/main/datasets/amazon-berkeley-objects.yaml.
- A mirror says an old CC BY-NC file is still in the storage bucket `[search]` https://huggingface.co/datasets/codepawl/abo-glb. Save a copy of the registry page with today's date.
- **You must:** credit the source, link the licence, and say you changed the image. Do not suggest Amazon endorses you.
- Suggested credit: "Product photo: Amazon Berkeley Objects (c) Amazon.com, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Cut out and animated." Put it on the portfolio page and in the video description.
- CC BY does not cover trademarks. Prefer products with no visible brand, and label the piece as a demonstration, not client work.

## AI-content labels

Our method moves a real photo with ordinary graphics code. It generates no people, voices, scenes or product parts.

| Where | Rule | For us |
|---|---|---|
| TikTok organic | Disclose AI or significant edits that show "realistic-looking people or scenes". Not needed for small edits or artistic styles `[opened][vendor]` https://www.tiktok.com/creator-academy/en/article/ai-generated-content-label | Normally no label |
| TikTok ads | Label needed for content fully AI-made or changed beyond minor tweaks. Removing or changing a background is reported as minor `[search][third-party]` https://adtestbench.com/guides/ai-ad-disclosure-rules/. Policy reportedly updated Nov 2026 | Normally no label. Check the current page before launch |
| Meta ads | "AI info" is applied for significant edits with Meta's AI tools, and for outside tools detected through signals such as C2PA `[search][vendor]` https://about.fb.com/news/2025/02/gen-ai-transparency-metas-ads-products/ | Normally none. **If the customer turns on Meta's enhancements, a label may appear** |
| EU | AI Act Article 50 has applied since 2 Aug 2026. Deepfake labelling covers AI content that looks real `[search][third-party]` https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force | Unlikely to apply |
| New York | Ads with a "synthetic performer" must say so since 9 June 2026: $1,000, then $5,000. It can apply even without AI `[search][third-party]` https://www.cooley.com/news/insight/2026/2026-01-29-new-york-enacts-synthetic-performer-disclosure-law-for-advertisements-including-those-using-generative-ai | Does not apply without people. Keep it that way |

- An AI cut-out is an AI edit in the literal sense. **Say "we don't use AI to generate or redraw your product", not "no AI".**
- The set is virtual. Do not present it as a real location, and keep product scale honest.

## Advertising claims

- Advertisers **and ad agencies** need a reasonable basis for claims before an ad runs, including implied ones (FTC) `[search]` https://www.ftc.gov/sites/default/files/attachments/training-materials/policy_substantiation.pdf.
- Agencies can be liable for ads they make for clients. It depends on their part in the work and who controlled it `[search][third-party]` https://natlawreview.com/article/ftc-continues-to-focus-ad-agency-liability. **"The customer told us" helps but is not a shield.**
- Practice: the customer supplies and signs each claim with its source; we refuse anything that looks wrong; no invented reviews, ratings, discounts or countdowns.
- Animation can make a claim too. Do not show water, heat or drop effects the product has not been tested for.

## H.264

- Via LA's licence charges **no royalty for internet video that is free to viewers** `[search][vendor]` https://www.via-la.com/licensing-2/avc-h-264/. The 2026 increase, up to $4.5M a year, concerns large streaming services seeking new licences `[search][third-party]` https://www.tomshardware.com/service-providers/streaming/h264-streaming-license-fees-jump-from-100000-to-4-5-million.
- Making and delivering ad files is ordinary use. Shipping an encoder inside a product sold at scale is a separate question. Also check the FFmpeg build: x264 is GPL `[estimate, general knowledge]`.

## Not verified

- Meta's Sound Collection and music terms, and Instagram's labelling page (loaded empty).
- TikTok's current ads policy text on AI content. TikTok's music terms were read in search text only; the opened page returned no body.
- Whether adapting a photo needs wording beyond a standard studio licence.
- Whether dataset limits bind users of trained weights. No court has settled this for cut-out models, as far as we found.
