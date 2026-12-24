# Adding your voice

About 10 minutes a film. The exports already have music and effects; they have no voice.

## 1. Print the script
```bash
npm run studio -- script coffee
```
It is also in each publishing pack as `coffee-script.txt`, with the time each line should start.

## 2. Record it
Use your phone's voice memo app or QuickTime.

- Small room, soft furniture, phone a hand's width from your mouth, a little to one side.
- Record 5 seconds of silence first, then listen back for hum.
- Read one line, **wait one full second**, read the next. The gap is how the tool finds each line.
- Talk to one person across a table. Slow down on numbers. Let the last word of a line drop.
- If you stumble, start the recording again, or record each line as its own file.

Read what is written. "Three seventy-nine" fits its slot; "three dollars and seventy-nine cents" does not.

## 3. Fit it to the picture
One recording of the whole script:
```bash
npm run studio -- voice coffee ~/Desktop/coffee.m4a
```
Or a folder with one file a line, named `01.m4a`, `02.m4a` and so on:
```bash
npm run studio -- voice coffee ~/Desktop/coffee-lines
```
The tool cleans the sound, moves each line to its place, tightens lines that run a little long, lowers the music under your voice, sets the loudness and times the captions to your reading. For another opening add `--v guess`.

It tells you if it found the wrong number of lines, or if one is too long to fit.

## 4. Check and publish
The finished files are in `out/coffee/final/`: `coffee-VOICED-captioned.mp4`, `coffee-VOICED-clean.mp4` and `coffee-VOICED.srt`. Watch once on your phone with sound and once without.

## Notes
- **Your own voice is the best choice**, and it is free. It also avoids having to label synthetic speech.
- If you use an AI voice, use one licensed for commercial work, never one that imitates a real person, and turn on the platform's AI label when it asks.
- No voice has been added here. The free voice models could not be downloaded in the place these films were made.
