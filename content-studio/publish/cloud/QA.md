# QA: What a cloud weighs

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (fall): every line can be read in its slot
- layout: 110 moments checked, all text inside the safe area with no overlaps
- cloud-clean-silent.mp4: 1080×1920, 48.50 s, 27.4 MB
- cloud-clean-silent.mp4: silent
- cloud-captioned.mp4: 1080×1920, 48.50 s, 29.9 MB
- cloud-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16.3 LUFS, peak -2.2 dBTP
- cloud-fall-clean-silent.mp4: 1080×1920, 48.50 s, 26.2 MB
- cloud-fall-clean-silent.mp4: silent
- cloud-fall-captioned.mp4: 1080×1920, 48.50 s, 28.7 MB
- cloud-fall-captioned.mp4: has sound
- sound: -16.5 LUFS, peak -2.4 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs cloud`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- cloud.srt: 22 captions hold every word of the 13 lines, in order
- cloud.srt: no caption overlaps another; the last ends at 46.40 s of 48.5 s
- cloud.srt: every caption sits inside its own line's time
- cloud-script.txt: holds all 13 spoken lines
- cloud-captioned.mp4: decoded from start to end with no error
- cloud-clean-silent.mp4: decoded from start to end with no error
- cloud-soundtrack.m4a: decoded from start to end with no error
- cloud: 1455 frames in both videos (1455 expected)
- cloud: all 22 captions are in the picture at the times in the subtitle file
- cloud: no caption shows outside its time
- cloud-fall.srt: 22 captions hold every word of the 13 lines, in order
- cloud-fall.srt: no caption overlaps another; the last ends at 46.40 s of 48.5 s
- cloud-fall.srt: every caption sits inside its own line's time
- cloud-fall-script.txt: holds all 13 spoken lines
- cloud-fall-captioned.mp4: decoded from start to end with no error
- cloud-fall-clean-silent.mp4: decoded from start to end with no error
- cloud-fall-soundtrack.m4a: decoded from start to end with no error
- cloud-fall: 1455 frames in both videos (1455 expected)
- cloud-fall: all 22 captions are in the picture at the times in the subtitle file
- cloud-fall: no caption shows outside its time

## Looked at
- The final captioned file at 1.5, 5, 10, 15, 20, 25, 30, 36, 41 and 46 seconds, and all three thumbnails. The picture says "the weight of the water droplets in one cloud", "Half a gram in each cubic metre" and "That is how fast its air can rise". The last line finishes at 46.4 seconds of 48.5.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
