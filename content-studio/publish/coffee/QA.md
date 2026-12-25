# QA: Coffee number 200, and still losing money

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (guess): every line can be read in its slot
- script (nothing): every line can be read in its slot
- layout: 128 moments checked, all text inside the safe area with no overlaps
- coffee-clean-silent.mp4: 1080×1920, 55.00 s, 60.5 MB
- coffee-clean-silent.mp4: silent
- coffee-captioned.mp4: 1080×1920, 55.00 s, 62.2 MB
- coffee-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16.2 LUFS, peak -2.1 dBTP
- coffee-guess-clean-silent.mp4: 1080×1920, 55.00 s, 58.4 MB
- coffee-guess-clean-silent.mp4: silent
- coffee-guess-captioned.mp4: 1080×1920, 55.00 s, 60.1 MB
- coffee-guess-captioned.mp4: has sound
- sound: -16 LUFS, peak -2 dBTP
- coffee-nothing-clean-silent.mp4: 1080×1920, 55.00 s, 59.9 MB
- coffee-nothing-clean-silent.mp4: silent
- coffee-nothing-captioned.mp4: 1080×1920, 55.00 s, 61.7 MB
- coffee-nothing-captioned.mp4: has sound
- sound: -16.1 LUFS, peak -2 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs coffee`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- coffee.srt: 29 captions hold every word of the 20 lines, in order
- coffee.srt: no caption overlaps another; the last ends at 54.70 s of 55 s
- coffee.srt: every caption sits inside its own line's time
- coffee-script.txt: holds all 20 spoken lines
- coffee-captioned.mp4: decoded from start to end with no error
- coffee-clean-silent.mp4: decoded from start to end with no error
- coffee-soundtrack.m4a: decoded from start to end with no error
- coffee: 1650 frames in both videos (1650 expected)
- coffee: all 29 captions are in the picture at the times in the subtitle file
- coffee: no caption shows outside its time
- coffee-guess.srt: 28 captions hold every word of the 19 lines, in order
- coffee-guess.srt: no caption overlaps another; the last ends at 54.70 s of 55 s
- coffee-guess.srt: every caption sits inside its own line's time
- coffee-guess-script.txt: holds all 19 spoken lines
- coffee-guess-captioned.mp4: decoded from start to end with no error
- coffee-guess-clean-silent.mp4: decoded from start to end with no error
- coffee-guess-soundtrack.m4a: decoded from start to end with no error
- coffee-guess: 1650 frames in both videos (1650 expected)
- coffee-guess: all 28 captions are in the picture at the times in the subtitle file
- coffee-guess: no caption shows outside its time
- coffee-nothing.srt: 28 captions hold every word of the 19 lines, in order
- coffee-nothing.srt: no caption overlaps another; the last ends at 54.70 s of 55 s
- coffee-nothing.srt: every caption sits inside its own line's time
- coffee-nothing-script.txt: holds all 19 spoken lines
- coffee-nothing-captioned.mp4: decoded from start to end with no error
- coffee-nothing-clean-silent.mp4: decoded from start to end with no error
- coffee-nothing-soundtrack.m4a: decoded from start to end with no error
- coffee-nothing: 1650 frames in both videos (1650 expected)
- coffee-nothing: all 28 captions are in the picture at the times in the subtitle file
- coffee-nothing: no caption shows outside its time

## Looked at
- The final captioned file at 45, 47.5, 50, 53 and 54.4 seconds. The owner's line reads "Paying them $5,000 a month, before tax, takes 323." The counter ends on 323 cups and +$167.39.
- The last caption, "the price, or the hours?", leaves the screen at 54.7 seconds. The film ends at 55.

## Voice command
Tested with a computer voice made only for this test. It is not in any delivered file.
- All 20 lines were found and placed. The last one ends at 53.9 seconds. The film with the test voice decoded without errors, at -14.1 LUFS and a peak of -2.3 dBFS.
- The recording's checksum was the same before and after.
- Tested again with the same voice saved as 20 separate files, one a line. Every file was left unchanged, the last line ends at 53.9 seconds, and the film decoded without errors at -14.2 LUFS and a peak of -2.3 dBFS. It took 3 min 10 s on this 4-core Linux machine while another film was being drawn.
- `tests/voice.test.ts` also checks that a recording inside the export folder is refused (including links to it), that a last line too long for the film stops the export and names line 20, and that earlier exports survive that stop.
- All 113 tests pass (`npx vitest run`).

## Workbook
- 498 separate sums agree with the workbook, and none of its 573 formulas shows an error. Besides the film's shop, they cover 26 days with different payroll, a price that leaves nothing after costs, and several owner pays.
- It has only been opened in LibreOffice.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
