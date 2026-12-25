# QA: 7,260 members, room for 400

**All automatic checks passed.**

Passed:
- script (main): every line can be read in its slot
- script (price): every line can be read in its slot
- layout: 99 moments checked, all text inside the safe area with no overlaps
- gym-clean-silent.mp4: 1080×1920, 45.00 s, 71.4 MB
- gym-clean-silent.mp4: silent
- gym-captioned.mp4: 1080×1920, 45.00 s, 72.9 MB
- gym-captioned.mp4: has sound
- no black frames
- the picture never stands still for more than 1.2 s
- sound: -16 LUFS, peak -2 dBTP
- gym-price-clean-silent.mp4: 1080×1920, 45.00 s, 71.9 MB
- gym-price-clean-silent.mp4: silent
- gym-price-captioned.mp4: 1080×1920, 45.00 s, 73.1 MB
- gym-price-captioned.mp4: has sound
- sound: -16.3 LUFS, peak -2.3 dBTP

## Files read back
Run on 25 December 2026 with `node tools/verify.mjs gym`. Every frame and sound sample was decoded, and the captions seen in the picture were compared with the subtitle file.

- gym.srt: 17 captions hold every word of the 12 lines, in order
- gym.srt: no caption overlaps another; the last ends at 43.40 s of 45 s
- gym.srt: every caption sits inside its own line's time
- gym-script.txt: holds all 12 spoken lines
- gym-captioned.mp4: decoded from start to end with no error
- gym-clean-silent.mp4: decoded from start to end with no error
- gym-soundtrack.m4a: decoded from start to end with no error
- gym: 1350 frames in both videos (1350 expected)
- gym: all 17 captions are in the picture at the times in the subtitle file
- gym: no caption shows outside its time
- gym-price.srt: 17 captions hold every word of the 12 lines, in order
- gym-price.srt: no caption overlaps another; the last ends at 43.40 s of 45 s
- gym-price.srt: every caption sits inside its own line's time
- gym-price-script.txt: holds all 12 spoken lines
- gym-price-captioned.mp4: decoded from start to end with no error
- gym-price-clean-silent.mp4: decoded from start to end with no error
- gym-price-soundtrack.m4a: decoded from start to end with no error
- gym-price: 1350 frames in both videos (1350 expected)
- gym-price: all 17 captions are in the picture at the times in the subtitle file
- gym-price: no caption shows outside its time

## Looked at
- The final captioned file at 1.5, 9, 12.3, 13.5, 14.4, 16, 18.5, 19.3, 21, 24, 25.5, 34, 40 and 43 seconds, and all three thumbnails. "18 gyms, 7,200 people inside, 60 waiting" is on screen from about 13.4 to 14.8 seconds, with 60 figures standing outside.
- The daily share now stops on 22% (78.5 ÷ 365 = 21.5%). It used to stop on 21%, which was a rounding error.

## Not tested
- Nobody has listened to the sound. Levels, peaks and decoding were measured, nothing more.
- No real voice has been recorded, and nothing was timed on a Mac.
- No phone, and no TikTok, Instagram or YouTube upload, was tried.
- No viewer has seen the film.
