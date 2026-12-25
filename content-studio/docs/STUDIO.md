# The studio: how to make a film

Everything runs on your own computer and costs nothing to use.

## Set up a MacBook Air, once
1. Install [Homebrew](https://brew.sh), then:
   ```bash
   brew install node ffmpeg
   ```
2. In this folder:
   ```bash
   npm ci
   ```
3. The studio draws in a hidden browser:
   ```bash
   npm install -g playwright@1.63.0 && playwright install chromium
   ```

Node must be 22.18 or newer (`node --version`).

## The commands
| Command | What you get |
|---|---|
| `npm run studio -- list` | Every episode and what is finished |
| `npm run studio -- new laundromat` | A new episode from the template. Add `--channel thousandfold` for the other channel |
| `npm run studio -- preview` | The film in your browser, with a time slider |
| `npm run studio -- storyboard coffee` | One picture for each beat |
| `npm run studio -- render coffee --draft` | A quick rough version |
| `npm run studio -- all coffee` | Final picture, sound, captions, thumbnails, checks and a ZIP |
| `node tools/verify.mjs coffee` | Reads the finished files back: decodes everything and compares the captions in the picture with the subtitle file |
| `npm run -s studio -- cues coffee --file cues.json` | The timed script as JSON, for a voice tool |
| `npm run studio -- narrate coffee voice.wav --cues cues.json` | The final film with one finished, pre-timed voice WAV. See `NARRATION.md` |
| `npm run studio -- voice coffee my.m4a` | The final film with your voice. See `NARRATION.md` |

A render can be stopped and started again. It keeps every finished 5-second section. Exports land in `out/<episode>/final/`. That folder is not in Git.

**How long a render takes.** Here, on four processor cores and no graphics chip, about 2 to 2.5 seconds a frame, so 1 to 1.5 hours a film with its openings. Add `--scale 0.7` to draw a third quicker; side by side we could not see a difference. A MacBook Air has a graphics chip and should be faster, but **that has not been measured**.

## Your 30 minutes an episode
| Minutes | You do |
|---|---|
| 5 | Pick an idea from `BACKLOG.md` and ask Claude Code to build it from the template |
| 5 | Open the source pages listed in its `SOURCES.md` |
| 5 | Watch the storyboard and draft, and ask for changes |
| 10 | Record the lines |
| 5 | Run `voice`, watch once on your phone, post with the text in `PUBLISH.md` |

Building a scene is the slow part and it is Claude's work, not yours. A film that reuses a set takes far less of it than one that needs a new world.

## What is in an episode
```
episodes/coffee/
  facts.ts     every number, with its source or the word ASSUMPTION
  episode.ts   script, timings, beats, openings, sound cues, thumbnails
  scene.ts     what the camera sees at time t
  PUBLISH.md   titles, descriptions, pinned comment, checklist
  SOURCES.md   where each number came from, and what to open before posting
```
Shared parts:

| Need | Where |
|---|---|
| Camera moves, easing, zooms across scales | `src/studio/motion.ts` |
| Lens blur, motion blur, soft shadows, film look | `src/studio/stage.ts` |
| Materials, people, cars, trees, buildings | `src/studio/kit.ts` |
| Colours, fonts and caption style for each channel | `src/studio/brand.ts` |
| Numbers and labels on screen | `src/studio/hud.ts` |
| Cups, shopfronts, till display, cash, clouds | `episodes/_kit/` |
| Music and effects, made from cues | `tools/sound.mjs` |

Rules that keep films repeatable: a scene depends only on the time it is given, never on the clock or `Math.random()`. Numbers on screen come from `facts.ts`, never typed twice.

## Checks
`npm test` checks every script fits its slot at a natural pace, captions do not overlap, cues and thumbnails fall inside the film, and the sums in `facts.ts` agree with the words. `qa` then checks the finished files: size, frame rate, length, loudness, black or frozen stretches, text inside the safe area, captions covering labels. It cannot see signs drawn in the scene, so look at those yourself.

Neither can tell you if a film is boring. Watch it.

**The opening test.** Print pictures at 0.05, 0.6, 1.2 and 2.2 seconds, side by side. If two neighbours look the same, the opening is a still picture and needs rebuilding. Six of our own openings failed this and were redone.
```bash
node tools/stills.mjs coffee --v nothing --t 0.05,0.6,1.2,2.2 --sheet check.jpg --cols 4 --w 300
```
**Too slow?** `node tools/weigh.mjs coffee` counts the triangles at each moment. Above about two million, simplify what is far away.

## Tools we compared
| Tool | Verdict | Why |
|---|---|---|
| **Our renderer on three.js** | **Used** | About 2 seconds a frame here with blur and soft shadows. Same picture in preview and export |
| Blender 5.3.1 with Cycles | Not used | Measured here: 33 s a frame at low quality, 84 to 100 s at good quality. One film would take 15 hours or more. Better light, and worth another look on a computer with a strong graphics card |
| The older 2D renderer in `src/engine` | Kept, not extended | It still builds the first five films. Its flat look was the main weakness |
| Remotion | Not used | Its licence has company-size conditions that we could not open and confirm |
| Stock clips, AI video, paid voices | Not used | Cost, rights, sameness, and accuracy we could not check |

## Licences
| Part | Licence | Commercial films |
|---|---|---|
| three.js | MIT | Yes |
| Archivo, Bricolage Grotesque, Martian Mono, Courier Prime | SIL Open Font Licence | Yes, inside a video |
| world-atlas, topojson-client | ISC | Yes |
| Natural Earth map shapes | Public domain | Yes |
| ffmpeg | LGPL or GPL, depending on the build | Yes for the films it makes. We do not ship ffmpeg |
| Playwright, Vite, Vitest | Apache 2.0, MIT, MIT | Tools only |
| Music and effects | Made by our own code | Yes, no samples |

No real banknote art, logo, voice or stock footage appears in the films.
