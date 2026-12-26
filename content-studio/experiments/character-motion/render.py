"""python render.py video|still|sheet|measure   (see README.md)"""
import argparse
import hashlib
import json
import math
import pathlib
import shutil
import subprocess
import time

import cairocffi as cairo

import shot
from charrig import ArmPose, FacePose, FootPose, Pose, hand, mouth, solve
from charrig.pose import HANDS
from charrig.skins import SKINS, Placeholder
from charrig.skins.placeholder import CLAY, SKIN_LINE

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "out"
SCALE = 2                                                         # 540 x 960 -> 1080 x 1920


def new_canvas(scale=SCALE):
    surface = cairo.ImageSurface(cairo.FORMAT_RGB24, int(shot.WIDTH * scale), int(shot.HEIGHT * scale))
    ctx = cairo.Context(surface)
    ctx.scale(scale, scale)
    return surface, ctx


def frame(t, draw=shot.draw, scale=SCALE):
    surface, ctx = new_canvas(scale)
    draw(ctx, t)
    surface.flush()
    return surface


def frame_bytes(t, draw=shot.draw, scale=SCALE):
    surface = frame(t, draw, scale)      # keep a name on it: get_data() does not keep the surface alive
    return bytes(surface.get_data())


def video(out, fps, skin, crf):
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg is not on PATH; `still` and `sheet` work without it")
    out.parent.mkdir(parents=True, exist_ok=True)
    draw, total = shot.make_draw(SKINS[skin]()), round(shot.DURATION * fps)
    w, h = shot.WIDTH * SCALE, shot.HEIGHT * SCALE
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr0", "-s", f"{w}x{h}",
           "-framerate", str(fps), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
           "-c:v", "libx264", "-preset", "medium", "-crf", str(crf), "-colorspace", "bt709",
           "-color_primaries", "bt709", "-color_trc", "bt709", "-an", "-movflags", "+faststart", str(out)]
    start, drawing, digest = time.perf_counter(), 0.0, hashlib.sha256()
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for i in range(total):
            a = time.perf_counter()
            data = frame_bytes(i / fps, draw)
            drawing += time.perf_counter() - a
            digest.update(data)
            ff.stdin.write(data)
    finally:
        ff.stdin.close()
        code = ff.wait()
    if code:
        raise SystemExit(f"ffmpeg failed with code {code}")
    return {"file": str(out), "size": f"{w}x{h}", "fps": fps, "frames": total,
            "drawing_seconds": round(drawing, 2), "ms_per_frame": round(1000 * drawing / total, 1),
            "total_seconds": round(time.perf_counter() - start, 2), "megabytes": round(out.stat().st_size / 1e6, 2),
            "raw_frames_sha256": digest.hexdigest()}


# --- measuring the feet ------------------------------------------------------------------------------
def contact_samples(fps):
    """Yields (side, interval index, point, time, planned position) for each frame in contact."""
    for side, plan in (("l", shot.FOOT_L), ("r", shot.FOOT_R)):
        spans = plan.intervals(shot.DURATION)
        for i in range(round(shot.DURATION * fps) + 1):
            t = i / fps
            held = plan.contact(t)
            if held:
                n = next(k for k, (a, b) in enumerate(spans) if a <= t <= b)
                for point, xy in held.items():
                    yield side, n, point, t, xy


def measure(fps=30, pixels=True):
    """Farthest any planted contact point strays, in export pixels.

    joints: from the solved skeleton. pixels: a dot is painted at the same joint-space point through the
    same cairo transform at 1080 x 1920, and its centre is found again from the pixels.
    """
    first, worst, seen = {}, {"joints": 0.0, "pixels": 0.0}, {}
    for side, n, point, t, _ in contact_samples(fps):
        skel = shot.skeleton_at(t)
        now = {"joints": tuple(v * SCALE for v in skel.contacts(side)[point])}
        if pixels:
            now["pixels"] = _dot(skel, side, point)
        for how, xy in now.items():
            x0, y0 = first.setdefault((side, n, point, how), xy)
            worst[how] = max(worst[how], math.hypot(xy[0] - x0, xy[1] - y0))
        seen[(side, n)] = seen.get((side, n), 0) + 1
    out = {"fps": fps, "planted_intervals": len(seen), "samples": sum(seen.values()),
           "drift_px_joints": worst["joints"]}
    if pixels:
        out["drift_px_from_pixels"] = worst["pixels"]
    return out


def _dot(skel, side, point):
    surface = cairo.ImageSurface(cairo.FORMAT_A8, shot.WIDTH * SCALE, shot.HEIGHT * SCALE)
    ctx = cairo.Context(surface)
    ctx.scale(SCALE, SCALE)
    ctx.transform(cairo.Matrix(*skel.world[side + "_foot"]))
    ctx.arc(*getattr(skel.prop, point), 6, 0, 2 * math.pi)
    ctx.fill()
    surface.flush()
    data, stride = bytes(surface.get_data()), surface.get_stride()
    mass = sx = sy = 0
    for y in range(int((shot.GROUND - 80) * SCALE), min(int((shot.GROUND + 20) * SCALE), surface.get_height())):
        row = data[y * stride:(y + 1) * stride]
        if any(row):
            for x, v in enumerate(row):
                if v:
                    mass, sx, sy = mass + v, sx + v * (x + .5), sy + v * (y + .5)
    return sx / mass, sy / mass


# --- contact sheet -----------------------------------------------------------------------------------
SHOTS = (.30, .60, 1.13, 1.33, 2.30, 2.67, 2.93, 3.30, 4.10, 4.33, 4.50, 4.67, 5.20, 5.90)


def _label(ctx, x, y, text, size=11):
    ctx.select_font_face("sans-serif")
    ctx.set_font_size(size)
    ctx.set_source_rgb(.25, .25, .28)
    ctx.move_to(x, y)
    ctx.show_text(text)


def sheet(out):
    """Seven by two frames from the shot, then the rig's hands, mouths, eyes and debug skin."""
    cw, ch, gap, top = 150, 192, 8, 20
    w, rows = 7 * (cw + gap) + gap, 2
    h = rows * (ch + top) + 232
    surface = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h)
    ctx = cairo.Context(surface)
    ctx.set_source_rgb(.97, .97, .96)
    ctx.paint()
    for i, t in enumerate(SHOTS):
        x, y = gap + (i % 7) * (cw + gap), top + (i // 7) * (ch + top)
        _cell(ctx, x, y, cw, ch, 0, 170, cw / 540, lambda c, t=t: shot.draw(c, t), 1.0)
        _label(ctx, x, y - 6, f"{t:.2f} s")
    y = rows * (ch + top) + top
    k = 1.25
    stand = dict(root=(100, 200), foot_l=FootPose((112, 350)), foot_r=FootPose((90, 350)))
    for i, name in enumerate(HANDS):
        for j, side in enumerate("rl"):
            arm = ArmPose(90, 0, 0, hand(name))
            skel = solve(Pose(arm_r=arm, arm_l=arm, **stand))
            hx, hy = skel.at(side + "_hand", 12, 0)

            def paint(c, skel=skel, side=side):
                Placeholder()._hand(c, skel, side, CLAY, SKIN_LINE)
            cx, cy = gap + i * 76, y + j * 86
            _cell(ctx, cx, cy, 72, 66, hx - 29 / k * 1.1, hy - 40 / k, k, paint)
            _label(ctx, cx, cy - 5, f"{'right' if side == 'r' else 'left'} {name}", 9.5)
    faces = [(n, dict(mouth=mouth(n))) for n in ("smile", "grin", "frown", "oh", "ee", "fv")]
    looks = [("gaze back", dict(gaze=(-1, 0))), ("gaze up", dict(gaze=(.3, -1))), ("gaze down", dict(gaze=(.3, 1))),
             ("half blink", dict(blink_l=.5, blink_r=.5)), ("blink", dict(blink_l=1, blink_r=1)), ("wink", dict(blink_r=1))]
    tilts = {"gaze back": 0, "gaze up": -14, "gaze down": 14}
    for i, (name, kw) in enumerate(faces + looks):
        skel = solve(Pose(head_tilt=tilts.get(name, 0), face=FacePose(**kw), **stand))
        hx, hy = skel.at("head", 0, -52)
        cx, cy = gap + 392 + (i % 6) * 92, y + (i // 6) * 112
        _cell(ctx, cx, cy, 88, 92, hx - 61, hy - 70, .72, lambda c, s=skel: Placeholder().head(c, s))
        _label(ctx, cx, cy - 5, name, 9.5)
    bones = shot.make_draw(SKINS["bones"]())
    cx = gap + 392 + 6 * 92
    _cell(ctx, cx, y, w - gap - cx, 204, 170, 325, .42, lambda c: bones(c, 4.45))
    _label(ctx, cx, y - 5, "bones skin", 9.5)
    out.parent.mkdir(parents=True, exist_ok=True)
    surface.write_to_png(str(out))
    return {"file": str(out), "size": f"{w}x{h}", "kilobytes": round(out.stat().st_size / 1000, 1)}


def _cell(ctx, x, y, w, h, ox, oy, k, paint, back=.92):
    ctx.save()
    ctx.rectangle(x, y, w, h)
    ctx.clip()
    ctx.set_source_rgb(back, back, back)
    ctx.paint()
    ctx.translate(x, y)
    ctx.scale(k, k)
    ctx.translate(-ox, -oy)
    paint(ctx)
    ctx.restore()


def main():
    ap = argparse.ArgumentParser(description="Render and measure the character motion shot.")
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("video", help="1080 x 1920 H.264, no sound")
    v.add_argument("--fps", type=int, default=shot.FPS)
    v.add_argument("--crf", type=int, default=18)
    s = sub.add_parser("still", help="one full-size PNG")
    s.add_argument("t", type=float)
    for p in (v, s):
        p.add_argument("--skin", choices=sorted(SKINS), default="placeholder")
        p.add_argument("--out", type=pathlib.Path)
    c = sub.add_parser("sheet", help="the contact sheet")
    c.add_argument("--out", type=pathlib.Path, default=HERE / "contact-sheet.png")
    m = sub.add_parser("measure", help="planted-foot drift in export pixels")
    m.add_argument("--fps", type=int, default=shot.FPS)
    a = ap.parse_args()
    if a.cmd == "video":
        r = video(a.out or OUT / f"shot-{a.skin}.mp4", a.fps, a.skin, a.crf)
    elif a.cmd == "still":
        out = a.out or OUT / f"still-{a.t:05.2f}.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        frame(a.t, shot.make_draw(SKINS[a.skin]())).write_to_png(str(out))
        r = {"file": str(out)}
    elif a.cmd == "sheet":
        r = sheet(a.out)
    else:
        r = measure(a.fps)
    print(json.dumps(r, indent=2))


if __name__ == "__main__":
    main()
