# Record and export on a Mac: one page

**Not yet done on a real Mac.** Every command was run on a Linux cloud computer. Write your own times in the table at the end.

## Once
- [ ] Install [Homebrew](https://brew.sh), then `brew install node ffmpeg`
- [ ] In `content-studio`: `npm ci`
- [ ] `npm install -g playwright@1.63.0 && playwright install chromium`
- [ ] `node --version` says 22.18 or newer

## Record
- [ ] Open `publish/coffee/coffee-script.txt`
- [ ] QuickTime Player, File, New Audio Recording. Soft room, microphone a hand's width away
- [ ] Record 5 seconds of silence, play it back, listen for hum
- [ ] Read all 20 lines. **Wait one full second after each.** Do not pause that long inside a line
- [ ] Save it as `coffee.m4a` on the Desktop, **not** inside `content-studio/out`

## Export
- [ ] Unzip the coffee kit. Copy `coffee-clean-silent.mp4` into `content-studio/out/coffee/final/` (make the folders). This saves drawing the film again
- [ ] Run:
  ```bash
  npm run studio -- voice coffee ~/Desktop/coffee.m4a
  ```
- [ ] If it stops, it names the line. Record that line again and run the same command. Your recording is never changed

| It says | Do this |
|---|---|
| Heard 19 separate lines, but the script has 20 | Two lines ran together. Leave longer gaps, or save one file a line (`01.m4a`, `02.m4a`) in a folder and give the folder |
| Line 20 would be cut off | Read that line again, a little quicker |
| Copy your recording somewhere else | It is in the export folder. Move it to the Desktop |

## Check, then post
- [ ] Watch `out/coffee/final/coffee-VOICED-captioned.mp4` on your phone, once with sound and once without
- [ ] The last words are not clipped, and captions match your voice
- [ ] On headphones: no clicks, and the music stays under your voice
- [ ] Post with the words in `episodes/coffee/PUBLISH.md`

## Time
Nobody has timed a person doing this. The estimates are guesses.

| Step | Your hands-on time, estimated | Measured on your Mac |
|---|---|---|
| Set up, once | 15 min | |
| Record and listen back | 10 min | |
| Copy the file and run `voice` | 2 min | |
| Watch twice and check | 4 min | |
| Paste the text and post | 5 min | |

Waiting time, not hands-on: the `voice` command took 2 minutes 3 seconds in one run on a 4-core Linux cloud computer. A Mac may be faster or slower.
