# QA: Food and drink is worth as much as the ticket

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (lost): every line can be read in its slot
- layout: 103 moments checked, all text inside the safe area with no overlaps
- cinema-clean-silent.mp4: 1080×1920, 46.00 s, 38.4 MB
- cinema-clean-silent.mp4: silent
- cinema-captioned.mp4: 1080×1920, 46.00 s, 39.6 MB
- cinema-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16.2 LUFS, peak -2.1 dBTP
- cinema-lost-clean-silent.mp4: 1080×1920, 46.00 s, 35.6 MB
- cinema-lost-clean-silent.mp4: silent
- cinema-lost-captioned.mp4: 1080×1920, 46.00 s, 37.0 MB
- cinema-lost-captioned.mp4: has sound
- sound: -16.3 LUFS, peak -2.2 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs cinema`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- cinema.srt: 19 captions hold every word of the 10 lines, in order
- cinema.srt: no caption overlaps another; the last ends at 44.40 s of 46 s
- cinema.srt: every caption sits inside its own line's time
- cinema-script.txt: holds all 10 spoken lines
- cinema-captioned.mp4: decoded from start to end with no error
- cinema-clean-silent.mp4: decoded from start to end with no error
- cinema-soundtrack.m4a: decoded from start to end with no error
- cinema: 1380 frames in both videos (1380 expected)
- cinema: all 19 captions are in the picture at the times in the subtitle file
- cinema: no caption shows outside its time
- cinema-lost.srt: 18 captions hold every word of the 10 lines, in order
- cinema-lost.srt: no caption overlaps another; the last ends at 44.40 s of 46 s
- cinema-lost.srt: every caption sits inside its own line's time
- cinema-lost-script.txt: holds all 10 spoken lines
- cinema-lost-captioned.mp4: decoded from start to end with no error
- cinema-lost-clean-silent.mp4: decoded from start to end with no error
- cinema-lost-soundtrack.m4a: decoded from start to end with no error
- cinema-lost: 1380 frames in both videos (1380 expected)
- cinema-lost: all 18 captions are in the picture at the times in the subtitle file
- cinema-lost: no caption shows outside its time

## Looked at
- The final captioned file at 4, 9, 12.5, 17, 21, 27, 32, 37, 39 and 43 seconds, and all three thumbnails. "Food and drink" is used in the picture, the captions and the thumbnail.
- The moving counters were read at 159 moments across the main film and the alternate opening. At 85 of them two parts and a total are on screen together, and the parts add up to the total every time. When each caption ends, the counters show the figure just spoken: $12.09, then $7.62 (total $19.71), $12.41 left ($6.28 + $6.13), and −$2.88.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
