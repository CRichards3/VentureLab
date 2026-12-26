# Short QA

An offline check for a finished vertical short. It reads an MP4, and captions if you have them, and tells you what failed, what passed, what it could not check and what a person must look at.

```bash
python3 short_qa.py film.mp4 --srt film.srt --out out/film
```

Needs Python 3.9 or later, `ffmpeg` and `ffprobe`. There is nothing to install and it makes no network calls. Your files are only read.

It writes three files to the `--out` folder: `report.json`, `report.txt` and `contact-sheet.jpg`. **The contact sheet holds frames of your film.** It and the reports are readable only by you, and this folder's `.gitignore` keeps them out of Git. If you choose a folder elsewhere, keep them out of Git yourself.

## Options

| Option | What it does |
|---|---|
| `--srt FILE` | Caption words and times |
| `--ass FILE` | Styled captions. Only words, times and layers are read, not positions |
| `--boxes FILE` | Caption rectangles as JSON, [described below](#caption-rectangles) |
| `--config FILE` | JSON settings laid over the defaults |
| `--expect-duration S` | The length the picture should have, in seconds |
| `--out FOLDER` | Where to write. Default: `out/<film name>` in this folder |
| `--format json` | Print the JSON report instead of the text one |
| `--no-sheet` | Skip the contact sheet |
| `--force` | Replace an earlier report. It never replaces an input |
| `--strict` | Exit 3 when a person must still look |
| `--print-config` | Print every default setting |

| Exit code | Meaning |
|---|---|
| 0 | No hard failure. **A person may still need to look**, so read the verdict |
| 1 | At least one hard failure |
| 2 | The check could not run: a bad option, a missing file or tool, or an unsafe `--out` |
| 3 | Only with `--strict`: no hard failure, but a person must look |

Before any work starts, the tool stops with exit 2 if a report would land on an input, including through a link or another path to the same file.

## What is checked

| Check | Fails when | Default |
|---|---|---|
| `file.open` | It is not a readable MP4 with a picture | |
| `decode.full` | Any picture or sound data gives a decoder error | |
| `duration.actual` | The decoded length differs from the declared or expected length | 0.1 s |
| `video.orientation` | The size as displayed, after rotation and pixel shape, is wrong | 1080 × 1920 |
| `video.frame_rate` | The average is off, or any gap between frames is uneven | 30 ± 0.01 fps, ± 2 ms |
| `video.codec`, `audio.codec` | Wrong codec | H.264, AAC |
| `audio.present` | There is no sound track | required |
| `audio.drift` | The sound starts or ends away from the picture, or its clock jumps | 0.05 s start, 0.1 s end, 0.02 s jump |
| `audio.silence` | Over 5 s silent, or nearly all silent. Over 1.5 s needs a person. Shorter is fine | under −50 dB |
| `audio.loudness` | Integrated loudness is out of range | −18 to −13 LUFS |
| `audio.true_peak` | The true peak is too high | −1.0 dBTP |
| `captions.parse` | The file cannot be read, or a caption is broken or empty | |
| `captions.order` | Captions overlap, run backwards or are out of order | 0.005 s |
| `captions.bounds` | A caption runs outside the film | 0.05 s |
| `captions.gaps` | A caption blinks off for under 0.04 s (warning). A gap over 3 s needs a person | |
| `captions.speed` | Too fast or too brief (warning) | 4.5 words/s, 22 characters/s, 0.5 s |
| `layout.data` | The rectangle file is not valid | |
| `layout.in_frame` | A caption rectangle leaves the picture | 2 px |
| `layout.safe_area` | A caption rectangle leaves a safe area | x 80–940, y 270–1480 (**estimate**), 2 px |
| `layout.occlusion` | A caption rectangle meets another element or caption at the same time | 6 px |
| `layout.coverage` | Never fails. Captions without a rectangle need a person | 0.1 s |
| `layout.visual_review` | Never fails. Needs a person when there are no measured rectangles | |
| `sheet.created` | The contact sheet could not be made (warning) | |

**The default safe area is an estimate.** It comes from [`docs/CREATIVE_RESEARCH.md`](../../docs/CREATIVE_RESEARCH.md), section 3, and was never confirmed on a platform page. The loudness range is the one `tools/studio.mjs` uses. The caption speed limits are our own: the fastest of the 14 caption files in `content-studio/publish` reaches 4.1 words and 20.4 characters a second.

An SRT or ASS file gives words and times. It never proves that captions are burnt in, or where. Without rectangles, the report always asks for a person.

### Changing a setting

Give only what differs. A misspelt or impossible setting stops the run.

```json
{
  "audio": { "silence_fail_over": 8 },
  "layout": { "safe_areas": [
    { "name": "my-zone", "left": 60, "top": 220, "right": 960, "bottom": 1500, "basis": "estimate", "source": "measured on my phone" }
  ] },
  "severity": { "layout.safe_area": "warning" }
}
```

Safe areas are in pixels of the full frame, and a caption must fit inside every one listed. `basis` is `estimate` unless you write `confirmed`. `severity` decides whether a failure is hard (`error`) or not (`warning`).

## Caption rectangles

```json
{
  "schema": "short-qa/boxes@1",
  "canvas": { "width": 1080, "height": 1920 },
  "method": "measured",
  "captions": [ { "start": 0.2, "end": 1.9, "text": "One small test film", "x": 140, "y": 1000, "w": 740, "h": 140 } ],
  "elements": [ { "start": 4.5, "end": 5.5, "text": "price tag", "x": 700, "y": 1080, "w": 200, "h": 200 } ]
}
```

- `x` and `y` are the top left corner. Times are in seconds.
- `method` is `measured` or `estimated`. Estimated rectangles are checked, but a person is still asked to look.
- `elements` is optional: anything a caption must not touch.
- Another canvas size is scaled if it has the same shape.

The `<variant>-boxes.json` file that `tools/stills.mjs <episode> --captions` writes is accepted too. It holds single moments, so anything between them is not checked. The Studio gives each caption the full width it may use, not the width of its words.

## Contact sheet

Up to 12 frames: layout problems first, then captions, then an even spread. Cyan is the safe area, with everything outside it tinted red. Yellow is a caption rectangle, red is one that leaves the safe area, and magenta is another element. Guides show where the metadata says things are, so **compare them with the captions you can see**.

## JSON report

| Field | What it holds |
|---|---|
| `schema` | `short-qa/report@1` |
| `verdict` | `fail`, `needs_person` or `pass`. With `--format json`, exit 2 prints `error` and a reason |
| `summary` | Counts: `pass`, `fail`, `skip`, `review`, `hard_failures` |
| `inputs` | `name`, `bytes` and `sha256` of each input. No folder names |
| `checks[]` | `id`, `track` (`srt`, `ass` or null), `status`, `severity`, `message`, `measured`, `expected`, `findings[]`, `findings_omitted` (each check lists at most 20) |
| `checks[].status` | `pass`, `fail`, `skip` (not checked) or `review` (needs a person) |
| `checks[].severity` | `error`, `warning` or `info` |
| `checks[].findings[]` | `status`, `severity`, `start` and `end` in seconds or null, `message`, `fix` |
| `contact_sheet` | `file`, `tiles` (the time of each frame) and `private`, or null |
| `config` | Every setting used |
| `not_covered` | What this tool cannot tell you |
| `tools` | The ffmpeg version |

A check that did not run is always listed as `skip`, never left out.

## Sample report

A real run on the synthetic test film, with an overlapping caption file and a rectangle placed too low:

```text
SHORT QA REPORT

File     good.mp4
Verdict  FAIL
Checks   2 failed (2 hard), 0 need a person, 1 skipped, 21 passed

FAILED
  captions.order [srt] (error): 1 ordering problem(s)
    00:01.500 to 00:01.900  [error] caption 2 "with a short quiet moment" overlaps caption 1 "One small test film" by 0.400 s
      Possible fix: End the first caption where the next one starts
  layout.safe_area (error): 1 caption rectangle(s) could sit under app buttons (the area is an estimate)
    00:02.000 to 00:03.900  [error] Caption "with a short quiet moment" (x 140 to 880, y 1600 to 1740) leaves the estimated safe area "studio-default": 260 px past the bottom
      Possible fix: Move, wrap or shrink the caption so app buttons do not cover it

SKIPPED (not checked)
  layout.visual_review: Not needed for placement: rectangles were supplied and checked as data. They were not compared with the pixels

PASSED
  file.open: Opened as MP4
  decode.full: 180 pictures and all sound decoded without an error
  duration.actual: 6.000 s of picture decoded
  video.orientation: Shown at 1080x1920
  video.codec: Picture is h264
  video.frame_rate: 30.000 frames a second over 180 decoded frames
  audio.present: The file has a sound track
  audio.codec: Sound is aac
  audio.drift: Sound starts +0 ms and ends +16 ms against the picture
  audio.silence: Longest silence 0.60 s
  audio.loudness: -16.0 LUFS integrated
  audio.true_peak: -10.3 dBTP
  captions.parse [srt]: 3 captions read
  captions.bounds [srt]: Captions run from 0.20 to 5.80 s of 6.00 s
  captions.gaps [srt]: Longest stretch without a caption 0.20 s
  captions.speed [srt]: Fastest caption 2.4 words and 11.2 characters a second
  layout.data: 3 caption and 0 other rectangles read
  layout.in_frame: Every caption rectangle is inside the picture
  layout.occlusion: No caption rectangle meets another one
  layout.coverage: Every caption in the caption file has a rectangle
  sheet.created: Contact sheet written; nobody has looked at it yet

SAFE AREAS USED
  studio-default: x 80 to 940, y 270 to 1480 (ESTIMATE; content-studio/docs/CREATIVE_RESEARCH.md section 3; not confirmed on any platform page)

CONTACT SHEET (private: it holds frames of the film)
  contact-sheet.jpg, tiles at 00:00.250, 00:01.050, 00:01.250, 00:01.750, 00:02.700, 00:02.950, 00:03.250, 00:04.250, 00:04.750, 00:04.900, 00:05.750

NOT COVERED
  - Burnt-in captions are never read from the picture. Rectangles are checked as supplied
  - Drift compares track timing. It cannot hear or see lip-sync
  - Meaning, spelling, facts, rights and how the film looks or sounds
  - Black, frozen or repeated pictures
  - How any app crops, covers or re-encodes the film
```

## Tests

```bash
python3 -m unittest discover -s tests
```

The tests make their own six-second films from shapes and tones, in a temporary folder, and delete them afterwards. They take about half a minute. To keep a set for yourself:

```bash
python3 tests/make_fixtures.py fixtures
```

They cover a good film, wrong format, wrong frame rate, dropped frames, rotation, cut and damaged files, missing, late, loud, short and silent sound, bad captions, captions outside the safe area or under another element, exit codes, JSON, and refusing to overwrite an input.

## Blind spots

- **Burnt-in captions are never read from the picture.** If the rectangles are wrong, the layout checks are wrong.
- Drift compares track timing. It cannot tell whether speech matches the picture.
- It does not look for black, frozen or repeated pictures. `tools/studio.mjs qa` looks for black and frozen ones.
- Silence means every channel is quiet. One dead channel is missed.
- Only the first picture and sound tracks are checked. Extra ones are flagged.
- ASS positions are not read.
- It cannot judge spelling, facts, rights, or how the film looks and sounds.
- Nothing here shows how an app will crop, cover or re-encode the film.
- Run so far only on Linux with ffmpeg 6.1.1, on Python 3.9 and 3.13. Not run on a Mac or Windows. The Studio rectangle format was tested with made-up data in the same shape, not a real export.
