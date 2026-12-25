# Adding a voice

Two ways. Both keep your sound file unchanged, lower the music under the speech and export the same three files.

| You have | Use |
|---|---|
| One finished voice WAV, already timed to the film (a synthetic voice) | [`narrate`](#a-finished-synthetic-voice), below |
| Your own reading, as one recording or one file a line | [`voice`](#your-own-recording), further down |

## A finished synthetic voice
**1. Export the timed script.**
```bash
npm run -s studio -- cues coffee --file ~/Desktop/coffee-cues.json
```
For another opening add `--v guess`. Without `--file` it prints the JSON. It never writes over a file it did not make.

| In the JSON | Meaning |
|---|---|
| `variant` | The opening: `main`, or a name such as `guess` |
| `revision` | A code for this exact script. It changes when any spoken word, time or the length changes. It stays the same when only captions or pictures change |
| `duration` | Length of the film, and of the WAV, in seconds |
| `cues` | `index`, `start`, `end` and `text` for each line. `text` is exactly what to say. Times are seconds from the start of the film |

**2. Make one WAV from it**, exactly as long as `duration`. Start each line at its `start` and finish it by its `end`. Leave silence everywhere else, including the start and the end. Use WAV, because MP3 and M4A can add a little silence at the front. Keep the JSON beside the WAV: it is the proof of which script the voice was made from.

**3. Add it to the film.**
```bash
npm run -s studio -- narrate coffee ~/Desktop/coffee-voice.wav --cues ~/Desktop/coffee-cues.json
```
The opening comes from the JSON. Nothing in the voice is moved, stretched or trimmed, and the captions keep the script's times. Loudness is adjusted.

It stops, exports nothing and says why if:
- the WAV is more than 0.05 seconds longer or shorter than the film
- the script has changed since the JSON was exported, the JSON was edited, or it belongs to another film or opening
- the file is not a WAV, is silent, or has no speech at one of the lines
- the whole file is clearly early or late. In tests on all six films it caught every slip of one second, but it can miss half a second or less
- the WAV is kept inside that film's `out/` folder, where exports are written

It warns you, but carries on, if a line runs well past its end.

**It does not listen to the words.** A WAV with the wrong words at the right times would pass. Watch the film once with sound.

**Label it.** Use a voice licensed for commercial work, never one that imitates a real person, and turn on the platform's AI label when it asks.

## Your own recording
In a hurry? Use the one-page [`MAC_CHECKLIST.md`](MAC_CHECKLIST.md).

We expect about 10 minutes a film; nobody has timed it. The exports already have music and effects; they have no voice.

### 1. Print the script
```bash
npm run studio -- script coffee
```
It is also in each publishing pack as `coffee-script.txt`, with the time each line should start.

### 2. Record it
Use your phone's voice memo app or QuickTime.

- Small room, soft furniture, phone a hand's width from your mouth, a little to one side.
- Record 5 seconds of silence first, then listen back for hum.
- Read one line, **wait one full second**, read the next. The gap is how the tool finds each line.
- Talk to one person across a table. Slow down on numbers. Let the last word of a line drop.
- If you stumble, start the recording again, or record each line as its own file.

Read what is written. "Three seventy-nine" fits its slot; "three dollars and seventy-nine cents" does not.

### 3. Fit it to the picture
One recording of the whole script:
```bash
npm run studio -- voice coffee ~/Desktop/coffee.m4a
```
Or a folder with one file a line, named `01.m4a`, `02.m4a` and so on:
```bash
npm run studio -- voice coffee ~/Desktop/coffee-lines
```
The tool cleans the sound, moves each line to its place, tightens lines that run a little long, lowers the music under your voice, sets the loudness and times the captions to your reading. For another opening add `--v guess`.

It never changes your recording. It works in a new temporary folder, and it refuses a recording kept inside that film's own `out/` folder, because exports write there.

It stops, exports nothing and names the line if it finds the wrong number of lines, or if your voice would run past the end of the picture. A line that is only a little long moves the next one later, and it tells you which.

## Check and publish
The finished files are in `out/coffee/final/`: `coffee-VOICED-captioned.mp4`, `coffee-VOICED-clean.mp4` and `coffee-VOICED.srt`. Watch once on your phone with sound and once without.

## Notes
- Keep recordings on your own computer. Git ignores sound files in this folder.
- No voice has been added here. Films with a voice are made on your computer.
