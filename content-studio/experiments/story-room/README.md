# Story Room

Plans, checks and exports original 20 to 30 second animated mysteries. It is a small Python command line tool. It needs Python 3.11 or newer and nothing else: no installs, accounts, model keys or network.

It does two jobs:
- **Drafts.** You give it a premise, a visual clue, a choice, a consequence and a payoff. It lays them out as a timed beat sheet with gaps marked `TO WRITE`.
- **Checks.** It counts what can be counted, finds contradictions and missing clues, and lists the questions only a person can answer.

It does not write your story, judge whether it is good, or guess how many people will watch.

## Try it
From this folder:

```bash
python3 story_room.py check examples/stories
```
```bash
python3 story_room.py draft examples/cards/batch.txt --out my-drafts.json
```
```bash
python3 story_room.py export examples/stories --out my-reports
```
```bash
python3 -m unittest discover -s tests
```

To see what failure looks like, run `python3 story_room.py check examples/broken`. Everything in that folder is broken on purpose.

## Your own batch
1. Write cards in a `.txt` file, as many as you like, with `---` between them. Indent a line to continue the one above.
   ```text
   title: The Friday Parcel
   setting: Small island post office
   emotion: boredom -> alarm
   premise: One parcel comes back every Friday with no address on it.
   clue: The string is tied in a sailor's knot.
   choice: The clerk opens it instead of sending it out again.
   consequence: The tide clock on the wall stops.
   payoff: ...
   ```
   `setting`, `emotion` and `twist` can wait.
2. `check` the cards. Near duplicates show up before you have spent time on them.
3. `draft` them. The tool suggests one of eight story shapes, says why, and spreads shapes over the batch. The suggestion is word matching, so try `--shape backwards`, or `--all-shapes` to compare every order. `python3 story_room.py shapes` describes them.
4. Replace every `TO WRITE` in the JSON. Copy the pattern of a story in `examples/stories/`.
5. `check`, then `export`. `--pace 2.3` tests a slower voice.

`check` and `export` take files, or a folder of them. One bad draft is reported and the rest carry on. The exit code is 0 when nothing needs fixing, 1 when a rule is broken and 2 when something could not be read or written. The tool never replaces a file it did not make.

## The examples
Ten episodes, all invented. Each story file is in `examples/stories/`, and its full report in [`examples/reports/`](examples/reports/batch.md).

| Story | What happens | How the truth hides |
|---|---|---|
| [The Ants Knew](examples/reports/the-ants-knew.md) | A prize cake is robbed, and ants ignore what is left | The victim is the cheat |
| [Keep It Burning](examples/reports/keep-it-burning.md) | A girl tends a lamp and is warned about the other light | The trusted voice is the villain |
| [No Fault Found](examples/reports/no-fault-found.md) | A station clock keeps running two minutes slow | Everybody did it |
| [One Boot](examples/reports/one-boot.md) | A bride arrives in one shoe and one rubber boot, told backwards | The person asking is the reason |
| [The Extra Hand](examples/reports/the-extra-hand.md) | A portrait of one man has three hands | Someone was painted out |
| [Breaking Out](examples/reports/breaking-out.md) | A glasshouse is robbed and nobody left footprints | Kindness sets it off |
| **Pair:** [Closer](examples/reports/closer.md) | Every morning the snowman is nearer | The watcher is the one moving |
| and [Runners](examples/reports/runners.md) | Two grooves in the ice, and no prints | The thing being followed is a house |
| **Pair:** [Shrinking](examples/reports/shrinking.md) | A height chart on which the child gets shorter | Half the evidence was covered |
| and [Nothing Taken](examples/reports/nothing-taken.md) | A burglar breaks into an empty house | The intruder came to leave something |

The pair reports, [Closer and Runners](examples/reports/the-snowman-is-closer.md) and [Shrinking and Nothing Taken](examples/reports/the-door-frame.md), show the shared timeline and what each episode changes in the other.

**The weakest is The Extra Hand.** The green sleeve gives the ending away one beat early, and the restorer risks nothing we can see. To improve it:
- Uncover something misleading before the woman, such as a pen that seems to be his.
- Let the owner sign the restorer's own repair card with his name in the doorway beat. That gives them a stake, and the theft in the painting happens again in the room.

## What the numbers mean
**Runtime.** A beat lasts as long as the longest of three things:
- the seconds you planned for the picture (`hold`)
- speech at 2.6 words a second, plus 0.25 seconds after each line, plus the beat's `pause`
- on-screen words at 0.35 seconds each

These rates are our assumptions. Nobody has recorded or animated these stories. In the examples pictures set most of the length, so the runtime is only as good as the planned seconds. Read it aloud with a stopwatch.

**Production effort.** Points for beats, scenes, characters, voices, props and special effects, with every point listed in the report. They compare stories with each other. They are not hours or money, and the weights in `storyroom/timing.py` are our guess.

**Opinions.** Scores from 1 to 5 live in a separate part of the story file and the report. Each needs a name and a reason, or the tool refuses the file. It never invents one, adds them up or averages them. Those on the examples were given by the AI that wrote the stories, so treat them as notes, not evidence.

**Near duplicates.** Two drafts are flagged if 35% of their meaningful words match, or if four of seven design points do: twist, shape, starting feeling, ending feeling, teller, order of beats and opening words. The report shows what matched. The limits are our guess.

## How it finds contradictions
Characters live in story order and viewers live in screen order. Each beat has `at`, in minutes on the story's own clock, so a story told backwards is not mistaken for a broken one.

| In a beat | Means |
|---|---|
| `seen`, `heard` | What the viewer is given, and how. Clues must be `seen` |
| `learns`, `uses` | What a character finds out, and what they act on |
| `props` | `is` at the start of the beat, and what it `becomes`. `offscreen` gives a reason for a change nobody sees |
| `time_cue` | How the viewer can see that the story has jumped back |
| `special` | Costly pictures: animal, breakage, cloth, crowd, fog, particles, smoke, vehicle, water |

For a pair, both episodes run on one clock. Each is also checked as if the other did not exist, in both directions, because either may be seen first.

## Every rule
`fix` breaks a stated rule. `look` needs a person.

| Group | Rule | Level | What it checks |
|---|---|---|---|
| measured | ingredient-missing | fix | A card has a premise, visual clue, choice, consequence and payoff |
| measured | runtime | fix | Estimated runtime is 20 to 30 seconds at the chosen pace |
| measured | runtime-slow-read | look | A slow reader (2.2 words a second) still finishes in 30 seconds |
| measured | talk-share | fix | Speech fills no more than 60% of the runtime |
| measured | talk-overrun | look | Speech outlasts a beat's picture by no more than 0.5 seconds |
| measured | busy-beat | look | Each sentence of action (three words or more) has at least 1 second |
| measured | line-length | look | No spoken line is longer than 12 words |
| measured | digits-in-speech | look | Speech spells numbers out. "8:10" is counted as two words but may be said as three |
| measured | unfinished | fix | No TO WRITE marks are left |
| measured | roles | fix | There is a clue, a choice, a consequence and a reveal |
| measured | first-frame | look | The first beat holds 5 seconds or less and does not open on a title, logo or fade |
| measured | unused | look | Everything declared is used by a beat |
| fair play | clue-missing | fix | Every fact the reveal needs reaches the viewer in an earlier beat |
| fair play | clue-heard-only | fix | Every fact the reveal needs is seen, so it works on mute |
| fair play | reveal-missing | fix | The reveal beat shows the revealed fact on screen |
| fair play | reveal-early | fix | No beat before the reveal gives it away |
| fair play | clue-payoff-link | look | The clue and the payoff share at least one word |
| fair play | loop-link | look | The last beat and the first share a scene or a prop |
| continuity | prop-state | fix | Each prop is in the state the last beat left it in, in story order |
| continuity | prop-offscreen | look | A prop that changes off screen has a reason written down |
| continuity | knowledge | fix | Nobody uses a fact before they learn it, in story order |
| continuity | two-places | fix | Nobody is in two scenes at one moment |
| continuity | speaker-absent | fix | A speaker is in the beat, or is marked "off" |
| continuity | cause-order | fix | The consequence happens after the choice, in story order |
| continuity | time-cue | fix | A jump back in time has something on screen to show it |
| continuity | viewer-behind | look | Nobody acts on something the viewer has not been given |
| pair | needs-recap | fix | An episode never depends on something only the other episode shows |
| pair | recap-talk | fix | Nobody says "last time", "previously", "part one" or similar |
| pair | pair-question | fix | Each episode leaves a question on screen that the other changes, whichever comes first |
| batch | near-duplicate | look | No two drafts share too many words or too much of their design |
| batch | overused | look | No setting, feeling, twist or shape carries more than a third of a batch |

## Limits
- **It trusts your labels.** If you mark a clue as `seen` but the drawing hides it, the tool cannot tell. Prop states are compared word for word.
- It matches words, not meaning. Two stories with the same idea in different words can pass.
- Recap detection looks for missing facts and a short list of phrases. A person who has not seen the other episode is the real test.
- It compares drafts only with each other, not with existing films or books.
- Speech is counted for English. Other languages need a different `--pace`.
- No audience has seen any of these stories.
