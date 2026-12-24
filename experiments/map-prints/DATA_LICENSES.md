# Data licences

Not legal advice. This is a developer's reading of the licences, and the points marked **open** need a lawyer before anything is sold.

| Data | Where it is used | Source | Licence | Credit printed |
|---|---|---|---|---|
| Streets, water, parks and blocks for six cities | `src/data/places/*.bin` | Overture Maps release 2026-12-16.0, read from its public S3 bucket | ODbL 1.0. Overture's own `sources` column named OpenStreetMap for water and land use in all six cities. In the Paris street extract I counted 410,981 OpenStreetMap and 4,916 TomTom entries, all marked ODbL 1.0. The street mix in the other five was not counted. | "© OpenStreetMap contributors, Overture Maps Foundation. Data: ODbL, openstreetmap.org/copyright" |
| Two lakes, buildings around two samples, water on the five grounds | `src/data/lakes`, `src/data/buildings`, `src/data/terrain` | Overture release 2026-12-16.0, partly through its map tiles | ODbL 1.0. Each fetched file lists the data sets its tiles named, in its `sources` field. Buildings can also come from Esri, Microsoft or Google sets that Overture merges; Overture publishes that theme under ODbL | same line |
| Any other place | `.cache/`, and `map-data/` beside each order | The same tiles, fetched when you ask | ODbL 1.0 | same line |
| Ground | `src/data/terrain/*.bin`, `.cache/` | AWS Terrain Tiles. Each tile names its surveys in a header, and those names are kept with the file | Depends on the survey. In the US, 3DEP, which is public domain; USGS asks for credit | "Terrain: 3DEP data courtesy of the U.S. Geological Survey. Via AWS Terrain Tiles", or the wording for the surveys used |
| Country outlines | `src/data/world.bin` | `world-atlas` 2.0.2, from Natural Earth | Data public domain, package ISC | "Outlines: Natural Earth" |
| 28,241 town names and positions | `src/data/cities.bin` | GeoNames, through the `all-the-cities` 3.1.0 package (MIT). Shortened to US towns of 2,000 people and up, and 20,000 elsewhere | CC BY 4.0 | None on the print, because a town's position is not drawn. Credited in the page footer and the licences panel |
| 141 lake names and positions | `src/data/lake-names.json` | Typed by hand, then each checked against the lake the map holds at that point | None needed | none |
| Three sample routes | `samples/`, `src/data/samples/` | Invented here. The marathon follows San Francisco streets from the data above, so treat it as ODbL too | ODbL 1.0 for the marathon | "Sample route: invented, not a real recording or course" |
| A person's own GPX | Read in the browser, or beside the order list | Theirs | Theirs | "Route from your own GPX recording" |

**Terrain outside the US.** `src/engine/credits.ts` holds the wording for the surveys in the terrain tile project's attribution list: Copernicus EU-DEM, Land Information New Zealand, Canada, Norway, Austria, Australia, Mexico, England, and the global SRTM, GMTED2010 and ETOPO1 sets. A survey it does not know is printed by its own name, not hidden. **Open:** the England wording ends "All rights reserved". Check its terms before selling a print of English hills. Read the terms for any country you start selling in.

**Overture's tiles are for inspection, not production.** That is a rule about the service, separate from the data licence. `README.md` says how to host your own.

## Is a print a "produced work" or a "derivative database"?

ODbL treats these differently. A **produced work** (a picture made from the data) needs a notice but can be sold under any terms. A **derivative database** must itself be offered under ODbL.

1. **The baked place files are a derivative database.** I simplified streets, dropped fields, and cut the ground between streets into blocks. That is a changed database, not a picture. The files in `src/data/places/`, `src/data/lakes/`, `src/data/buildings/` and the water in `src/data/terrain/` are therefore offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), and the scripts that make them are in `data-pipeline/`.
2. **The HTML file distributes that database**, because the files are embedded in it. Anyone who publishes it must keep the notice and offer the data. The studio's licences panel does this: it writes the built-in streets, water, parks, blocks and lakes as GeoJSON with a licence note. Building outlines are not in that download; the note says so.
3. **An exported print is treated as a produced work.** The OSM Foundation guideline says PNG, JPG, PDF, SVG and printed maps usually are, unless they are made so the data can be extracted.
4. **Vector files are the weak spot (open).** A PDF or SVG contains real street geometry. In favour of "produced work": coordinates are in paper millimetres, there are no street names, tags or IDs, and the purpose is decoration. Against: someone could trace the geometry back out, and the guideline itself says vector maps are not a bright line. So the studio, the command line and the catalogue all label an SVG with street or shore data "for your own production use", and the collection only makes SVGs for the two pieces that contain no OpenStreetMap data. Selling only paper, PNG or JPG lowers the risk.
5. **Even for a produced work, a buyer may ask for the database behind it.** Offering the baked files and scripts answers that.

## Attribution

- The OSM Foundation FAQ says printed works should carry "© OpenStreetMap" and the full address openstreetmap.org/copyright. Every street print carries both, and there is no switch to remove them.
- Unit tests check the credit on all twenty drawings at every size and shape, at 5 pt or larger, inside the trim, and in the SVG output.
- Unit tests also check that the terrain credit follows the surveys each tile names.
- Overture has been quoted as not requiring text credit on maps. That conflicts with the OSM position, so the stricter one is followed.
- A shop listing should show the credit too. A 2021 draft guideline asks for it at the point of sale.

## Names

Race names, race logos and course marks are not included and must not be added without permission. The Boston Athletic Association, for one, holds registrations that cover posters. See `RESEARCH.md`.

## Sources

Search results only, 2026-12-24; I did not open these pages: [OSMF legal FAQ](https://osmfoundation.org/wiki/Licence_and_Legal_FAQ), [produced work guideline](https://osmfoundation.org/wiki/Community_Guidelines/Produced_Work_-_Guideline), [attribution guideline](https://osmfoundation.org/wiki/Attribution), [Overture attribution](https://docs.overturemaps.org/attribution), [terrain tile attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
