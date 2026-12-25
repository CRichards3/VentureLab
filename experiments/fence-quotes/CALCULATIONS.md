# How the quantities are worked out

These are material estimates for a normal fence on ground you can dig. They are not a design, and they do not show that a fence will stand up to wind or meet code. No fence professional has checked them. **Before a yard shows this to customers, the yard should check each fence type against its own past lists.**

Rules come from makers' guides and industry specifications, read mostly as search extracts, not whole documents. Sources, how each was read, and 22 corrections are in `../../commercial-validation/postline/INSTALL_SPECS.md`. Where a maker's guide differs from a figure here, use the maker's.

## Rules

| Part | Rule | Yard can change it |
|---|---|---|
| **Posts** | Each stretch between fixed posts (ends, corners, gates) is divided into equal bays, rounded up, none wider than the limit. Separate sections are counted on their own | Widest spacing |
| **Post depth** | Wood and aluminum: a third of the height, at least 24 in. Vinyl: 30 in, plus 5 in for each foot over 6 ft. Chain link: hole 24 in, plus 3 in for each foot over 4 ft, with 24 in of post in the ground. **Frost depth wins if deeper** | Yes |
| **Post length** | Height plus depth, rounded up to the next stock length | Stock comes from the price list |
| **Concrete** | Hole volume less the post, plus 10%, divided by bag yield (0.45 cu ft for 60 lb, 0.60 for 80 lb), rounded up. Gate and terminal holes are sized separately | Hole width, bag size |
| **Rails, wood** | Rails per bay, cut from stock with offcuts reused, plus waste | Count, waste |
| **Boards** | Each stretch covered to the outside of its posts and rounded up on its own, plus waste. Overlap is a negative gap | Width, gap, waste |
| **Panels** | One per bay. A bay narrower than a panel is a cut panel | Panel width |
| **Chain link** | Mesh in whole 50 ft rolls. Top rail in 21 ft lengths, each losing 6 in where they join. One tension bar per end of each pull. Bands: one a foot of height, less one. Ties: one a foot of height on line posts, one every 18 in on the rail | Yes |
| **Braces** | Chain link at 8 ft and over, or when the yard turns them on | Yes |
| **Gates** | Opening comes out of the fence. Each side gets a gate post, unless it shares a corner post. One set of hinges per leaf and one latch per gate, with a drop rod for doubles. Around a pool, self-closing hinges and a pool latch replace the standard ones; they are never added to them. Vinyl leaves are never stretched to fit | Hardware |
| **Fasteners** | Counted from rails and boards, in whole boxes | Box size comes from the list |
| **Slope** | Lengths are along the ground. Boards are counted on level distance. Racked panels get a warning, then a stop, at the maker's limit | Limit |

Waste is 5% unless the yard changes it. Chain link has none, because it comes in whole rolls.

## A job checked by hand

Tamsin Creek demo: treated pine, 6 ft high. Sides of 10, 45, 64, 45 and 10 ft, with a 4 ft gate in the last side leaving 3 ft and 2 ft 6 in. Frost depth 42 in. 10 in holes, 14 in at the gate, 80 lb bags. The hand figures were worked out in a separate script that shares no code with the app.

| Item | By hand | App |
|---|---|---|
| Bays at 8 ft or less | 2 + 6 + 8 + 6 + 1 + 1 = **24** | 24 |
| Posts | 2 ends, 4 corners, 18 line, 2 gate = **26** | 26 |
| Post length | 6 ft + 3 ft 6 in = 9 ft 6 in, so **10 ft** | 10 ft |
| Concrete | 24 x 1.61 + 2 x 3.01 = 44.7 cu ft. Divide by 0.6, add 10% = **82 bags** | 82 |
| Rail pieces | 24 bays x 3 = **72** | 72 |
| Boards | 23 + 99 + 141 + 99 + 8 + 7 = 377, plus 9 on the gate = 386. Add 5% = **406** | 406 |
| Nails | 386 x 3 x 2 = 2,316, so **3 boxes** of 1,000 | 3 |

## Published examples the tests repeat

`tests/yard/worked.test.ts` runs these through the app on every test run.

| Example | Published | App |
|---|---|---|
| Inch Calculator, 100 ft picket fence | 14 posts, 39 rails, 160 boards | 14, 39, **161** |
| Lowe's worksheet, 120 ft of butted boards | 15 sections, 262 boards | 15, **263** |
| Omni, one 8 ft board-on-board bay | 24 or 38 boards by width | Same |
| America's Fence Store kit, 100 ft by 4 ft chain link | 8 line posts, 4 terminals, 6 bars, 18 bands, 105 ft rail | Same |
| Hoover, 250 ft of top rail | 12 lengths | **13** |
| GreatFence aluminum, 46 and 87 ft | 8 and 15 panels | Same |
| Vinyl, 56 and 44 ft sides | 13 panels, 14 posts | Same |

The extra board covers the faces of the end posts. The extra rail allows for 6 in lost at each joint. Both differences are deliberate.

## What it does not know

- **Wind, soil and footings.** Standard depths may be too little on open, coastal, sandy or wet ground.
- **Your maker's exact posts and parts.** Post lengths vary by brand, and so do routed-post patterns, heavy gate posts and corner parts.
- **Corners that are not square** may need special brackets or fabricated posts. The app does not add them.
- **Stepped vinyl** needs posts routed on site or ordered to suit. The app tells the customer to ask.
- **Pine shrinks.** Butted boards open up as they dry. The app does not add boards for this.
- **Obstacles, rock, tree roots, old footings, curves** and removing an old fence.
- **Property lines, setbacks, permits, pool code and HOA rules.**
- The older contractor tool in this folder still orders 8 ft posts for 5 ft chain link, where 7 ft is enough. The yard planner uses 7 ft.

## When a professional must look

The planner warns the customer, or stops them, when:

- the fence is **over 6 ft**
- they tick **pool**, **open or windy ground**, or **near a retaining wall**. It relies on them ticking the box
- one side is **very steep** (25% or more), or steeper than the panel allows
- a double gate is **12 ft or wider**

It cannot detect a fence used as a guard rail, one that holds livestock, a motorized gate, or poor soil. **The yard has to ask.**
