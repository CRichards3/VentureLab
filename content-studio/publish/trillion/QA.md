# QA: A million dollars a day, for 80 years

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (chin): every line can be read in its slot
- script (space): every line can be read in its slot
- layout: 160 moments checked, all text inside the safe area with no overlaps
- trillion-clean-silent.mp4: 1080×1920, 64.00 s, 52.5 MB
- trillion-clean-silent.mp4: silent
- trillion-captioned.mp4: 1080×1920, 64.00 s, 55.4 MB
- trillion-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16 LUFS, peak -2.2 dBTP
- trillion-chin-clean-silent.mp4: 1080×1920, 64.00 s, 52.6 MB
- trillion-chin-clean-silent.mp4: silent
- trillion-chin-captioned.mp4: 1080×1920, 64.00 s, 55.5 MB
- trillion-chin-captioned.mp4: has sound
- sound: -15.9 LUFS, peak -2.3 dBTP
- trillion-space-clean-silent.mp4: 1080×1920, 64.00 s, 49.1 MB
- trillion-space-clean-silent.mp4: silent
- trillion-space-captioned.mp4: 1080×1920, 64.00 s, 51.9 MB
- trillion-space-captioned.mp4: has sound
- sound: -16.1 LUFS, peak -2.3 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs trillion`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- trillion.srt: 26 captions hold every word of the 18 lines, in order
- trillion.srt: no caption overlaps another; the last ends at 63.20 s of 64 s
- trillion.srt: every caption sits inside its own line's time
- trillion-script.txt: holds all 18 spoken lines
- trillion-captioned.mp4: decoded from start to end with no error
- trillion-clean-silent.mp4: decoded from start to end with no error
- trillion-soundtrack.m4a: decoded from start to end with no error
- trillion: 1920 frames in both videos (1920 expected)
- trillion: all 26 captions are in the picture at the times in the subtitle file
- trillion: no caption shows outside its time
- trillion-chin.srt: 26 captions hold every word of the 19 lines, in order
- trillion-chin.srt: no caption overlaps another; the last ends at 63.20 s of 64 s
- trillion-chin.srt: every caption sits inside its own line's time
- trillion-chin-script.txt: holds all 19 spoken lines
- trillion-chin-captioned.mp4: decoded from start to end with no error
- trillion-chin-clean-silent.mp4: decoded from start to end with no error
- trillion-chin-soundtrack.m4a: decoded from start to end with no error
- trillion-chin: 1920 frames in both videos (1920 expected)
- trillion-chin: all 26 captions are in the picture at the times in the subtitle file
- trillion-chin: no caption shows outside its time
- trillion-space.srt: 26 captions hold every word of the 18 lines, in order
- trillion-space.srt: no caption overlaps another; the last ends at 63.20 s of 64 s
- trillion-space.srt: every caption sits inside its own line's time
- trillion-space-script.txt: holds all 18 spoken lines
- trillion-space-captioned.mp4: decoded from start to end with no error
- trillion-space-clean-silent.mp4: decoded from start to end with no error
- trillion-space-soundtrack.m4a: decoded from start to end with no error
- trillion-space: 1920 frames in both videos (1920 expected)
- trillion-space: all 26 captions are in the picture at the times in the subtitle file
- trillion-space: no caption shows outside its time

## Looked at
- The final captioned file at 3, 13, 19, 36, 43.8, 48, 52.5, 56, 60 and 63 seconds, and all three thumbnails. The last line reads "In fiscal 2026, the US government paid more than $1 trillion in net interest." The counter ends on $1.05 trillion, with "Source: US Treasury" under it.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
