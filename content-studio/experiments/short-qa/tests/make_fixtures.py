#!/usr/bin/env python3
"""Make tiny synthetic films and caption files. Nothing here comes from a real film.

    python3 tests/make_fixtures.py fixtures
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LENGTH = 6
RECT = {"x": 140, "y": 1000, "w": 740, "h": 140}  # inside the default safe area; drawn as a white bar
SPANS = [(0.2, 1.9, "One small test film"), (2.0, 3.9, "with a short quiet moment"), (4.0, 5.8, "and a plain ending")]


def ff(*args):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", *map(str, args)], check=True)


def bars(rect=RECT):
    on = "+".join(f"between(t,{a},{b})" for a, b, _ in SPANS)
    return f"drawbox=x={rect['x']}:y={rect['y']}:w={rect['w']}:h={rect['h']}:color=white:t=fill:enable='{on}'"


def film(out, size="1080x1920", rate=30, sound="volume=6dB,volume=0:enable='between(t,2.5,3.1)'", tone=LENGTH, vf=None, video=("libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p"), audio=("aac", "-b:a", "96k"), extra=()):
    """A grid, white caption bars and a tone with 0.6 s of deliberate silence. About -16 LUFS."""
    picture = f"color=c=0x305070:s={size}:r={rate}:d={LENGTH},drawgrid=w=120:h=120:t=2:c=0x90a0b0"
    args = ["-f", "lavfi", "-i", picture]
    if sound is not None:
        args += ["-f", "lavfi", "-i", f"sine=440:r=48000:d={tone}", "-af", sound, "-c:a", *audio]
    ff(*args, "-vf", vf or bars(), "-c:v", *video, *extra, "-movflags", "+faststart", out)


def srt(path, spans):
    stamp = lambda s: f"{int(s) // 3600:02d}:{int(s) // 60 % 60:02d}:{int(s) % 60:02d},{round(s * 1000) % 1000:03d}"
    path.write_text("".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(spans, 1)), encoding="utf-8")


def ass(path, rows):
    stamp = lambda s: f"{int(s) // 3600}:{int(s) // 60 % 60:02d}:{int(s) % 60:02d}.{round(s * 100) % 100:02d}"
    head = "[Script Info]\nPlayResX: 1080\nPlayResY: 1920\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    path.write_text(head + "".join(f"Dialogue: {layer},{stamp(a)},{stamp(b)},Default,,0,0,0,,{t}\n" for layer, a, b, t in rows), encoding="utf-8")


def boxes(path, rects, elements=(), method="measured"):
    rows = [{"start": a, "end": b, "text": t, **r} for (a, b, t), r in zip(SPANS, rects)]
    path.write_text(json.dumps({"schema": "short-qa/boxes@1", "canvas": {"width": 1080, "height": 1920}, "method": method, "captions": rows, "elements": list(elements)}, indent=1))


def make(folder) -> Path:
    d = Path(folder)
    d.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        jobs = [
            pool.submit(film, d / "good.mp4"),
            pool.submit(film, d / "no-audio.mp4", sound=None),
            # Landscape, 25 fps, wrong picture codec, wrong sound codec.
            pool.submit(film, d / "wrong-format.mp4", size="1920x1080", rate=25, video=("mpeg4", "-q:v", "8"), audio=("libmp3lame",)),
            # Sound 0.4 s late and far too loud.
            pool.submit(film, d / "late-and-loud.mp4", sound="volume=20dB,asetpts=PTS+0.4/TB"),
            pool.submit(film, d / "quiet-hole.mp4", sound="volume=6dB,volume=0:enable='between(t,2,4.2)'"),
            pool.submit(film, d / "silent-track.mp4", sound="volume=0"),
            pool.submit(film, d / "short-sound.mp4", tone=4.5),
            # Ten frames lost in the middle, times kept.
            pool.submit(film, d / "dropped-frames.mp4", vf=bars() + ",select='not(between(n,60,69))'", extra=("-fps_mode", "vfr")),
            pool.submit(film, d / "ntsc.mp4", rate="30000/1001"),
            pool.submit(film, d / "sideways.mp4", size="1920x1080", vf="null"),
            # Noise, so that cutting or damaging bytes hits picture data.
            pool.submit(film, d / "noisy.mp4", vf=bars() + ",noise=alls=8:allf=t", extra=("-crf", "38")),
        ]
        for j in jobs:
            j.result()
    ff("-display_rotation", "90", "-i", d / "sideways.mp4", "-c", "copy", d / "rotated.mp4")
    raw = (d / "noisy.mp4").read_bytes()
    (d / "truncated.mp4").write_bytes(raw[: len(raw) * 6 // 10])  # index at the front, so it still opens
    hurt = bytearray(raw)
    for i in range(len(raw) // 2, len(raw) // 2 + 300, 7):
        hurt[i] ^= 0xFF
    (d / "damaged.mp4").write_bytes(hurt)
    ff("-i", d / "good.mp4", "-c", "copy", d / "tail-index.mp4")
    raw = (d / "tail-index.mp4").read_bytes()
    (d / "headless.mp4").write_bytes(raw[: len(raw) // 2])  # index at the end, now gone: cannot open
    (d / "tail-index.mp4").unlink()

    srt(d / "good.srt", SPANS)
    srt(d / "overlap.srt", [SPANS[0], (1.5, 3.9, SPANS[1][2]), SPANS[2]])
    srt(d / "disorder.srt", [SPANS[1], SPANS[0], SPANS[2]])
    srt(d / "late.srt", [*SPANS[:2], (5.0, 7.5, SPANS[2][2])])
    srt(d / "sparse.srt", [SPANS[0], (5.0, 5.9, "after a long gap")])
    srt(d / "fast.srt", [(0.2, 1.0, "far too many words to read in under one second"), *SPANS[1:]])
    (d / "broken.srt").write_text("1\n00:00:00,200 -> 00:00:01,900\nwrong arrow\n\n2\n00:00:02,000 --> 00:00:0x,900\nbad time\n")
    ass(d / "good.ass", [(0, a, b, r"{\an2\pos(540,1100)}" + t) for a, b, t in SPANS])
    ass(d / "overlap.ass", [(0, 0.2, 2.5, "first"), (0, 2.0, 3.9, "second"), (1, 3.0, 3.9, "another layer")])

    boxes(d / "good.boxes.json", [RECT] * 3)
    low = {**RECT, "y": 1600}
    boxes(d / "under-buttons.boxes.json", [RECT, low, RECT])  # the middle caption drops into the bottom app area
    boxes(d / "off-frame.boxes.json", [RECT, RECT, {**RECT, "x": 500}])
    boxes(d / "estimated.boxes.json", [RECT] * 3, method="estimated")
    boxes(d / "covered.boxes.json", [RECT] * 3, [{"start": 4.5, "end": 5.5, "text": "price tag", "x": 700, "y": 1080, "w": 200, "h": 200}])
    boxes(d / "partial.boxes.json", [RECT] * 2)
    # The shape content-studio/tools/stills.mjs writes.
    shot = lambda t, y=1000: {"t": t, "boxes": [{"text": "CAPTION test", "x": 80, "y": y, "w": 860, "h": 140, "free": False}, {"text": "7,260", "x": 300, "y": 500, "w": 300, "h": 200, "free": False}]}
    (d / "studio.boxes.json").write_text(json.dumps([shot(1), shot(3), shot(5)]))
    (d / "studio-covered.boxes.json").write_text(json.dumps([shot(1), shot(3, 600), shot(5)]))
    return d


if __name__ == "__main__":
    print(make(sys.argv[1] if len(sys.argv) > 1 else "fixtures"))
