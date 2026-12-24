# Hachure: map data, fonts and rights

Not legal advice. This is a careful reading of licences by a non-lawyer, 2026-12-24. Lines tagged `[opened]` were read at the source. Lines tagged `[search]` rest on a search tool's extract; open the page before relying on it.

## What this means for the business

1. **You can sell these prints and files.** OpenStreetMap, Overture, Natural Earth and US elevation data all allow commercial use at no cost.
2. **Keep the credit on the artwork.** A line in the Etsy listing alone is not enough. Details in section 3.
3. **The live-fetch plan has a problem that is not about licensing.** Overture tells people not to use the exact tile files we planned to fetch: "Don't use these tiles in production", built "for data inspection only", with no promise of availability `[opened]`. Each release is deleted after about 60 days. The December file carries an expiry date of 15 February 2027 in its own header `[opened]`. See section 5.
4. **The terrain credit in the app is wrong outside the United States.** `src/engine/credits.ts` always prints "USGS 3DEP". A live tile for London came from the UK Environment Agency, one for Queenstown from New Zealand's LINZ, and one for Paris from EU-DEM `[opened]`. Each needs its own credit. Fix this before selling any non-US terrain.
5. **Sell PNG and PDF. Hold back SVG** until a lawyer has answered question 1 in section 7.
6. **Do not touch Google, Apple, Mapbox, MapTiler, Esri or Stadia for this product.** Each one restricts or complicates selling prints, and none is needed.

## 1. Verdict table

"Print" means selling a paper print. "Digital" means selling a PNG or PDF. Credit wording is in section 2.

| Source | Licence | Commercial use | Print | Digital file | If you pass on the data | API limits, cost | Verdict | Lawyer? | Source and how read |
|---|---|---|---|---|---|---|---|---|---|
| OpenStreetMap data | ODbL 1.0 | Yes | Yes, with notice | Yes, with notice | A changed database must stay ODbL | None for data; free | **Use** | Yes: vector files | [ODbL text](https://raw.githubusercontent.com/spdx/license-list-data/main/text/ODbL-1.0.txt) `[opened]` |
| Overture: transportation | ODbL 1.0 (OSM plus TomTom) | Yes | Yes | Yes | Same as OSM | Free; see section 5 | **Use** | As OSM | [Overture attribution](https://github.com/OvertureMaps/docs/blob/main/docs/_generated_attribution.mdx) `[opened]` |
| Overture: base (land, water, land use) | ODbL 1.0 | Yes | Yes | Yes | Same as OSM | Same | **Use**; skip `land_cover` or credit ESA | As OSM | same `[opened]` |
| Overture: buildings | ODbL 1.0; mixes OSM, Microsoft, Google, Esri Community Maps, an East Asia set, Spain's IGN, Vancouver, USGS | Yes | Yes | Yes | Same as OSM | Same | **Use**, with full source list online | No | same `[opened]` |
| Overture: divisions (place boundaries) | ODbL 1.0 (OSM, geoBoundaries, Esri, LINZ) | Yes | Yes | Yes | Same as OSM | Same | **Use**; a search index made from it is an ODbL database | No | same `[opened]` |
| Overture: places (businesses) | CDLA Permissive 2.0, Apache 2.0 (Foursquare), CC0. **No OSM data** | Yes | Yes | Yes | Include licence text; keep the Foursquare notice | Same | **Use with care**: business names are often trademarks | No | same, and [places guide](https://github.com/OvertureMaps/docs/blob/main/docs/guides/places/index.mdx) `[opened]` |
| Overture: addresses | No single licence; 175+ sources | Mostly | Mostly | Mostly | Varies. Three Michigan counties (Allegan, Kent, Muskegon) use limited, revocable licences | Same | **Do not use** unless one country's terms are checked | Yes, if used | same `[opened]` |
| tile.openstreetmap.org | OSMF policy on top of ODbL | Tolerated, may be cut off | Not suitable | Not suitable | No bulk download, prefetch or offline use | No guarantee; free | **Do not use** | No | [tile policy](https://github.com/openstreetmap/owg-website/blob/master/policies/tiles.md) `[opened]` |
| Nominatim public search | OSMF policy on top of ODbL | Tolerated for light use | n/a | n/a | No reselling of results | Max 1 request a second for the **whole site**; autocomplete banned; no built-in use in "vibe-coding platforms" | **Do not use** for the city search | No | [Nominatim policy](https://github.com/openstreetmap/owg-website/blob/master/policies/nominatim.md) `[opened]` |
| Overpass public server | Operator policy on top of ODbL | Extract says commercial apps are against policy "in pretty much all cases" | n/a | n/a | ODbL | 10,000 queries and 1 GB a day quoted for one-off use | **Do not use** | No | [OSM wiki](https://wiki.openstreetmap.org/wiki/Overpass_API) `[search]` |
| Protomaps daily builds | ODbL | Yes | Yes | Yes | ODbL | Copy it; hotlinking discouraged; about 120 GB for the world | **Use**: best fallback for section 5 | No | [Protomaps docs](https://github.com/protomaps/docs/blob/main/basemaps/downloads.md) `[opened]` |
| Mapbox | Contract | Paid plan | Limited: Studio exports capped at 100 images over the account's life; more by order form | Only "non-extractable" files such as PDF, JPG, PNG | No | Paid; print price not found | **Do not use** | Yes, if used | [July 2026 terms](https://cdn.prod.website-files.com/609ed46055e27a02ffc0749b/6a60463142f6478d57642594_Mapbox%20Product%20Terms%20(July%2021,%202026).pdf) `[search]` |
| Google Maps and Earth | Contract and brand rules | No, for this | **No.** Posters and mugs are on the "don't" list | No: current terms bar exporting content for use outside the service | No | Paid API | **Do not use**, and do not trace | No | [Geo guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/), [terms](https://cloud.google.com/maps-platform/terms) `[search]` |
| Apple Maps | Developer agreement | Unclear | No clear permission found; caching is restricted | Same | No | Developer account | **Do not use** | Yes, if used | [agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) `[search]` |
| Stadia Maps, Stamen styles | Contract; Stamen styles CC BY-NC-SA with a paid-plan exception | Paid plan | Up to 5,000 copies per image; a poster designed for revenue is "contact us" | Same | No | Paid | **Do not use** without written consent | Yes, if used | [terms](https://stadiamaps.com/terms-of-service/), [FAQ](https://stadiamaps.com/faqs/) `[search]` |
| MapTiler Cloud | Contract | Paid plan | Internal use only, A4 maximum | Commercial derivatives need a custom licence | No | Paid | **Do not use** | Yes, if used | [cloud terms](https://www.maptiler.com/terms/cloud/) `[search]` |
| Thunderforest | Map images CC BY-SA 4.0 | Yes | Yes, but share-alike applies to the image | Yes, but buyers could legally copy and resell it | Share-alike | From $125 a month quoted by a third party | **Do not use** | Yes, if used | [terms](https://www.thunderforest.com/terms/) `[search]` |
| Esri basemaps | Contract | Own marketing yes | Direct resale needs permission (older version of the page) | Same | No | Account | **Do not use** | Yes, if used | [static map terms](https://doc.arcgis.com/en/arcgis-online/reference/static-maps.htm) `[search]` |
| Natural Earth | Public domain | Yes | Yes | Yes | Free | Free | **Use** | No | [licence](https://github.com/nvkelso/natural-earth-vector/blob/master/LICENSE.md) `[opened]` |
| GeoNames | CC BY 4.0 | Yes | Yes | Yes | Keep the credit | Bundle the file, avoid the API. API quota pages disagree: 10,000, 20,000 or 30,000 a day | **Use with care**; Natural Earth may be enough | No | [export page](https://www.geonames.org/export) `[search]` |
| USGS 3DEP and National Map | US public domain | Yes | Yes | Yes | Free | Free | **Use** | No | [terrain attribution notes](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) quoting USGS `[opened]` |
| AWS Terrain Tiles | A mix of 13 upstream sources | Yes for every source listed | Yes, with the right credit | Same | Follow each source | Free, no key. Tested tile dates from 2017, so expect no updates | **Use**, credit by region | No | same `[opened]`, live tiles `[opened]` |
| Copernicus DEM GLO-30 | Own free licence | Yes, by several summaries | Yes, with notice | Yes, with notice | Pass on the notice | Free on AWS | **Use with care**: read the licence PDF first | Light check | [example of the notice](https://www.peakyas.com/data-sources/), [AWS registry](https://registry.opendata.aws/copernicus-dem/) `[search]` |
| US Census TIGER/Line | US public domain | Yes | Yes | Yes | Free; "TIGER/Line" is a trademark, keep it out of product names | Free | **Use**: the way to sell US street SVGs with no ODbL question | No | [2021 technical documentation](https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2021/TGRSHP2021_TechDoc_Ch1.pdf) `[search]` |
| Eight typefaces | SIL OFL 1.1 | Yes | Yes | Yes, outlined or embedded | Never sell a font alone; ship the licence with the app | Free | **Use** | No | [OFL text](https://raw.githubusercontent.com/google/fonts/main/ofl/syne/OFL.txt), [OFL FAQ](https://raw.githubusercontent.com/silnrsi/font-gentium/master/OFL-FAQ.txt) `[opened]` |
| npm libraries in the app | MIT, ISC; BSD-3-Clause for `pmtiles`, `pbf`, `@mapbox/vector-tile` | Yes | Not in the print | Not in the file | Keep the copyright notices with the app | Free | **Use** | No | `package-lock.json`, npm registry `[opened]` |

`lightningcss` (MPL-2.0) and TypeScript (Apache-2.0) are build tools. Their code is not meant to ship in the app.

## 2. Credit wording

| When the drawing uses | Print on the artwork |
|---|---|
| Any Overture ODbL theme, or OSM | `© OpenStreetMap contributors, Overture Maps Foundation. Data: ODbL, openstreetmap.org/copyright` (already in the app). Overture uses the first sentence itself on its own map `[opened]` |
| Overture `land_cover` | Add `© ESA WorldCover project 2020 / Contains modified Copernicus Sentinel data (2020) processed by ESA WorldCover consortium` |
| Vancouver buildings | Put `Contains information licensed under the Open Government Licence – Vancouver` in the online source list |
| Natural Earth | Not required. `Made with Natural Earth` is polite |
| GeoNames | Not on the art if only used for search. Credit and link in the app footer |
| Copernicus DEM | `Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved` `[search]` |
| TIGER/Line | `Source: U.S. Census Bureau` |

**Terrain tiles.** The tile itself says where it came from, in the header `x-amz-meta-x-imagery-sources`. A browser is allowed to read it `[opened]`. Map the prefix to the credit:

| Prefix in header | Where | Credit (from the project's own attribution file `[opened]`) |
|---|---|---|
| `ned`, `ned13`, `ned_topobathy` | United States | `3DEP data courtesy of the U.S. Geological Survey` |
| `srtm`, `gmted` | Most of the world | `SRTM and GMTED2010 data courtesy of the U.S. Geological Survey` |
| `etopo1` | Sea, and gaps | `ETOPO1: U.S. National Oceanic and Atmospheric Administration` |
| `eudem` | Most of Europe | `Produced using Copernicus data and information funded by the European Union - EU-DEM layers` |
| `uk_lidar` | UK | `© Environment Agency copyright and/or database right 2015. All rights reserved` |
| `nzlinz` | New Zealand | `Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government` |
| `nrcan_cdem` | Canada | `Contains information licensed under the Open Government Licence – Canada` |
| `mx_lidar` | Mexico | `Source: INEGI, Continental relief, 2016` |
| `kartverket` | Norway | `© Kartverket` |
| `austria` | Austria | `© offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich` |
| `geoscience_au` | Australia, some coasts | `© Commonwealth of Australia (Geoscience Australia) 2017` |
| `pgdc_5m` (taken to be ArcticDEM) | North of 60° | `DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736` |

Prefixes come from the project's footprint file `[opened]`. The credits for the UK, New Zealand and Austria sources look alarming ("all rights reserved") but the licences under them are open: UK Open Government Licence 3, CC BY 3.0 NZ, CC BY 3.0 AT.

## 3. The questions you asked

### Is a sold PNG, PDF or SVG a "produced work"?

| Format | Answer | Confidence |
|---|---|---|
| Paper print, PNG, JPG | Yes. The licence's own definition of a produced work is "a work (such as an image...)" `[opened]` | High |
| PDF | Very likely. A third party quoting the OSM Foundation guideline says it lists PNG, JPG, PDF and SVG as usual examples `[search]`. Our PDF does contain real vector lines | Medium to high |
| SVG | Probably, by the same quote. The guideline's test is purpose: if the result is "intended for the extraction of the original data, then it is a database and not a Produced Work" `[search]` | Medium. Ask a lawyer |

A produced work can be sold under your own terms. No share-alike applies to the picture itself.

### Must the credit be on the artwork?

Put it on the artwork. Here is why each alternative is weaker.

| Place | Good enough? | Reason |
|---|---|---|
| **In the margin of the art** | Yes | Section 4.3 asks for a notice likely to reach anyone who "uses, views, accesses" the work `[opened]`. OpenStreetMap's copyright page says printed works should carry the full web address "on the page" `[opened]` |
| Back of the print | Arguable, weak | The buyer sees it. A visitor looking at a framed print does not. Also, one-sided print-on-demand posters have no printable back |
| Paper insert | Weak | Separated on day one. One Printful page says pack-ins cannot go with wall-art-only parcels; another conflicts `[search]` |
| Listing only | No | The licence notice belongs with the work. A listing is not seen by later viewers |
| **Listing as well as the art** | Best | A 2020 draft guideline asks for packaging, point of sale and, where possible, the item `[search]`. It is a draft. Doing both costs nothing |

The credit can be small and quiet. It must stay readable. Never offer "remove the credit" as a paid extra.

There is an exemption for static images covering under 10,000 square metres or fewer than 100 features `[search]`. A city print is far above that, so ignore it.

### What must the personalisation tool offer?

The app simplifies streets and cuts blocks. That can make a "derivative database". When a print made from one is used publicly, section 4.6 says you must offer recipients either the changed database or the method used to change it. Online copies must be free `[opened]`. The OSM Foundation FAQ says the offer is on request `[search]`.

The cheap way to comply:

1. One page, linked from the app and the shop, naming the Overture release, the themes used, and what the code does to them.
2. Publish the processing scripts under an open licence, **or** promise the simplified extract free on request. The scripts alone satisfy option (b).
3. Save the release name and map area with each order, so an old order can still be answered after Overture deletes the release.
4. If the app ships baked place files (the current `dist/index.html` does), offer those files under ODbL with a visible link. **This link is still missing.**
5. If you host your own tiles, label them ODbL. They are then their own offer.

A buyer's names, dates and GPX track do not become open data. They sit in a separate layer of a picture. Keep them out of any database you publish.

### Vector exports

- **Sell now:** PNG, and a print PDF with the credit in it.
- **Do not sell yet:** SVG of street or water data. It is the clearest invitation to extract the geometry.
- **If laser-cut or plotter buyers ask for SVG,** there are two clean routes. Use TIGER/Line for US streets, which is public domain. Or sell the SVG openly under ODbL, and accept that the buyer may share it.
- US terrain SVGs (contours, hachures) from USGS data have no ODbL issue, as long as no OSM water is in them.

## 4. Fonts

- Posters made with OFL fonts need no permission and no credit. The official FAQ names posters `[opened]`.
- Outlined text in a PDF or SVG is artwork. Embedding a subset in a PDF is also allowed `[opened]`.
- The app embeds the font files, so the notice and licence must travel with it. The font files do carry a copyright line and a licence link inside them `[opened]`, but a user cannot easily see those. **Add a "Fonts and licences" panel** with the eight copyright lines, the OFL text, and the MIT, ISC and BSD notices. A search of the built `dist/index.html` found no readable licence notices for the libraries.
- **Alfa Slab One reserves the name "Alfa Slab".** The FAQ treats a cut-down web font as a modified version that should not use a reserved name `[opened]`. Ours is cut down. The risk is small, and the simplest fix is to swap that one font. The other seven declare no reserved name.

## 5. The live-fetch plan needs changing

| Fact | How read |
|---|---|
| Overture's docs: "Don't use these tiles in production. Overture may change their layers, properties, and zoom levels in any release without notice, and doesn't commit to their availability or performance." | [cloud-sources.mdx](https://github.com/OvertureMaps/docs/blob/main/docs/getting-data/cloud-sources.mdx) `[opened]` |
| Releases are kept 60 days at most. Only 2026-11-18 and 2026-12-16 exist today; they expire 18 January and 15 February 2027 | bucket listing and file headers `[opened]` |
| The base file alone is 193 GB. Hosting the whole world is not a small job | file header `[opened]` |
| Browsers may read the files (CORS is open) | file header `[opened]` |

This is a warning, not a licence term. The data may still be used commercially. So:

- **For an owner-run studio** making art to order: fine. Fetch, save the extract with the order, and update the release name monthly.
- **For a public tool customers rely on:** do not point it at Overture's bucket. Cut your own extract of the places you sell, or copy a Protomaps build, and host that.
- Do not hard-code the release. Test each new release before switching.

## 6. Names, logos and customer files

General US trademark practice, not advice. Search found shop listings and blog posts here, not court rulings on map prints.

| Subject | What was found | Rule for the shop |
|---|---|---|
| City, state, park and mountain names | Place names are treated as descriptive unless they have become a brand `[search, attorney answers]` | Fine as titles. Avoid park-service emblems and arrowheads |
| Race names and logos | The Boston Athletic Association holds registrations that cover posters (see `experiments/map-prints/RESEARCH.md`). Many Etsy shops use race names anyway `[search]`; that is not permission | No race name, logo, medal or course file in listings, tags or samples. Say "your marathon". If a buyer types a race name into their own print, risk falls but does not vanish. **Ask a lawyer** |
| Golf courses | Many prints name famous clubs `[search]`. No case or permission found | Do not sell named courses. A club could commission its own |
| Teams, stadiums, universities | Logos and team colours used together can suggest a brand link `[search]` | No names, logos or colour pairings. A street map near a stadium is fine; do not label the stadium |
| City seals and flags | New York City restricts its seal by law `[search]` | Never use seals. Check a flag before using it |
| Transit maps | In 2020 New York's MTA had an Etsy artist's own redrawn subway map taken down. It returned after a counter-notice ([Vice](https://www.vice.com/en/article/the-mta-is-going-after-an-etsy-artist-over-a-new-york-subway-map-it-didnt-make/), [NY1](https://ny1.com/nyc/all-boroughs/transit/2020/01/18/man-who-created-his-own-version-of-subway-map-has-dispute-with-mta)) `[search]`. London's rules were not found | No transit maps, line colours or route bullets |
| Landmark and business names | Overture's places data is full of brand names | Leave them off by default |
| "Strava", "Garmin", "Etsy" | Trademarks | Say "GPX file" in titles. Do not use the logos |
| A buyer's GPX | No source found that settles who may print an exported file | Take files the buyer exported by hand. Do not connect to the Strava API: its June 2026 agreement limits data display to that one user and restricts access `[search]`. Add a tick-box: "This is my own recording, or I have permission." Delete the file after delivery. A route can reveal a home address, so never use one as a sample |
| A buyer's text and photos | Theirs | Same tick-box. Refuse logos |

## 7. For a lawyer

One hour with someone who knows open data and trademarks should cover it. In order of value:

1. Is an SVG, or a vector PDF, of ODbL street geometry a produced work when sold as decor?
2. Is the corner credit plus a "how we made this" page enough for sections 4.3 and 4.6?
3. Can a buyer's own typed race name be printed on a one-off order?
4. Shop terms: buyer warranty for GPX and text, and personal-use limits on files, without restricting rights in the OSM data.
5. Name clearance for "Hachure". No clearance has been done.

## 8. Not settled

- The OSM Foundation's own attribution and produced-work pages could not be opened here, only read through search extracts. Read both before launch: [attribution](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines), [produced work](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Produced_Work_-_Guideline).
- Overture's FAQ has been quoted as not requiring text credit on maps `[search]`. OpenStreetMap requires it. Follow OpenStreetMap.
- Contract terms for Mapbox, Google, Apple, Stadia, MapTiler, Thunderforest and Esri were read only in extracts. That is enough to avoid them, not enough to rely on them.

---

## 6. The shop, the rooms and the listing pictures (added 24 December 2026)

| Thing | Whose it is | Can it be used commercially | What to do |
|---|---|---|---|
| Rooms behind the prints | Ours. Modelled from simple shapes in `mockups/rooms.py`; no stock photo, texture, model or AI image went in | Yes | Say they are computer drawings. Do not present them as photos |
| Blender (used to render the rooms) | GPL program | Yes. Blender's makers say the pictures you make belong to you `[from general knowledge, not opened here]` | Nothing |
| Interface type, Familjen Grotesk | SIL OFL 1.1 | Yes | Never sell the font by itself |
| Room and print pictures for Etsy | Ours, over ODbL map data | Yes | The credit line stays visible on the art |
| **Map pieces inside the practice shop page** | OpenStreetMap contributors and Overture, under the ODbL; terrain from the USGS and others | Yes, with a duty | See below |

**Before the shop page goes online.** `dist-shop/shop.html` carries small extracts of map data so its previews work with no network. That is passing on a database, not just a picture. The ODbL then asks you to say the extracts are under the ODbL and to link the licence. The footer already says so. Two ways to avoid the question: serve finished pictures instead of live drawings, or draw on a server and send only the picture. Selling on Etsy does not raise it, because buyers get pictures and PDFs.
