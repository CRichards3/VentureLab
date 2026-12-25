# QA: Say hello to Voyager

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (morning): every line can be read in its slot
- layout: 127 moments checked, all text inside the safe area with no overlaps
- voyager-clean-silent.mp4: 1080×1920, 57.00 s, 39.6 MB
- voyager-clean-silent.mp4: silent
- voyager-captioned.mp4: 1080×1920, 57.00 s, 39.0 MB
- voyager-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16.2 LUFS, peak -2 dBTP
- voyager-morning-clean-silent.mp4: 1080×1920, 57.00 s, 42.7 MB
- voyager-morning-clean-silent.mp4: silent
- voyager-morning-captioned.mp4: 1080×1920, 57.00 s, 42.2 MB
- voyager-morning-captioned.mp4: has sound
- sound: -16.4 LUFS, peak -2.3 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs voyager`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- voyager.srt: 24 captions hold every word of the 16 lines, in order
- voyager.srt: no caption overlaps another; the last ends at 55.40 s of 57 s
- voyager.srt: every caption sits inside its own line's time
- voyager-script.txt: holds all 16 spoken lines
- voyager-captioned.mp4: decoded from start to end with no error
- voyager-clean-silent.mp4: decoded from start to end with no error
- voyager-soundtrack.m4a: decoded from start to end with no error
- voyager: 1710 frames in both videos (1710 expected)
- voyager: all 24 captions are in the picture at the times in the subtitle file
- voyager: no caption shows outside its time
- voyager-morning.srt: 25 captions hold every word of the 16 lines, in order
- voyager-morning.srt: no caption overlaps another; the last ends at 55.40 s of 57 s
- voyager-morning.srt: every caption sits inside its own line's time
- voyager-morning-script.txt: holds all 16 spoken lines
- voyager-morning-captioned.mp4: decoded from start to end with no error
- voyager-morning-clean-silent.mp4: decoded from start to end with no error
- voyager-morning-soundtrack.m4a: decoded from start to end with no error
- voyager-morning: 1710 frames in both videos (1710 expected)
- voyager-morning: all 25 captions are in the picture at the times in the subtitle file
- voyager-morning: no caption shows outside its time

## Looked at
- The final captioned file at 2, 7, 12, 18, 24, 30, 36, 42, 48 and 54 seconds, and all three thumbnails. The date, November 18, 2026, is on screen in the opening and when the message is sent. The star line reads "to the nearest star beyond the Sun, drawn large". The last line finishes at 55.4 seconds of 57.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
