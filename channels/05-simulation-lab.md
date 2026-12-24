# 5. Simulation Lab

*Can 10,000 marbles escape a maze?* Real physics, real randomness, an honest result. **Rank: 4th (68.0).** Labels are explained in `README.md`.

## Audience
Very broad and young; no language barrier, so global reach. Also programmers and maths fans who want to know how it was built. Global reach also means lower ad value per view.

## Differentiation
**A prediction and a verdict.** Most simulation clips are pure satisfaction loops. Each video here states a question, asks for a guess, runs a seeded simulation, and reports the result with the number of trials. The seed and rules are published, so anyone can repeat it. That is also the best defence against looking mass-produced.

## Competing channels
Seen in search:
- **Satisfying Physics Simulation**: about 10K subscribers; 12–15 second balls and pendulums; one clip passed 1.55M views (https://vidiq.com/youtube-stats/channel/@satisfyingphysicssimulation/videos/)
- **Marble+**: about 101K subscribers, Blender physics
- **Sim Lab**: original physics simulations and visual puzzles
- **Tiny Worlds Lab**: questions answered with simulations written in code, which is very close to our idea

Primer and Jelle's Marble Runs are well-known neighbours. General knowledge.

## Name
**Near conflict.** "Sim Lab" and "Tiny Worlds Lab" already do this on YouTube, and Utrecht University has an "Earth Simulation Lab" playlist.
**Alternative: Let It Run.** No exact match surfaced in one search. The phrase is common, so check handles.

## 30 topics
The primary source is **our own simulation** with its seed, rules and trial count. The table lists the reference used to check that it behaves correctly.

| # | Question | Angle | Check against |
|---|---|---|---|
| 1 | Can 10,000 marbles escape a maze? | Most jam; the exit width decides | Granular-flow jamming papers |
| 2 | Why does the bell curve appear by itself? | Ten rows of pegs draw it | Binomial distribution |
| 3 | How many people until two share a birthday? | Fill rooms until they collide; 23 gives 50.7% | Exact formula (computed) |
| 4 | Which boarding method fills a plane fastest? | Run back-to-front against random | Steffen's boarding paper |
| 5 | Why do traffic jams appear from nothing? | One driver taps the brake | Nagel–Schreckenberg model; Sugiyama ring experiment |
| 6 | Does an obstacle help a crowd get out? | A pillar in front of the door | Helbing evacuation papers |
| 7 | Which queue is fairer: one line or five? | Same shoppers, two shops | Queueing theory (M/M/c) |
| 8 | How often does switching win Monty Hall? | Play 100,000 doors | Exact answer 2/3 |
| 9 | What happens if everyone trades a dollar at random? | Equality does not last | Drăgulescu–Yakovenko model |
| 10 | How does a flock turn without a leader? | Three rules, one at a time | Reynolds' boids paper |
| 11 | How long until a random walker gets home? | In 2D it returns; in 3D it may not | Pólya's theorem |
| 12 | How fast does a rumour cross a town? | Change who knows whom | SIR model; small-world paper |
| 13 | Can dominoes knock down bigger dominoes? | Grow each by 1.5× | Whitehead 1983 paper |
| 14 | Which shape packs best in a jar? | Balls, sweets, dice | Donev et al. ellipsoid packing |
| 15 | How do ants find the short way? | Smell fades, so bad paths die | Deneubourg experiments |
| 16 | How many shuffles mix a deck? | Colour one card and follow it | Bayer–Diaconis |
| 17 | What does a forest fire need to spread? | One percent more trees changes everything | Percolation threshold |
| 18 | Do two pendulums ever agree again? | Start them a hair apart | Double-pendulum equations |
| 19 | How do fireflies end up in time? | Local nudges, global rhythm | Kuramoto and Mirollo–Strogatz |
| 20 | Can a neighbourhood split without anyone wanting it? | Mild preferences, sharp lines | Schelling's model |
| 21 | How does sand decide when to slide? | One grain at a time | Bak–Tang–Wiesenfeld sandpile |
| 22 | Which elevator rule keeps people waiting least? | Two rules, same Monday morning | Elevator scheduling literature |
| 23 | How good is throwing darts at finding pi? | A very slow way to get two digits | Monte Carlo error formula |
| 24 | How many stickers to finish the album? | The last one costs the most | Coupon-collector formula |
| 25 | Does a longer marble track always lose? | The dip can win | Brachistochrone solution |
| 26 | How does a leaf decide where to put veins? | Grow it from chemistry rules | Runions venation paper |
| 27 | Who wins rock-paper-scissors on a map? | Spirals, then extinction | Reichenbach et al., *Nature* 2007 |
| 28 | How much does one slow checkout cost everyone? | Add one bad till | Queueing theory |
| 29 | Can water find the shortest way out? | Flood the maze instead | Breadth-first search |
| 30 | How few rules make something alive-looking? | Conway's four rules, one gun | Game of Life references |

## Ten hooks
1. "Ten thousand marbles. One exit. How many get out?"
2. "I haven't chosen the winner. The seed is on screen; you can run it yourself."
3. "Nobody crashed. So why is this road stopped?"
4. "Twenty-three people in a room. I'd bet on two sharing a birthday." ✓ (50.7%)
5. "Everyone here starts with a hundred dollars. Every trade is a fair coin flip. Watch."
6. "These two pendulums start a hair's width apart. Count to ten."
7. "One line or five lines? Same shoppers, same tills."
8. "I'm adding one tree at a time. Watch for the moment it changes."
9. "No bird here knows where the flock is going."
10. "Pick a door. I'll play it a hundred thousand times."

## Visual direction
**A black test chamber with instruments.** Pure black stage, one saturated glossy object type per video, and hard rim light. A thin instrument strip along the bottom always shows seed, count, time and trial number in a small sans with tabular figures. Trails glow faintly, then fade. Sound is generated from the collisions themselves, so every video has its own score. Before the run, the viewer sees a three-second "make your guess" pause.

## Production
- **Complexity: low for 2D, medium for 3D rigid bodies.** Collision audio takes care.
- **4–8 hours** of work per video, plus unattended render time.
- **Cash $0.** Check physics-engine licences.

## Revenue beyond ads
The weakest of the eight: a paid interactive sandbox, code walk-throughs, wallpapers and commissioned loops.

## Risks
- **Loop channels are the pattern the inauthentic-content policy describes.** Videos with no narration are most exposed.
- TikTok does not count looping videos as original for rewards.
- "Fake simulation" accusations. Publish the code and seed.
- Biased selection: never rerun until the result looks good. Report how many runs were made.

## Test plan
Topics 1, 5 and 9. One is spectacle, one is explanation, one is social. If only the spectacle performs, treat this as a source of clips for the other channels.
