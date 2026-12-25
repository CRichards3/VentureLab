# Video studio: morning briefing

Six films, three for each channel, each waiting for your voice. **Updated 25 December 2026 after the VL-01-QA review.** Work is on the branch `claude/vigilant-dirac-4vhau9`. Nothing was merged, published, bought or sent.

| | |
|---|---|
| Coffee pilot, voice command and workbook | commit `dea3f59` |
| Other five films, sources and test results | commit `b6f2d31` |
| Review copies | [`renders/`](renders/) |
| Scripts, subtitles, thumbnails and test results | [`publish/`](publish/), one folder a film |
| Sources, rights and open questions | `episodes/<film>/SOURCES.md` |
| Record and export on a Mac, one page | [`docs/MAC_CHECKLIST.md`](docs/MAC_CHECKLIST.md) |

**Do these three things first**
1. Watch the coffee and trillion films on your phone, **with sound**. I cannot hear, so nobody has listened yet.
2. Record the coffee script, about 10 minutes. See part 7.
3. Open the sources for the gym film, then post it while people are joining gyms in January.

## What the review changed
| Film | Before | Now |
|---|---|---|
| Coffee | "take home five thousand" | $5,000 a month **before tax** needs 323 a day. Price and card terms opened at Toast and Square. The other costs are marked as assumed |
| Gym | "you'd need eighteen gyms" | 18 full gyms still leave 60 people waiting, and you see them. The 400 is marked as illustrative. The average day now shows 22%, not 21%. Nothing says the same people never go |
| Cinema | Snacks, and a $2.89 loss | Food and drink throughout. The loss is **$2.88**: the old figure divided by a rounded number of visitors. $6.28 stays; $6.27 comes from multiplying rounded figures |
| Trillion | Interest "Source: CBO" | US Treasury, net interest $1.05 trillion, fiscal 2026. The 97% is unchanged |
| Cloud | "a cloud weighs" | The water droplets in a cloud one kilometre each way. The air *can* rise 7 to 16 feet a second |
| Voyager | "the nearest star" | The nearest star beyond the Sun. The signal is dated November 18, 2026, from NASA |

**The voice command now protects your recording.** It works in a new folder each time, refuses a recording kept inside its own export folder, and stops with the line number if your words would be cut off. It never changes the file you give it.

## 1. What was completed
| | |
|---|---|
| **Films** | Coffee and trillion rebuilt from nothing. Four new: gym, cinema, cloud, Voyager |
| **For each film** | Clean and captioned video, two or three openings, soundtrack, timed script, subtitles, three thumbnails, three titles, text for each platform, pinned comments, sources |
| **Workbook** | The $9 break-even workbook: 573 formulas, 498 checks against separate sums, no differences |
| **Studio** | New 3D film engine, sound maker, voice fitter, automatic checks and an episode template |
| **Plans** | 30 more ideas for each channel, a publishing strategy and research notes |

**The 247 or 248 question.** Neither was right. The old film charged too little for card payments. The answer is now one number a shop can use: **260 coffees a day to break even**, 247 of them before the loan, and 323 if the owner is to be paid $5,000 a month before tax. The month needs 7,788 coffees; hitting 260 every day for 30 days sells 7,800.

## 2. The films
Watch these now, with captions and sound: `content-studio/renders/`

| Film | Length | File | Ideas it uses |
|---|---|---|---|
| Coffee | 55 s | [coffee.mp4](renders/coffee.mp4) | A shop starts each day in a $685 hole |
| Gym | 45 s | [gym.mp4](renders/gym.mp4) | 7,260 members, room for about 400 |
| Cinema | 46 s | [cinema.mp4](renders/cinema.mp4) | Food and drink is worth as much as the ticket |
| Trillion | 64 s | [trillion.mp4](renders/trillion.mp4) | A million a day for 80 years leaves 97% |
| Cloud | 48 s | [cloud.mp4](renders/cloud.mp4) | One cloud's droplets can outweigh 250 cars |
| Voyager | 57 s | [voyager.mp4](renders/voyager.mp4) | Hello takes a day to land |

These copies are compressed to keep Git small. The full-quality files are in seven archives, sent in the chat and not kept in Git. To make them again: `npm run studio -- all coffee`.

### The seven archives
| Archive | Size | What is inside |
|---|---|---|
| `Video-Studio-Essentials.zip` | 115 MB | All six review films, the workbook, this briefing, the guides, and every film's script, subtitles, thumbnails, sources and test results |
| `coffee-publish-pack.zip` | 370 MB | Clean and captioned films, and two other openings. Also the workbook and the Mac checklist |
| `gym-publish-pack.zip` | 294 MB | Clean and captioned films, and one other opening |
| `cinema-publish-pack.zip` | 155 MB | The same, with one other opening |
| `trillion-publish-pack.zip` | 324 MB | The same, with two other openings |
| `cloud-publish-pack.zip` | 116 MB | The same, with one other opening |
| `voyager-publish-pack.zip` | 168 MB | The same, with one other opening |

Each film's archive also holds its soundtracks, subtitles, scripts, thumbnails, `PUBLISH.md`, `SOURCES.md` and `QA.md`. These replace the seven sent on 25 December before the review. Delete the old ones: their numbers are out of date. Checksums are in the chat.

## 3. Before and after
![Coffee, before and now](docs/compare/coffee.jpg)
![Trillion, before and now](docs/compare/trillion.jpg)

What was wrong and what changed: [`docs/CREATIVE_AUDIT.md`](docs/CREATIVE_AUDIT.md).

## 4. Honest view of each film
These are opinions from looking at the pictures. No viewer has seen any of them.

| Film | Works | Does not |
|---|---|---|
| **Coffee** | The clearest idea. You wait for one last cup | A lot of numbers in 55 seconds |
| **Gym** | Strong picture, real company figures | Its "should cost $272" is a thought experiment and someone will argue |
| **Cinema** | Best surprise: ticket and food and drink nearly equal | The ending rests on a loss that was unusual. The film says so |
| **Trillion** | Rising cash and the view from space | Longest film. People look like shop mannequins |
| **Cloud** | A question everyone has had | The droplet section is the most like a textbook |
| **Voyager** | The best-looking. Has a feeling, not only a fact | The slowest. It may lose people who want pace |

## 5. Weaknesses that remain
- **No voice.** Voice models could not be downloaded here, so these are not ready to post until you record.
- **Sound was never heard.** I measured it only. That caught a loud click the audio encoder had added to the gym film, now fixed, but it cannot tell you if the music is any good.
- **Some sources would not open.** Every number in the gym film was read in search results only: Planet Fitness and the SEC refuse automated visits. So do the US Geological Survey (the half gram of water in the cloud film) and the Congressional Budget Office. A person can open them in a minute. Each `SOURCES.md` says which lines were opened.
- **Checked at the source on 25 December 2026:** Toast's coffee price, Square's fees, AMC's results, the Treasury's interest figure, NASA on Voyager, and the droplet size, fall speed and rising air in the cloud film.
- **Voyager's film is a thought experiment.** On its date the real probe was sending no usable data. NASA says data came back in December. The description says nobody sent the hello.
- Cloud and coffee each have a calm second or two. If viewers leave there, the platform's retention graph will show it.
- Human figures are simple. Clouds and water look stylised beside the cups and cash.
- No creator videos were watched during research, only written reports about them.
- Drawing speed on a MacBook Air has not been measured.
- A 60-second film can still fail for reasons no check can find.

## 6. First five uploads
1. **Gym.** January timing, and everybody has an opinion about it.
2. **Cloud.** The easiest question to stop for.
3. **Coffee.** Leads to the workbook.
4. **Trillion.** Your most shareable picture, once each channel has something to compare it with.
5. **Cinema.** Post it on a Friday.

Voyager sixth. Check NASA's distance page that morning. Full plan: [`docs/PUBLISHING_STRATEGY.md`](docs/PUBLISHING_STRATEGY.md).

## 7. Adding your voice
**With a synthetic voice** (the plan since 25 December 2026): export the timed script, make one WAV exactly that long, then add it. Nothing in the voice is moved, and it stops if the length or the script is wrong. Guide: [`docs/NARRATION.md`](docs/NARRATION.md).
```bash
npm run -s studio -- cues coffee --file ~/Desktop/coffee-cues.json
npm run -s studio -- narrate coffee ~/Desktop/coffee-voice.wav --cues ~/Desktop/coffee-cues.json
```
**With your own recording:**
```bash
cd content-studio && npm ci
npm run studio -- script coffee              # read this aloud, one second between lines
npm run studio -- voice coffee ~/Desktop/coffee.m4a
```
It finds each line, fits it to the picture, lowers the music under you and times the captions to your voice. I tested it both ways, with one recording and with one file a line, using a robot voice that is not in the files. If the film has not been drawn on your Mac, first copy `coffee-clean-silent.mp4` from the ZIP into `content-studio/out/coffee/final/`. Guide: [`docs/NARRATION.md`](docs/NARRATION.md).

## 8. Making the next film
```bash
npm run studio -- new laundromat --channel shop-math
npm run studio -- storyboard laundromat
npm run studio -- all laundromat
```
Ask Claude Code to build the scene from an idea in [`docs/BACKLOG.md`](docs/BACKLOG.md). Your part is choosing, checking sources, watching and reading: about 30 minutes by our plan, which has not been timed. Setup and guide: [`docs/STUDIO.md`](docs/STUDIO.md).

## 9. Running costs
| | |
|---|---|
| Software, fonts, music, voice | $0. The music and effects are made by the studio |
| Claude | What you already pay |
| Selling the workbook | A cut for each sale, set by the shop you choose. Not checked |
| Optional microphone | Only if your phone sounds poor |

## 10. Making money, in order
1. **Workbook at $9**, linked from the profile. A test: there is no sales evidence.
2. **Longer films** made from the same scenes, with new narration. They pay far more for each view than Shorts.
3. **Sponsors**, once about ten films have a steady audience.
4. **Shorts ad share.** From 1 February 2027 this needs 10 million qualified views every 90 days. Do not plan on it.

## 11. What only you can do
- [ ] Listen to the sound on all six films
- [ ] Record the voices
- [ ] Open the sources marked "Search" in each `SOURCES.md`, gym first
- [ ] Time yourself with [`docs/MAC_CHECKLIST.md`](docs/MAC_CHECKLIST.md). Every hands-on time so far is an estimate
- [ ] Decide the channel names, check they are free, and open the accounts
- [ ] Choose where to sell the workbook and read its fee and tax terms
- [ ] Open the workbook in Excel or Numbers once. It was tested in LibreOffice only
- [ ] Post, and answer the first comments
