# Data licences

Not legal advice. This is a developer's reading of the licences, and the points marked **open** need a lawyer before anything is sold.

| Data | Where it is used | Source | Licence | Credit printed |
|---|---|---|---|---|
| Streets, water, parks, city blocks for six cities | `src/data/places/*.bin` | Overture Maps release 2026-12-16.0, read from its public S3 bucket | ODbL 1.0. Overture's own `sources` column named OpenStreetMap for water and land use in all six cities. In the Paris street extract I counted 410,981 OpenStreetMap and 4,916 TomTom entries, all marked ODbL 1.0. The street mix in the other five was not counted. | "© OpenStreetMap contributors, Overture Maps Foundation. Data: ODbL, openstreetmap.org/copyright" |
| Lakes and streams in three US parks | `src/data/terrain/*.bin` | Same Overture release | ODbL 1.0 | same line |
| Elevation in three US parks | `src/data/terrain/*.bin` | AWS Terrain Tiles, zoom 13. The headers of the tiles used list only `ned` and `ned13`, which are USGS 3DEP | US public domain; USGS asks for credit | "Terrain: USGS 3DEP via AWS Terrain Tiles" |
| Country outlines | `src/data/world.bin` | `world-atlas` 2.0.2, from Natural Earth | Data public domain, package ISC | "Outlines: Natural Earth" |
| 5,721 city positions | `src/data/cities.bin` | Natural Earth populated places | Public domain | same line |
| Three sample routes | `samples/`, `src/data/samples/` | Invented here. The marathon follows San Francisco streets from the data above, so treat it as ODbL too | ODbL 1.0 for the marathon | "Sample route: invented, not a real recording or course" |
| A person's own GPX | Read in the browser only | Theirs | Theirs | "Route from your own GPX recording" |

## Is a print a "produced work" or a "derivative database"?

ODbL treats these differently. A **produced work** (a picture made from the data) needs a notice but can be sold under any terms. A **derivative database** must itself be offered under ODbL.

1. **The baked place files are a derivative database.** I simplified streets, dropped fields, and cut the ground between streets into blocks. That is a changed database, not a picture. The files in `src/data/places/` and the water in `src/data/terrain/` are therefore offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), and the scripts that make them are in `data-pipeline/`.
2. **The HTML file distributes that database**, because the files are embedded in it. Anyone who publishes it must keep the notice and offer the data. The page footer names the licence, but it does not yet link to a download of the data. **Fix this before publishing.**
3. **An exported print is treated as a produced work.** The OSM Foundation guideline says PNG, JPG, PDF, SVG and printed maps usually are, unless they are made so the data can be extracted.
4. **Vector files are the weak spot (open).** A PDF or SVG contains real street geometry. In favour of "produced work": coordinates are in paper millimetres, there are no street names, tags or IDs, and the purpose is decoration. Against: someone could trace the geometry back out, and the guideline itself says vector maps are not a bright line. Selling only PNG or paper would lower the risk.
5. **Even for a produced work, a buyer may ask for the database behind it.** Offering the baked files and scripts answers that.

## Attribution

- The OSM Foundation FAQ says printed works should carry "© OpenStreetMap" and the full address openstreetmap.org/copyright. Every street print carries both, and there is no switch to remove them.
- Unit tests check the credit on all nine drawings at all six sizes, at 5 pt or larger, inside the trim, and in the SVG output.
- Overture has been quoted as not requiring text credit on maps. That conflicts with the OSM position, so the stricter one is followed.
- A shop listing should show the credit too. A 2021 draft guideline asks for it at the point of sale.

## Names

Race names, race logos and course marks are not included and must not be added without permission. The Boston Athletic Association, for one, holds registrations that cover posters. See `RESEARCH.md`.

## Sources

Search results only, 2026-12-24; I did not open these pages: [OSMF legal FAQ](https://osmfoundation.org/wiki/Licence_and_Legal_FAQ), [produced work guideline](https://osmfoundation.org/wiki/Community_Guidelines/Produced_Work_-_Guideline), [attribution guideline](https://osmfoundation.org/wiki/Attribution), [Overture attribution](https://docs.overturemaps.org/attribution), [terrain tile attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
