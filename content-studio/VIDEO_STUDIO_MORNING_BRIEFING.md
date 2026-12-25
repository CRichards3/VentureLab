# Video studio: morning briefing

Six finished films, three for each channel, each waiting for your voice. Work is on the branch `claude/vigilant-dirac-4vhau9` (this session was assigned that branch, not `claude/video-studio`). Nothing was merged, published, bought or sent.

**Do these three things first**
1. Watch the coffee and trillion films on your phone, **with sound**. I cannot hear, so nobody has listened yet.
2. Record the coffee script, about 10 minutes. See part 7.
3. Open the sources for the gym film, then post it while people are joining gyms in January.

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
| Gym | 45 s | [gym.mp4](renders/gym.mp4) | 7,260 members, 400 places |
| Cinema | 46 s | [cinema.mp4](renders/cinema.mp4) | Popcorn is worth as much as the film |
| Trillion | 64 s | [trillion.mp4](renders/trillion.mp4) | A million a day for 80 years leaves 97% |
| Cloud | 48 s | [cloud.mp4](renders/cloud.mp4) | One cloud weighs as much as 250 cars |
| Voyager | 57 s | [voyager.mp4](renders/voyager.mp4) | Hello takes a day to land |

These copies are compressed to keep Git small. The chat has seven ZIPs: one with all six films plus the workbook and guides, and a full-quality kit for each film with the clean versions and other openings. Thumbnails, subtitles and scripts are also in [`publish/`](publish/). To make them again: `npm run studio -- all coffee`.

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
| **Cinema** | Best surprise: popcorn and ticket nearly equal | The ending rests on a loss that was unusual. The film says so |
| **Trillion** | Rising cash and the view from space | Longest film. People look like shop mannequins |
| **Cloud** | A question everyone has had | The droplet section is the most like a textbook |
| **Voyager** | The best-looking. Has a feeling, not only a fact | The slowest. It may lose people who want pace |

## 5. Weaknesses that remain
- **No voice.** Voice models could not be downloaded here, so these are not ready to post until you record.
- **Sound was never heard.** I measured it only. That caught a loud click the audio encoder had added to the gym film, now fixed, but it cannot tell you if the music is any good.
- **Most sources were read in search results, not opened.** Each `SOURCES.md` lists what to open before you post.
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
- [ ] Open the sources marked in each `SOURCES.md`
- [ ] Decide the channel names, check they are free, and open the accounts
- [ ] Choose where to sell the workbook and read its fee and tax terms
- [ ] Open the workbook in Excel or Numbers once. It was tested in LibreOffice only
- [ ] Post, and answer the first comments
