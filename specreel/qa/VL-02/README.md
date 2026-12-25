# VL-02-QA: one photo to one MP4

25 December 2026. **The flow works from start to finish and the film shows the same lamp. It is not a perfect copy: straight edges on the lamp's base come out slightly bowed.**

| | Result |
|---|---|
| Input | `input.jpg`, one 2560 × 2560 shop photo of a brass task lamp. Amazon Berkeley Objects, item B075X2G512, image `71d3mB4ACfL`, CC BY 4.0, credit Amazon.com |
| Output | `output.mp4`, saved with the app's own Save MP4 button. 1080 × 1920, 15.0 s, 11.7 MB |
| Decode | Every frame decoded with ffmpeg set to stop on any error: 450 of 450 frames, evenly spaced, no errors. H.264 picture, Opus sound that is not silent |
| Same product? | Yes. The input photo was found in all 29 frames sampled (every half second), by 22 to 171 matching points. A speaker, the old speaker room photo and an umbrella scored 0 to 6 |
| Hands-on time | **Not measured with a person.** Estimated at about 70 seconds for 20 actions |
| Waiting | 13 s to cut out the photo, 7 min 20 s to draw the film, on a cloud machine with no graphics card that was also running other checks |

## Fidelity
Pictures: `comparison-frames.jpg`, `base-edges.jpg`. Numbers for every sampled frame: `fidelity.json`.
- **Cutout:** 99.1% of the product kept, no background left. Colours inside it moved by 1.5 levels out of 255 on average.
- **Position of details:** half of the tracked points sit within 0.11% of the lamp's height of where the photo has them (about 1 pixel). The worst 5% are about 0.9% off (about 8 pixels), or 2.1% in the worst frame. 29 to 61% of points could not be tracked and are not counted.
- **Colour:** changes by about 4.4 (CIE76). The film relights the photo on purpose.

**Finding 1, a real defect: straight edges bow.** The two front edges of the base's top are straight in the photo (they bow 0.04 to 0.10% of their length). In four frames of the film they bow 0.9 to 2.3%, which is 2 to 5 pixels. With the engine's depth effect turned off in a scratch copy, the same test stills measured 0.02 to 0.31%, so the depth effect is the cause. Films already made with that effect may show it on other flat, boxy products. That was not checked.

**Finding 2, a look problem: the lamp stands badly.** Its base was photographed from higher up than the podium is drawn, so it looks balanced on one corner. This was there with the depth effect off too. Judged by eye.

**Finding 3: this file's sound is Opus.** This Linux browser has no AAC encoder. The app says so before and after exporting. It plays in Chrome and VLC, but not in QuickTime, and some ad platforms refuse it.

Neither the engine nor any existing film was changed. Fixing finding 1 would alter every film made with the depth effect.

## What was simulated
- A script did the clicking and typing in a real browser, on the built app. The upload went through the Add photos button, but no file window was seen. Its own actions took 1.8 s in total, which says nothing about a person.
- The 70 seconds adds up standard times for keys, clicks and thinking (keystroke-level model). It includes 19 s of allowances I chose for picking the file, looking at the cutout and reading the checks. It leaves out finding the photo, copying the listing text, and any fixes. `run.json` lists each step.
- The script ticked "I own these photos, or have permission". The basis is the CC BY 4.0 licence above, which requires credit wherever the film is shown.
- Words and measurements come from the photo's own listing, shortened. No brand, price or web address was entered. "Shop now" is the app's default and leads nowhere.
- Not tested: a Mac, Safari, a phone, a photo from a real customer.

## Mixed test replaced
The browser test used two photos of this lamp and one of a speaker. All three now show this lamp (`studio/tests/fixtures/`), and the made-up "Holds 750 ml" line is now the lamp's "9-watt LED bulb included". The website test got the same line.

Results after the change (`tests.txt`): 37 of 37 unit tests, all 20 browser steps, all 31 website checks.

## Run it again
From `studio`, after `npm ci`, `npm run setup` and `npm run build`:

    NODE_PATH=$(npm root -g) node tests/one-photo.cjs ../qa/VL-02/input.jpg <out folder>

Then, from `qa`, with ffmpeg and the Python packages numpy and opencv-python-headless:

    python3 fidelity.py VL-02/input.jpg <out>/cutout.webp <out>/output.mp4 <report folder> <photo of another product>

`VL-02/edges.py <frame.png>` measures the bowed edges. **To time a person:** start a stopwatch at Add photos, stop it at Save MP4, and take off the drawing time.
