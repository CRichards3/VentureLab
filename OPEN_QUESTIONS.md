# Open questions: Postline and Hachure

Everything still undecided or unknown on 24 December 2026. The full picture is in `STARTUP_VALIDATION_MORNING_BRIEFING.md`.

**Where things stand:** both products are built and pass their tests. Nobody outside this project has seen either. Nothing was bought, sent, listed or put online. My advice is to pursue Postline as far as ten conversations with fence yards, and run Hachure beside it as a test capped at $75.

## Only you can decide

| # | Question | My advice | Until you answer |
|---|---|---|---|
| 1 | Will you make cold calls for two weeks, about forty hours in all? | If not, skip Postline and run only the Hachure test | Postline waits |
| 2 | Does EPA's free tool cover the 2027 water-report rule? Look at https://sdwis.epa.gov/ccriwriter | Check this first. If it does not, Plainwater goes ahead of both | The order of all three is unsettled |
| 3 | Which lake do you know, where ten people would look at a print? | Make that map first | The Hachure test cannot start |
| 4 | Will you spend up to $75 on the Hachure test? | Yes: shop fee, listings, one print | No Etsy shop |
| 5 | What name and postal address go on the emails? | US rules ask for real ones. A PO box counts | No email can be sent |
| 6 | Will you pay for an hour with a lawyer? | Yes, once a yard says yes. Take the list below | Do not charge a yard |
| 7 | Should this branch be merged? | Read it first. No pull request has been opened | It stays on its branch |

## Only a real fence yard can answer

1. How many fence requests came in last week, and how? **This is the most important missing number.**
2. Who worked out the last one, how long did it take, and did it become an order?
3. How many come from homeowners and how many from contractors?
4. How often is a parts list wrong, and who pays?
5. Has Simpson, Fence Cloud or a fence maker offered you a planner? What did it cost?
6. Would you show prices online? To whom?
7. How often do prices change, and can you export them?
8. Who approves buying software, and what do you pay now?
9. Would you pay $500 to start? If not, what would have to be true?

**Stop Postline if**, after ten yards, fewer than three get five requests a week, none will pay a set-up fee, or most can have a rival's planner free and like it.

## Only real buyers can answer

1. Will five strangers pay $24 or more for one of these?
2. Do they pay more for this drawing style, or would a plain lake outline sell as well?
3. How many minutes does an order really take? The plan assumes 25.
4. How many visits does one sale need?
5. Does anyone buy a second one: agents, cabin rental owners, camps?

**Stop Hachure if** there are two sales or fewer after eight weeks and 300 visits.

## For a lawyer

1. Is US patent application 20150363950, on fence estimating, still alive, and who owns it?
2. What should the yard agreement say about wrong counts and refunds?
3. May SVG files, or PDFs with live street lines, be sold as decor under the map data licence?
4. Are the names Postline and Hachure free to use? Only quick searches were done.
5. May a buyer's own race name be printed on a one-off order?

## To check before relying on it

| What | Why |
|---|---|
| Any source marked `[search]` | It was read as a search result, not on the page |
| Fence quantities | No fence professional has checked them. Run five of a yard's old quotes |
| Mac, Safari, Firefox and a real phone | Tested only in Chromium on Linux |
| How the prints look on paper | None has been printed. Files are RGB, so ask the print shop |
| Printing and shipping costs | They come from third-party price checks. Get a real quote before selling paper prints |
| Etsy's rules on art drawn by code that AI helped write | We found no clear position. Disclose it, and read their AI page first |
| Etsy's set-up fee, photo limit and EU rules for files | Sources disagree. Read Etsy's own pages when you open the shop |
| The map source | A public preview service, not meant for production. Its files are removed after about 60 days |

## Left to build, only if someone pays

**Postline:** sending email, a separate login for each yard, hosting and backups, a privacy notice.
**Hachure:** payments, address search, our own copy of the map data.

## After merging

The shared `preview/` homepage and web documents were not rebuilt, because other sessions use them. Run `python3 shared/build_home.py && python3 shared/build_docs.py`.
