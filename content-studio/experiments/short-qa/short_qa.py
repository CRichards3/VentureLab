#!/usr/bin/env python3
"""Offline checks for a finished vertical short. Needs Python 3.9+, ffmpeg and ffprobe; nothing else.

    python3 short_qa.py film.mp4 --srt film.srt --boxes boxes.json --out out/film

Exit codes: 0 no hard failure, 1 hard failure, 2 the check could not run, 3 (only with --strict) a person must look.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPORT_SCHEMA = "short-qa/report@1"
BOXES_SCHEMA = "short-qa/boxes@1"
OUTPUTS = {"json": "report.json", "text": "report.txt", "sheet": "contact-sheet.jpg"}
MAX_FINDINGS = 20  # per check; the rest are counted in findings_omitted
TIMEOUT = 900  # seconds, for any one ffmpeg or ffprobe call

DEFAULTS = {
    "video": {"width": 1080, "height": 1920, "codec": "h264", "fps": 30.0, "fps_tolerance": 0.01, "frame_interval_tolerance": 0.002},
    "duration": {"tolerance": 0.1, "expected": None, "min": None, "max": None},
    "audio": {
        "required": True, "codec": "aac",
        "max_start_offset": 0.05, "max_end_offset": 0.1, "max_timestamp_slip": 0.02,
        "silence_threshold_db": -50.0, "silence_review_over": 1.5, "silence_fail_over": 5.0, "silent_track_ratio": 0.95,
        "loudness_min": -18.0, "loudness_max": -13.0, "true_peak_max": -1.0,
    },
    "captions": {
        "overlap_tolerance": 0.005, "bounds_tolerance": 0.05, "gap_review_over": 3.0, "flicker_gap_under": 0.04,
        "min_duration": 0.5, "max_words_per_second": 4.5, "max_chars_per_second": 22.0,
    },
    "layout": {
        "tolerance_px": 2.0, "occlusion_tolerance_px": 6.0, "coverage_tolerance": 0.1,
        "safe_areas": [{
            "name": "studio-default", "left": 80, "top": 270, "right": 940, "bottom": 1480, "basis": "estimate",
            "source": "content-studio/docs/CREATIVE_RESEARCH.md section 3; not confirmed on any platform page",
        }],
    },
    "sheet": {"tiles": 12, "columns": 6},
    # What a failure of each check counts as: "error" is a hard failure (exit 1), "warning" is not.
    "severity": {
        "file.open": "error", "decode.full": "error", "duration.actual": "error",
        "video.orientation": "error", "video.frame_rate": "error", "video.codec": "error",
        "audio.present": "error", "audio.codec": "error", "audio.drift": "error", "audio.silence": "error",
        "audio.loudness": "error", "audio.true_peak": "error",
        "captions.parse": "error", "captions.order": "error", "captions.bounds": "error",
        "captions.gaps": "warning", "captions.speed": "warning",
        "layout.data": "error", "layout.in_frame": "error", "layout.safe_area": "error", "layout.occlusion": "error",
        "layout.coverage": "warning", "layout.visual_review": "warning", "sheet.created": "warning",
    },
}
NULLABLE = {"duration.expected", "duration.min", "duration.max"}
MAY_BE_NEGATIVE = {"audio.silence_threshold_db", "audio.loudness_min", "audio.loudness_max", "audio.true_peak_max"}


class CannotRun(Exception):
    """The check itself could not run: bad options, a missing tool or file, an unsafe destination."""


# ---------------------------------------------------------------- settings

def number(x) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x)


def merge_config(user) -> dict:
    """Lay the user's settings over DEFAULTS. Unknown names and wrong types are refused, so a typo cannot switch a check off."""
    cfg = copy.deepcopy(DEFAULTS)
    if not isinstance(user, dict):
        raise CannotRun("The config must be a JSON object")
    for section, values in user.items():
        if section not in cfg or not isinstance(values, dict):
            raise CannotRun(f'Config: "{section}" is not a known section')
        for key, value in values.items():
            name = f"{section}.{key}"
            if key not in cfg[section]:
                raise CannotRun(f'Config: "{name}" is not a known setting')
            old = cfg[section][key]
            if name == "layout.safe_areas":
                value = safe_areas(value)
            elif section == "severity":
                ok = value in ("error", "warning")
            elif section == "sheet":
                ok = isinstance(value, int) and not isinstance(value, bool) and 1 <= value <= 48
            elif isinstance(old, bool):
                ok = isinstance(value, bool)
            elif isinstance(old, str):
                ok = isinstance(value, str)
            else:
                ok = (value is None and name in NULLABLE) or (number(value) and (value >= 0 or name in MAY_BE_NEGATIVE))
            if name != "layout.safe_areas" and not ok:
                raise CannotRun(f'Config: "{name}" cannot be {json.dumps(value)}')
            cfg[section][key] = value
    w, h = cfg["video"]["width"], cfg["video"]["height"]
    if not (w >= 1 and h >= 1 and cfg["video"]["fps"] > 0):
        raise CannotRun("Config: width, height and fps must be above zero")
    for a in cfg["layout"]["safe_areas"]:
        if not (0 <= a["left"] < a["right"] <= w and 0 <= a["top"] < a["bottom"] <= h):
            raise CannotRun(f'Config: safe area "{a["name"]}" does not fit a {w}x{h} frame')
    return cfg


def safe_areas(value) -> list:
    if not isinstance(value, list) or not value:
        raise CannotRun("Config: layout.safe_areas must be a list with at least one area")
    out = []
    for a in value:
        if not isinstance(a, dict) or not all(number(a.get(k)) for k in ("left", "top", "right", "bottom")):
            raise CannotRun("Config: every safe area needs left, top, right and bottom in pixels")
        extra = set(a) - {"name", "left", "top", "right", "bottom", "basis", "source"}
        if extra:
            raise CannotRun(f"Config: a safe area cannot have {sorted(extra)}")
        basis = a.get("basis", "estimate")  # unless someone says otherwise, it is a guess
        if basis not in ("estimate", "confirmed"):
            raise CannotRun('Config: a safe area\'s basis is "estimate" or "confirmed"')
        out.append({**a, "name": str(a.get("name", f"area-{len(out) + 1}")), "basis": basis, "source": str(a.get("source", "not stated"))})
    return out


# ---------------------------------------------------------------- results

class Check:
    """One question about the file. Its status is the worst of its findings: fail, then review, then pass."""

    def __init__(self, cid: str, cfg: dict, message: str = "", measured: dict | None = None, expected: dict | None = None, track: str | None = None):
        self.id, self.track, self.message = cid, track, message
        self.fail_severity = cfg["severity"][cid]
        self.measured, self.expected = measured or {}, expected or {}
        self.findings: list = []
        self.skipped = False

    def add(self, status: str, message: str, fix: str = "", start: float | None = None, end: float | None = None) -> "Check":
        self.findings.append({
            "status": status, "severity": self.fail_severity if status == "fail" else "warning",
            "start": rounded(start), "end": rounded(end if end is not None else start), "message": message, "fix": fix,
        })
        return self

    def fail(self, *a, **k):
        return self.add("fail", *a, **k)

    def review(self, *a, **k):
        return self.add("review", *a, **k)

    def skip(self, why: str) -> "Check":
        self.skipped, self.message = True, why
        return self

    @property
    def status(self) -> str:
        if self.skipped:
            return "skip"
        found = {f["status"] for f in self.findings}
        return "fail" if "fail" in found else "review" if "review" in found else "pass"

    @property
    def severity(self) -> str:
        return {"fail": self.fail_severity, "review": "warning"}.get(self.status, "info")

    def as_dict(self) -> dict:
        ordered = sorted(self.findings, key=lambda f: f["status"] != "fail")
        return {
            "id": self.id, "track": self.track, "status": self.status, "severity": self.severity, "message": self.message,
            "measured": self.measured, "expected": self.expected,
            "findings": ordered[:MAX_FINDINGS], "findings_omitted": max(0, len(ordered) - MAX_FINDINGS),
        }


def rounded(x, places: int = 3):
    return round(float(x), places) if x is not None and math.isfinite(x) else None


def clock(s) -> str:
    if s is None:
        return "--:--.---"
    ms = round(abs(s) * 1000)
    return f"{'-' if s < 0 else ''}{ms // 60000:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}"


# ---------------------------------------------------------------- ffmpeg

def run(cmd: list) -> tuple:
    try:
        p = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=TIMEOUT)
    except subprocess.TimeoutExpired:
        raise CannotRun(f"{cmd[0]} did not finish within {TIMEOUT} s")
    except OSError as x:
        raise CannotRun(f"Could not start {cmd[0]}: {x}")
    return p.returncode, p.stdout, p.stderr.decode("utf-8", "replace")


def source(path: Path) -> list:
    """Input options. The MP4 reader is forced and only local files are allowed, so a disguised playlist cannot fetch anything."""
    return ["-protocol_whitelist", "file", "-f", "mov", "-i", "file:" + os.path.abspath(path)]


def error_lines(stderr: str) -> list:
    """Decoder messages without memory addresses or folder names, each once, in order."""
    lines = [re.sub(r"^\[(\S+) @ 0x[0-9a-f]+\]", r"[\1]", re.sub(r"file:/.*/", "", x)).strip() for x in stderr.splitlines()]
    return list(dict.fromkeys(x for x in lines if x))


def as_float(x):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return v if math.isfinite(v) else None


def ratio(text, default=None):
    try:
        a, b = re.split("[:/]", str(text))
        return float(a) / float(b)
    except (ValueError, ZeroDivisionError):
        return default


def probe(path: Path):
    code, out, err = run(["ffprobe", "-v", "error", *source(path), "-show_format", "-show_streams", "-of", "json"])
    try:
        data = json.loads(out)
    except ValueError:
        data = {}
    if code or not data.get("streams"):
        return None, error_lines(err)
    return data, []


def video_frames(path: Path, index: int, logs: bool = False) -> list:
    """Decode every video frame. With logs, on one thread, each frame also carries the decoder errors it caused."""
    extra = ["-threads", "1", "-show_log", "16"] if logs else []
    entries = "frame=best_effort_timestamp_time,duration_time" + (":log=message" if logs else "")
    _, out, _ = run(["ffprobe", "-v", "error", *extra, "-select_streams", str(index), "-show_entries", entries, "-of", "json", *source(path)])
    try:
        frames = json.loads(out).get("frames", [])
    except ValueError:
        return []
    out_frames = []
    for f in frames:
        t = as_float(f.get("best_effort_timestamp_time"))
        if t is not None:
            out_frames.append({"t": t, "d": as_float(f.get("duration_time")), "logs": [x["message"] for x in f.get("logs", []) if "message" in x]})
    return out_frames


def audio_pass(path: Path, index: int, cfg: dict) -> dict:
    """Decode the sound once and read its true timing, silences, loudness and peaks."""
    af = f"ashowinfo,silencedetect=n={cfg['audio']['silence_threshold_db']}dB:d=0.1,ebur128=peak=true"
    _, _, err = run(["ffmpeg", "-hide_banner", "-nostdin", "-v", "info", "-copyts", *source(path), "-map", f"0:{index}", "-af", af, "-f", "null", "-"])
    frames = [(float(t), int(n) / int(r)) for t, r, n in re.findall(r"pts_time:(-?[\d.]+).*? rate:(\d+) nb_samples:(\d+)", err)]
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", err)]
    end = frames[-1][0] + frames[-1][1] if frames else 0.0
    summary = err[err.rfind("Summary:"):] if "Summary:" in err else ""
    loud, peak = re.search(r"I:\s+(-?[\d.]+|-?inf|nan) LUFS", summary), re.search(r"Peak:\s+(-?[\d.]+|-?inf|nan) dBFS", summary)
    peaks = []
    for t, values in re.findall(r" t: ([\d.]+)\s.*?FTPK:\s*(.*?) dBFS", err):
        now = [v for v in map(as_float, values.split()) if v is not None]
        if now:
            peaks.append((float(t), max(now)))
    return {
        "frames": frames, "start": frames[0][0] if frames else None, "end": end if frames else None,
        "silences": [(s, ends[i] if i < len(ends) else end) for i, s in enumerate(starts)],
        "loudness": as_float(loud and loud[1]), "true_peak": as_float(peak and peak[1]), "peaks": peaks,
    }


# ---------------------------------------------------------------- picture and sound checks

def display_size(v: dict) -> tuple:
    """Size as a player shows it: pixel shape first, then the stored rotation."""
    rotation = 0
    for s in v.get("side_data_list", []):
        rotation = int(round(as_float(s.get("rotation")) or 0)) if "rotation" in s else rotation
    rotation = (rotation or int(as_float(v.get("tags", {}).get("rotate")) or 0)) % 360
    w, h = v.get("width", 0), v.get("height", 0)
    sar = ratio(v.get("sample_aspect_ratio"), 1.0) or 1.0
    shown = (round(w * sar), h)
    return (shown[1], shown[0]) if rotation in (90, 270) else shown, rotation, sar


def check_video(cfg: dict, v: dict, frames: list) -> list:
    want = cfg["video"]
    (w, h), rotation, sar = display_size(v)
    c = Check("video.orientation", cfg, f"Shown at {w}x{h}", {"display_width": w, "display_height": h, "stored_width": v.get("width"), "stored_height": v.get("height"), "rotation": rotation, "pixel_shape": rounded(sar, 4)}, {"width": want["width"], "height": want["height"]})
    if (w, h) != (want["width"], want["height"]):
        kind = "landscape" if w > h else "square" if w == h else "portrait"
        c.fail(f"The picture is shown at {w}x{h} ({kind}), not {want['width']}x{want['height']}", "Export at the target size. If the picture only looks sideways, correct the rotation flag")
    if rotation not in (0, 90, 180, 270):
        c.fail(f"The file asks players to turn the picture by {rotation} degrees", "Export again without a rotation flag")
    elif rotation:
        c.review(f"The upright picture depends on a stored {rotation} degree rotation, which some tools ignore", "Export with the pixels already upright")
    if abs(sar - 1) > 1e-3:
        c.review(f"Pixels are not square ({sar:.3f}:1), so the picture is stretched for display", "Export with square pixels (setsar=1)")
    out = [c]

    c = Check("video.codec", cfg, f"Picture is {v.get('codec_name')}", {"codec": v.get("codec_name"), "profile": v.get("profile"), "pixel_format": v.get("pix_fmt")}, {"codec": want["codec"]})
    if v.get("codec_name") != want["codec"]:
        c.fail(f"The picture is {v.get('codec_name')}, not {want['codec']}", "Export again with -c:v libx264 -pix_fmt yuv420p")
    out.append(c)

    c = Check("video.frame_rate", cfg, expected={"fps": want["fps"], "fps_tolerance": want["fps_tolerance"], "frame_interval_tolerance": want["frame_interval_tolerance"]})
    out.append(c)
    t = [f["t"] for f in frames]
    if len(t) < 2 or t[-1] <= t[0]:
        c.message = "Too few frames to measure"
        c.fail(f"Only {len(t)} frame(s) with usable times were decoded", "Export the film again")
        return out
    fps, step = (len(t) - 1) / (t[-1] - t[0]), 1 / want["fps"]
    gaps = [b - a for a, b in zip(t, t[1:])]
    odd = [i for i, g in enumerate(gaps) if abs(g - step) > want["frame_interval_tolerance"]]
    c.message = f"{fps:.3f} frames a second over {len(t)} decoded frames"
    c.measured = {"average_fps": rounded(fps), "declared_fps": rounded(ratio(v.get("r_frame_rate"))), "decoded_frames": len(t), "shortest_interval": rounded(min(gaps), 5), "longest_interval": rounded(max(gaps), 5), "uneven_intervals": len(odd)}
    fix = f"Export at a constant rate: -r {want['fps']:g} -fps_mode cfr"
    if abs(fps - want["fps"]) > want["fps_tolerance"]:
        c.fail(f"The average is {fps:.3f} fps, not {want['fps']:g}", fix, t[0], t[-1])
    runs: list = []
    for i in odd:
        if runs and i == runs[-1][1] + 1:
            runs[-1][1] = i
        else:
            runs.append([i, i])
    for a, b in runs if len(odd) < len(gaps) else []:  # when every interval is off, the average already says so
        c.fail(f"{b - a + 1} uneven frame interval(s), up to {max(gaps[a:b + 1]) * 1000:.1f} ms where {step * 1000:.1f} ms is expected", fix, t[a], t[b + 1])
    return out


def check_decode(cfg: dict, path: Path, v: dict, errors: list, code: int, frames: list, end: float) -> Check:
    c = Check("decode.full", cfg, f"{len(frames)} pictures and all sound decoded without an error", {"decoded_frames": len(frames), "decoder_errors": len(errors)})
    if not errors and not code and frames:
        return c
    c.message = "The file does not decode cleanly"
    fix = "Export or copy the file again, then compare file sizes"
    bad = [f for f in video_frames(path, v["index"], logs=True) if f["logs"]] if errors else []
    for f in bad:
        c.fail("Damaged picture data: " + error_lines("\n".join(f["logs"]))[0][:200], fix, f["t"])
    if not bad:
        declared = as_float(v.get("duration"))
        early = declared is not None and end < declared - cfg["duration"]["tolerance"]
        c.fail(("The picture stops early. " if early else "No single picture could be blamed. ") + "ffmpeg reported: " + ("; ".join(errors[:3])[:300] or f"exit code {code}"), fix, end if early else None)
    return c


def check_duration(cfg: dict, fmt: dict, v: dict, a: dict | None, vspan, sound: dict | None) -> Check:
    want, tol = cfg["duration"], cfg["duration"]["tolerance"]
    start, end = vspan
    length = end - start
    aend = sound["end"] if sound else None
    actual = max(end, aend or end) - min(start, sound["start"] if sound and aend else start)
    declared = {"file": as_float(fmt.get("duration")), "video": as_float(v.get("duration")), "audio": as_float((a or {}).get("duration"))}
    c = Check("duration.actual", cfg, f"{length:.3f} s of picture decoded", {"video": rounded(length), "audio": rounded(aend - sound["start"]) if aend else None, "file": rounded(actual), "declared": {k: rounded(x) for k, x in declared.items()}}, dict(want))
    pairs = [("file", declared["file"], actual, max(end, aend or end)), ("picture", declared["video"], length, end)]
    if aend:
        pairs.append(("sound", declared["audio"], aend - sound["start"], aend))
    for name, said, got, at in pairs:
        if said is not None and abs(said - got) > tol:
            c.fail(f"The {name} is declared as {said:.3f} s but {got:.3f} s could be decoded", "The file may be cut short. Export or copy it again", at)
    if want["expected"] is not None and abs(length - want["expected"]) > tol:
        c.fail(f"The picture lasts {length:.3f} s, not {want['expected']:g} s", "Check the export range", end)
    if want["min"] is not None and length < want["min"] - tol:
        c.fail(f"The picture lasts {length:.3f} s, under the {want['min']:g} s minimum", "Check the export range", end)
    if want["max"] is not None and length > want["max"] + tol:
        c.fail(f"The picture lasts {length:.3f} s, over the {want['max']:g} s maximum", "Trim the film", want["max"], end)
    return c


AUDIO_CHECKS = ("audio.codec", "audio.drift", "audio.silence", "audio.loudness", "audio.true_peak")


def check_audio(cfg: dict, a: dict | None, sound: dict | None, vspan) -> list:
    want = cfg["audio"]
    c = Check("audio.present", cfg, "The file has a sound track", {"streams": 1 if a else 0}, {"required": want["required"]})
    if not a:
        if want["required"]:
            c.message = "No sound track"
            c.fail("The file has no sound track", "Export with sound, or set audio.required to false for a silent master")
        else:
            c.skip("No sound track; the config allows that")
        return [c] + [Check(x, cfg).skip("No sound track") for x in AUDIO_CHECKS]
    out = [c]
    c = Check("audio.codec", cfg, f"Sound is {a.get('codec_name')}", {"codec": a.get("codec_name"), "sample_rate": as_float(a.get("sample_rate")), "channels": a.get("channels")}, {"codec": want["codec"]})
    if a.get("codec_name") != want["codec"]:
        c.fail(f"The sound is {a.get('codec_name')}, not {want['codec']}", "Export again with -c:a aac -b:a 192k")
    out.append(c)
    if not sound or not sound["frames"]:
        out[0].message = "The sound track is empty"
        out[0].fail("No sound could be decoded from the track", "Export the sound again")
        return out + [Check(x, cfg).skip("No sound could be decoded") for x in AUDIO_CHECKS[1:]]

    head, tail = sound["start"] - vspan[0], sound["end"] - vspan[1]
    c = Check("audio.drift", cfg, f"Sound starts {head * 1000:+.0f} ms and ends {tail * 1000:+.0f} ms against the picture", expected={k: want[k] for k in ("max_start_offset", "max_end_offset", "max_timestamp_slip")})
    if abs(head) > want["max_start_offset"]:
        c.fail(f"The sound starts {abs(head):.3f} s {'after' if head > 0 else 'before'} the picture", "Line both tracks up at zero before export", *sorted((vspan[0], sound["start"])))
    if abs(tail) > want["max_end_offset"]:
        c.fail(f"The sound ends {abs(tail):.3f} s {'after' if tail > 0 else 'before'} the picture", "Trim or pad the sound to the picture's length", *sorted((vspan[1], sound["end"])))
    slip = 0.0
    for (t0, d), (t1, _) in zip(sound["frames"], sound["frames"][1:]):
        jump = t1 - (t0 + d)
        if abs(jump) > 0.001:
            slip += jump
        if abs(jump) > want["max_timestamp_slip"]:
            c.fail(f"The sound's clock jumps by {jump:+.3f} s", "Export the sound as one continuous track (-af aresample=async=1)", *sorted((t0 + d, t1)))
    if abs(slip) > want["max_timestamp_slip"] and not any("jumps" in f["message"] for f in c.findings):
        c.fail(f"The sound's clock slips by {slip:+.3f} s in small steps", "Export the sound as one continuous track (-af aresample=async=1)", sound["start"], sound["end"])
    c.measured = {"start_offset": rounded(head), "end_offset": rounded(tail), "drift": rounded(tail - head), "timestamp_slip": rounded(slip)}
    out.append(c)

    length = sound["end"] - sound["start"]
    lengths = [e - s for s, e in sound["silences"]]
    longest, share = max(lengths, default=0.0), sum(lengths) / length if length else 0.0
    c = Check("audio.silence", cfg, f"Longest silence {longest:.2f} s", {"longest": rounded(longest), "share_silent": rounded(share), "silences": len(lengths)}, {k: want[k] for k in ("silence_threshold_db", "silence_review_over", "silence_fail_over", "silent_track_ratio")})
    if share >= want["silent_track_ratio"]:
        c.fail(f"The sound track is silent ({share * 100:.0f}% is under {want['silence_threshold_db']:g} dB)", "Check that the sound was switched on for the export", sound["start"], sound["end"])
    else:
        for (s, e), n in zip(sound["silences"], lengths):
            if n > want["silence_fail_over"]:
                c.fail(f"Silent for {n:.2f} s", "Restore the missing sound, or raise audio.silence_fail_over if it is meant", s, e)
            elif n > want["silence_review_over"]:
                c.review(f"Silent for {n:.2f} s. This may be meant", "Listen here", s, e)
    out.append(c)

    level = sound["loudness"]
    c = Check("audio.loudness", cfg, expected={"min": want["loudness_min"], "max": want["loudness_max"]})
    if level is None or level <= -70:
        c.skip("Nothing loud enough to measure")
    else:
        c.message, c.measured = f"{level:.1f} LUFS integrated", {"integrated_lufs": level}
        if not want["loudness_min"] <= level <= want["loudness_max"]:
            c.fail(f"Integrated loudness is {level:.1f} LUFS, outside {want['loudness_min']:g} to {want['loudness_max']:g}", "Normalise the mix (ffmpeg loudnorm) and export again", sound["start"], sound["end"])
    out.append(c)

    peak = sound["true_peak"]
    c = Check("audio.true_peak", cfg, expected={"max": want["true_peak_max"]})
    if peak is None:
        c.skip("The track is digital silence")
    else:
        c.message, c.measured = f"{peak:.1f} dBTP", {"true_peak_dbtp": peak}
        fix = "Lower the limiter ceiling. AAC can raise peaks, so leave some room"
        spans: list = []
        for t, p in sound["peaks"]:
            if p > want["true_peak_max"]:
                if spans and t - spans[-1][1] < 0.15:
                    spans[-1][1:] = [t, max(p, spans[-1][2])]
                else:
                    spans.append([t - 0.1, t, p])
        for s, e, p in spans:
            c.fail(f"True peak {p:.1f} dBTP, over {want['true_peak_max']:g}", fix, max(0, s), e)
        if peak > want["true_peak_max"] and not spans:
            c.fail(f"True peak {peak:.1f} dBTP, over {want['true_peak_max']:g}", fix)
    out.append(c)
    return out


# ---------------------------------------------------------------- captions

def read_text(path: Path) -> str:
    raw = path.read_bytes()
    text = raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")
    return text.replace("\r\n", "\n").replace("\r", "\n")


def seconds(text: str):
    m = re.fullmatch(r"(\d+):([0-5]?\d):([0-5]?\d)[,.](\d{1,3})", text.strip())
    return int(m[1]) * 3600 + int(m[2]) * 60 + int(m[3]) + int(m[4]) / 10 ** len(m[4]) if m else None


def clean(text) -> str:
    """One line, without control characters that could upset a terminal."""
    return " ".join(re.sub(r"[\x00-\x1f\x7f-\x9f]", " ", str(text)).split())


def cue(n, start, end, text, layer=0, line=None) -> dict:
    return {"n": n, "start": start, "end": end, "text": clean(text), "layer": layer, "line": line}


def parse_srt(text: str) -> tuple:
    cues, problems, line = [], [], 1
    for block in re.split(r"(\n[ \t]*\n+)", text):
        rows, at = block.split("\n"), line
        line += block.count("\n")
        if not block.strip():
            continue
        k = next((i for i, r in enumerate(rows) if "-->" in r), None)
        if k is None:
            problems.append((at, "text with no time line above it (a blank line inside a caption does this)"))
            continue
        times = rows[k].split("-->")
        start, end = seconds(times[0]), seconds((times[1].split() or [""])[0]) if len(times) == 2 else None
        if start is None or end is None:
            problems.append((at + k, f'unreadable time "{rows[k].strip()[:60]}"'))
            continue
        if any("-->" in r for r in rows[k + 1:]):
            problems.append((at + k, "two captions run together without a blank line"))
        words = re.sub(r"</?[a-zA-Z][^>]*>|\{[^}]*\}", "", " ".join(rows[k + 1:]))
        if not words.strip():
            problems.append((at + k, "a caption with no words"))
        cues.append(cue(len(cues) + 1, start, end, words, line=at + k))
    return cues, problems


def ass_words(text: str) -> str:
    """Spoken words of an ASS line: no override tags, no vector drawings."""
    out, drawing = [], False
    for part in re.split(r"(\{[^}]*\})", text):
        if part.startswith("{"):
            for p in re.findall(r"\\p(\d+)", part):
                drawing = p != "0"
        elif not drawing:
            out.append(re.sub(r"\\[Nnh]", " ", part))
    return "".join(out)


def parse_ass(text: str) -> tuple:
    cues, problems, section = [], [], ""
    fields = ["layer", "start", "end", "style", "name", "marginl", "marginr", "marginv", "effect", "text"]
    for n, row in enumerate(text.split("\n"), 1):
        row = row.strip()
        if row.startswith("["):
            section = row.lower()
        elif section == "[events]" and row.lower().startswith("format:"):
            fields = [f.strip().lower() for f in row[7:].split(",")]
        elif section == "[events]" and row.lower().startswith("dialogue:"):
            d = dict(zip(fields, row[9:].strip().split(",", len(fields) - 1)))
            start, end = seconds(d.get("start", "")), seconds(d.get("end", ""))
            if start is None or end is None or "text" not in d:
                problems.append((n, f'unreadable event "{row[:60]}"'))
                continue
            words = ass_words(d["text"])
            if words.strip():  # drawings and empty events carry no caption
                cues.append(cue(len(cues) + 1, start, end, words, int(d["layer"]) if d.get("layer", "").strip().isdigit() else 0, n))
    return cues, problems


def named(c: dict) -> str:
    return f'caption {c["n"]} "{c["text"][:40]}{"..." if len(c["text"]) > 40 else ""}"'


CAPTION_CHECKS = ("captions.order", "captions.bounds", "captions.gaps", "captions.speed")


def check_captions(cfg: dict, track: str, path: Path, vspan) -> tuple:
    want = cfg["captions"]
    c = Check("captions.parse", cfg, track=track)
    try:
        cues, problems = (parse_srt if track == "srt" else parse_ass)(read_text(path))
    except UnicodeError:
        cues, problems = [], [(None, "it is not UTF-8 text")]
    for line, what in problems:
        c.fail(f"{'Line ' + str(line) + ': ' if line else ''}{what}", f"Correct the {track.upper()} file and save it as UTF-8")
    if not cues and not problems:
        c.fail("No captions in the file", f"Export the {track.upper()} file again")
    c.message, c.measured = f"{len(cues)} captions read", {"captions": len(cues), "problems": len(problems)}
    out = [c]
    if not cues:
        return out + [Check(x, cfg, track=track).skip("No captions could be read") for x in CAPTION_CHECKS], []

    tol = want["overlap_tolerance"]
    c = Check("captions.order", cfg, "Captions run in order without overlap", expected={"overlap_tolerance": tol}, track=track)
    overlaps = 0
    for x in cues:
        if x["end"] <= x["start"]:
            c.fail(f"{named(x)} ends before it starts", "Correct its times", x["start"], x["end"])
    if track == "srt":  # ASS events may be stored in any order
        for p, x in zip(cues, cues[1:]):
            if x["start"] < p["start"]:
                c.fail(f"{named(x)} starts before the caption above it", "Sort the captions by start time", x["start"], x["end"])
    ordered = sorted((x for x in cues if x["end"] > x["start"]), key=lambda x: (x["start"], x["end"]))
    latest: dict = {}  # the caption that lasts longest so far, by ASS layer
    for x in ordered:
        for layer, p in latest.items():
            over = min(p["end"], x["end"]) - x["start"]
            if over <= tol:
                continue
            if layer == x["layer"]:
                overlaps += 1
                c.fail(f"{named(x)} overlaps {named(p)} by {over:.3f} s", "End the first caption where the next one starts", x["start"], x["start"] + over)
            elif p["text"] != x["text"]:
                overlaps += 1
                c.review(f"{named(x)} shares {over:.3f} s with {named(p)} on another ASS layer", "Check that both are meant to show", x["start"], x["start"] + over)
        if x["layer"] not in latest or x["end"] > latest[x["layer"]]["end"]:
            latest[x["layer"]] = x
    c.measured = {"overlaps": overlaps}
    if c.findings:
        c.message = f"{len(c.findings)} ordering problem(s)"
    out.append(c)

    tol = want["bounds_tolerance"]
    first, last = min(x["start"] for x in cues), max(x["end"] for x in cues)
    c = Check("captions.bounds", cfg, f"Captions run from {first:.2f} to {last:.2f} s of {vspan[1]:.2f} s", {"first": rounded(first), "last": rounded(last), "video_end": rounded(vspan[1])}, {"bounds_tolerance": tol}, track)
    for x in cues:
        if x["end"] > vspan[1] + tol:
            c.fail(f"{named(x)} {'starts' if x['start'] >= vspan[1] else 'runs'} past the end of the picture", "Shorten it, or check that this caption file belongs to this film", x["start"], x["end"])
        elif x["start"] < vspan[0] - tol:
            c.fail(f"{named(x)} starts before the picture", "Move its start", x["start"], x["end"])
    out.append(c)

    c = Check("captions.gaps", cfg, expected={k: want[k] for k in ("gap_review_over", "flicker_gap_under")}, track=track)
    longest, at = 0.0, vspan[0]
    for x in ordered + [None]:
        start = x["start"] if x else vspan[1]
        gap = start - at
        longest = max(longest, gap)
        if gap > want["gap_review_over"]:
            c.review(f"No caption for {gap:.2f} s. This may be meant", "Check that no speech is missing here", at, start)
        elif x and at > vspan[0] and want["overlap_tolerance"] < gap < want["flicker_gap_under"]:
            c.fail(f"The caption blinks off for {gap * 1000:.0f} ms", "Close the gap", at, start)
        at = max(at, x["end"]) if x else at
    c.message, c.measured = f"Longest stretch without a caption {longest:.2f} s", {"longest": rounded(longest)}
    out.append(c)

    c = Check("captions.speed", cfg, expected={k: want[k] for k in ("max_words_per_second", "max_chars_per_second", "min_duration")}, track=track)
    shown: list = []  # word-by-word highlighting repeats the same text, so join those before timing them
    for x in ordered:
        if shown and shown[-1]["text"] == x["text"] and x["start"] - shown[-1]["end"] <= 0.05:
            shown[-1]["end"] = max(shown[-1]["end"], x["end"])
        else:
            shown.append(dict(x))
    top_w = top_c = 0.0
    shortest = min((x["end"] - x["start"] for x in shown), default=0.0)
    for x in shown:
        d = x["end"] - x["start"]
        wps, cps = len(x["text"].split()) / d, len(x["text"]) / d
        top_w, top_c = max(top_w, wps), max(top_c, cps)
        why = [w for bad, w in ((wps > want["max_words_per_second"] + 1e-6, f"{wps:.1f} words a second"), (cps > want["max_chars_per_second"] + 1e-6, f"{cps:.1f} characters a second"), (d < want["min_duration"] - 1e-6, f"on screen for only {d:.2f} s")) if bad]
        if why:
            c.fail(f"{named(x)}: {', '.join(why)}", "Hold it longer, use fewer words or split it", x["start"], x["end"])
    c.message = f"Fastest caption {top_w:.1f} words and {top_c:.1f} characters a second"
    c.measured = {"max_words_per_second": rounded(top_w, 2), "max_chars_per_second": rounded(top_c, 1), "shortest": rounded(shortest)}
    out.append(c)
    return out, cues


# ---------------------------------------------------------------- layout

def parse_boxes(text: str, cfg: dict) -> dict:
    """Read caption rectangles, either our own format or the Studio's stills report ([{t, boxes}])."""
    data = json.loads(text)
    w, h = cfg["video"]["width"], cfg["video"]["height"]

    def rect(b, start, end, name, sx=1.0, sy=1.0):
        if not isinstance(b, dict) or not all(number(b.get(k)) for k in "xywh") or b["w"] <= 0 or b["h"] <= 0:
            raise ValueError(f"{name}: needs numbers x, y, w and h, with w and h above zero")
        if not number(start) or not number(end) or end < start:
            raise ValueError(f"{name}: needs a start and an end in seconds, in that order")
        return {"start": start, "end": end, "text": clean(b.get("text", "")), "left": b["x"] * sx, "top": b["y"] * sy, "right": (b["x"] + b["w"]) * sx, "bottom": (b["y"] + b["h"]) * sy}

    if isinstance(data, list):  # content-studio/tools/stills.mjs: caption boxes are named "CAPTION ..."
        out = {"format": "studio-stills", "method": "measured", "sampled": True, "captions": [], "elements": []}
        for i, s in enumerate(data):
            if not isinstance(s, dict) or not number(s.get("t")) or not isinstance(s.get("boxes"), list):
                raise ValueError(f"sample {i + 1}: needs t and boxes")
            for b in s["boxes"]:
                r = rect(b, s.get("t"), s.get("t"), f"sample {i + 1}")
                is_caption = r["text"].startswith("CAPTION ")
                r["text"] = r["text"][8:] if is_caption else r["text"]
                out["captions" if is_caption else "elements"].append(r)
        out["samples"] = sorted({s["t"] for s in data})
        return out
    if not isinstance(data, dict) or data.get("schema") != BOXES_SCHEMA:
        raise ValueError(f'"schema" must be "{BOXES_SCHEMA}"')
    canvas = data.get("canvas")
    if not isinstance(canvas, dict) or not all(number(canvas.get(k)) and canvas[k] > 0 for k in ("width", "height")):
        raise ValueError("canvas needs a width and a height")
    if abs(canvas["width"] / canvas["height"] - w / h) > 0.002:
        raise ValueError(f'canvas {canvas["width"]}x{canvas["height"]} is not the shape of a {w}x{h} frame')
    if data.get("method") not in ("measured", "estimated"):
        raise ValueError('"method" must be "measured" or "estimated"')
    out = {"format": BOXES_SCHEMA, "method": data["method"], "sampled": False, "samples": []}
    for kind in ("captions", "elements"):
        rows = data.get(kind, [])
        if not isinstance(rows, list):
            raise ValueError(f"{kind} must be a list")
        out[kind] = [rect(b, b.get("start") if isinstance(b, dict) else None, b.get("end") if isinstance(b, dict) else None, f"{kind} {i + 1}", w / canvas["width"], h / canvas["height"]) for i, b in enumerate(rows)]
    return out


def together(a: dict, b: dict):
    """The time two rectangles share, or None. A sampled rectangle lasts for a single moment."""
    s, e = max(a["start"], b["start"]), min(a["end"], b["end"])
    return (s, e) if e > s or (e == s and (a["start"] == a["end"] or b["start"] == b["end"])) else None


def label(b: dict, kind: str) -> str:
    return f'{kind} "{b["text"][:40]}"' if b["text"] else kind


def place(b: dict) -> str:
    return f'x {b["left"]:.0f} to {b["right"]:.0f}, y {b["top"]:.0f} to {b["bottom"]:.0f}'


def escapes(b: dict, area: dict, tol: float) -> list:
    over = {"left": area["left"] - b["left"], "right": b["right"] - area["right"], "top": area["top"] - b["top"], "bottom": b["bottom"] - area["bottom"]}
    return [f"{v:.0f} px past the {k}" for k, v in over.items() if v > tol]


LAYOUT_CHECKS = ("layout.in_frame", "layout.safe_area", "layout.occlusion", "layout.coverage")


def check_layout(cfg: dict, path: Path | None, cues: list, vspan) -> tuple:
    want, frame = cfg["layout"], {"left": 0, "top": 0, "right": cfg["video"]["width"], "bottom": cfg["video"]["height"]}
    data, why = None, "No caption box metadata was given"
    c = Check("layout.data", cfg)
    if path is None:
        c.skip(why)
    else:
        try:
            data = parse_boxes(read_text(path), cfg)
            c.message = f'{len(data["captions"])} caption and {len(data["elements"])} other rectangles read'
            c.measured = {"format": data["format"], "method": data["method"], "captions": len(data["captions"]), "elements": len(data["elements"])}
            if not data["captions"]:
                why, data = "The metadata holds no caption rectangles", None
                c.message = why
        except (ValueError, UnicodeError, TypeError) as x:
            why = "The caption box metadata could not be used"
            c.message = why
            c.fail(f"{why}: {x}", "Correct the metadata; the README describes both accepted formats")
    out = [c]
    look = Check("layout.visual_review", cfg)
    if data is None:
        look.message = "Caption placement was not checked"
        look.review(f"{why}, so nothing here shows where the captions sit in the picture. SRT and ASS files give words and times; they do not prove burnt-in placement", "Look at the contact sheet and the film, or supply measured rectangles with --boxes")
        return out + [Check(x, cfg).skip(why) for x in LAYOUT_CHECKS] + [look], None

    estimated = data["method"] == "estimated"
    captions, elements = data["captions"], data["elements"]

    c = Check("layout.in_frame", cfg, "Every caption rectangle is inside the picture", {"rectangles": len(captions)}, track=None)
    for b in captions:
        past = escapes(b, frame, want["tolerance_px"])
        if past:
            c.fail(f"{label(b, 'Caption')} leaves the picture: {', '.join(past)}", "Move, wrap or shrink the caption", b["start"], b["end"])
    if c.findings:
        c.message = f"{len(c.findings)} caption rectangle(s) leave the picture"
    out.append(c)

    areas = want["safe_areas"]
    guess = any(a["basis"] == "estimate" for a in areas)
    c = Check("layout.safe_area", cfg, "Every caption rectangle is inside the safe area" + (" (the area is an estimate)" if guess else ""), {"rectangles": len(captions)}, {"tolerance_px": want["tolerance_px"], "safe_areas": areas})
    for b in captions:
        for a in areas:
            past = escapes(b, a, want["tolerance_px"])
            if past:
                kind = "estimated safe area" if a["basis"] == "estimate" else "safe area"
                c.fail(f'{label(b, "Caption")} ({place(b)}) leaves the {kind} "{a["name"]}": {", ".join(past)}', "Move, wrap or shrink the caption so app buttons do not cover it", b["start"], b["end"])
    if c.findings:
        c.message = f"{len(c.findings)} caption rectangle(s) could sit under app buttons" + (" (the area is an estimate)" if guess else "")
    out.append(c)

    c = Check("layout.occlusion", cfg, "No caption rectangle meets another one", {"captions": len(captions), "elements": len(elements)}, {"occlusion_tolerance_px": want["occlusion_tolerance_px"]})
    tol = want["occlusion_tolerance_px"]
    others = [(e, "element") for e in elements] + [(b, "caption") for b in captions]
    for i, b in enumerate(captions):
        for e, kind in others[:len(elements) + i]:
            wide, high = min(b["right"], e["right"]) - max(b["left"], e["left"]), min(b["bottom"], e["bottom"]) - max(b["top"], e["top"])
            when = together(b, e) if wide > tol and high > tol else None
            if when:
                c.fail(f"{label(b, 'Caption')} and {label(e, kind)} share {wide:.0f} by {high:.0f} px", "Move one of them, or show them at different times", *when)
    if c.findings:
        c.message = f"{len(c.findings)} collision(s)"
    out.append(c)

    c = Check("layout.coverage", cfg, "Every caption in the caption file has a rectangle", expected={"coverage_tolerance": want["coverage_tolerance"]})
    if not cues:
        c.skip("No SRT or ASS file to compare with")
    else:
        missing = 0
        for x in cues:
            if x["end"] <= x["start"]:
                continue
            hits = sorted((b["start"], b["end"]) for b in captions if b["end"] >= x["start"] and b["start"] <= x["end"])
            if data["sampled"]:
                bare = 0.0 if hits else x["end"] - x["start"]
            else:
                bare, at = 0.0, x["start"]
                for s, e in hits:
                    bare, at = bare + max(0.0, s - at), max(at, e)
                bare += max(0.0, x["end"] - at)
            if bare > want["coverage_tolerance"] + 1e-6:
                missing += 1
                c.review(f"{named(x)} has no rectangle for {bare:.2f} s", "Look at this caption in the film, or measure it", x["start"], x["end"])
        for b in captions:
            if not any(b["end"] >= x["start"] - 0.05 and b["start"] <= x["end"] + 0.05 for x in cues):
                c.review(f"{label(b, 'Caption')} has a rectangle but no matching caption time", "Check that both files belong to this film", b["start"], b["end"])
        late = [b for b in captions if b["end"] > vspan[1] + cfg["captions"]["bounds_tolerance"]]
        if late:
            c.review(f"{len(late)} rectangle(s) run past the end of the picture", "Check that the metadata belongs to this film", late[0]["start"], late[0]["end"])
        c.measured = {"captions": len(cues), "without_rectangle": missing}
        if c.findings:
            c.message = "The rectangles and the caption file do not match everywhere"
    out.append(c)

    if estimated:
        look.message = "The rectangles are estimates"
        look.review("The metadata says its rectangles were estimated, not measured", "Look at the contact sheet and the film")
    else:
        look.skip("Not needed for placement: rectangles were supplied and checked as data. They were not compared with the pixels")
    return out + [look], data


# ---------------------------------------------------------------- contact sheet

def boxes_at(data: dict | None, kind: str, t: float) -> list:
    return [b for b in data[kind] if b["start"] - 1e-6 <= t <= b["end"] + 1e-6] if data else []


def pick_times(cfg: dict, vspan, cues: list, data: dict | None, checks: list) -> list:
    """Moments with a layout problem first, then captions, then an even spread."""
    n, (start, end) = cfg["sheet"]["tiles"], vspan
    last = max(start, end - 0.05)
    trouble = [(f["start"] + f["end"]) / 2 for c in checks if c.id.startswith("layout.") for f in c.findings if f["start"] is not None]
    spoken = [(x["start"] + x["end"]) / 2 for x in (cues or (data or {}).get("captions", []))]
    even = [start + (end - start) * (i + 0.5) / n for i in range(n)]
    picked: list = []
    for group in (trouble, spoken, even):
        room = n - len(picked)
        group = sorted({round(t, 3) for t in group if start <= t <= last})
        if len(group) > room > 0:
            group = [group[int((i + 0.5) * len(group) / room)] for i in range(room)]
        for t in group:
            if data and data["sampled"]:
                near = min(data["samples"], key=lambda s: abs(s - t))
                t = near if abs(near - t) <= 0.5 and start <= near <= last else t
            if len(picked) < n and all(abs(t - p) > 0.05 for p in picked):
                picked.append(t)
    return sorted(picked)


def make_sheet(cfg: dict, path: Path, vspan, cues: list, data: dict | None, checks: list, dest: Path) -> list:
    """Stills with the guides drawn on top. Returns the time of each tile, left to right, top to bottom."""
    W, H = int(cfg["video"]["width"]), int(cfg["video"]["height"])
    tw, th = 270, max(2, round(270 * H / W / 2) * 2)
    areas = cfg["layout"]["safe_areas"]

    def outline(b, color, thick):
        x, y = max(0, round(b["left"])), max(0, round(b["top"]))
        w, h = min(W, round(b["right"])) - x, min(H, round(b["bottom"])) - y
        return [f"drawbox=x={x}:y={y}:w={w}:h={h}:color={color}:t={thick}"] if w > 0 and h > 0 else []

    def still(job) -> bool:
        i, t, words = job
        vf = ["scale=trunc(iw*sar/2)*2:ih", "setsar=1", f"scale={W}:{H}:force_original_aspect_ratio=decrease", f"pad={W}:{H}:-1:-1:color=gray", "format=yuv444p"]
        for a in areas:
            vf += outline({"left": 0, "right": W, "top": 0, "bottom": a["top"]}, "red@0.18", "fill")
            vf += outline({"left": 0, "right": W, "top": a["bottom"], "bottom": H}, "red@0.18", "fill")
            vf += outline({"left": 0, "right": a["left"], "top": a["top"], "bottom": a["bottom"]}, "red@0.18", "fill")
            vf += outline({"left": a["right"], "right": W, "top": a["top"], "bottom": a["bottom"]}, "red@0.18", "fill")
            vf += outline(a, "cyan", 6)
        for b in boxes_at(data, "elements", t):
            vf += outline(b, "magenta", 8)
        for b in boxes_at(data, "captions", t):
            bad = any(escapes(b, a, cfg["layout"]["tolerance_px"]) for a in areas)
            vf += outline(b, "red" if bad else "yellow", 8)
        vf.append(f"scale={tw}:{th}")
        if words:
            vf.append(f"drawtext=text='{t:.2f} s':expansion=none:x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=5")
        png = tmp / f"{i:03d}.png"
        code, _, _ = run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{t - offset:.3f}", *source(path), "-map", f"0:{index}", "-vf", ",".join(vf), "-frames:v", "1", "-update", "1", str(png)])
        return code == 0 and png.exists()

    index, offset = vspan[2], vspan[3]
    times = pick_times(cfg, vspan[:2], cues, data, checks)
    with tempfile.TemporaryDirectory(prefix="short-qa-") as folder, ThreadPoolExecutor(4) as pool:
        tmp, done, words = Path(folder), [], True
        for words in (True, False):  # some ffmpeg builds have no drawtext; the times are in the report too
            done = [t for t, ok in zip(times, pool.map(still, [(i, t, words) for i, t in enumerate(times)])) if ok]
            if done:
                break
        if not done:
            raise RuntimeError("no still could be made")
        for i, p in enumerate(sorted(tmp.glob("*.png"))):  # close any holes in the numbering
            p.rename(tmp / f"tile-{i:03d}.png")
        cols = min(cfg["sheet"]["columns"], len(done))
        vf = f"tile={cols}x{math.ceil(len(done) / cols)}:padding=8:margin=8:color=0x202020"
        if words and cols > 1:
            guess = "ESTIMATED safe area" if any(a["basis"] == "estimate" for a in areas) else "safe area"
            vf += f",pad=iw:ih+30:0:0:color=0x202020,drawtext=text='PRIVATE. Cyan - {guess}. Yellow - caption. Red - caption outside. Magenta - other element.':expansion=none:x=10:y=h-26:fontsize={18 if cols > 2 else 14}:fontcolor=white"
        code, out, err = run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(tmp / "tile-%03d.png"), "-vf", vf, "-frames:v", "1", "-q:v", "3", "-f", "mjpeg", "-"])
        if code or not out:
            raise RuntimeError("; ".join(error_lines(err)[:2]) or "the sheet was empty")
        write_private(dest, out)
    return [rounded(t) for t in done]


# ---------------------------------------------------------------- reports

def write_private(dest: Path, data: bytes) -> None:
    """Write beside the destination, readable by the owner only, then swap it in. A link at the destination is replaced, never followed."""
    fd, tmp = tempfile.mkstemp(prefix=".short-qa-", dir=dest.parent)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, dest)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def plan_outputs(folder: Path, inputs: list, force: bool) -> dict:
    """Work out every destination before any work starts, and refuse one that is an input under any name or link."""
    if os.path.lexists(folder) and not folder.is_dir():
        raise CannotRun(f'"{folder}" is a file, not a folder. Nothing was written')
    out = {k: folder / name for k, name in OUTPUTS.items()}
    for dest in out.values():
        for i in inputs:
            same = os.path.realpath(dest) == os.path.realpath(i) or (dest.exists() and os.path.samefile(dest, i))
            if same:
                raise CannotRun(f'The report "{dest}" would overwrite the input "{i}". Choose another --out folder. Nothing was written')
        if dest.is_dir():
            raise CannotRun(f'"{dest}" is a folder. Nothing was written')
        if os.path.lexists(dest) and not force:
            raise CannotRun(f'"{dest}" already exists. Add --force to replace an earlier report. Nothing was written')
    return out


def text_report(r: dict) -> str:
    s = r["summary"]
    head = {"fail": "FAIL", "needs_person": "NO HARD FAILURE, BUT A PERSON MUST LOOK", "pass": "PASS"}[r["verdict"]]
    out = ["SHORT QA REPORT", "", f"File     {r['inputs']['video']['name']}", f"Verdict  {head}", f"Checks   {s['fail']} failed ({s['hard_failures']} hard), {s['review']} need a person, {s['skip']} skipped, {s['pass']} passed"]
    for status, title in (("fail", "FAILED"), ("review", "NEEDS A PERSON"), ("skip", "SKIPPED (not checked)"), ("pass", "PASSED")):
        rows = [c for c in r["checks"] if c["status"] == status]
        if not rows:
            continue
        out += ["", title]
        for c in rows:
            name = c["id"] + (f" [{c['track']}]" if c["track"] else "")
            out.append(f"  {name}{' (' + c['severity'] + ')' if status in ('fail', 'review') else ''}: {c['message']}")
            for f in c["findings"]:
                when = "no time" if f["start"] is None else clock(f["start"]) + (f" to {clock(f['end'])}" if f["end"] != f["start"] else "")
                out.append(f"    {when}  {'[' + f['severity'] + '] ' if f['status'] == 'fail' else '[look] '}{f['message']}")
                if f["fix"]:
                    out.append(f"      {'Possible fix' if f['status'] == 'fail' else 'Next step'}: {f['fix']}")
            if c["findings_omitted"]:
                out.append(f"    and {c['findings_omitted']} more")
    out += ["", "SAFE AREAS USED"]
    for a in r["config"]["layout"]["safe_areas"]:
        out.append(f"  {a['name']}: x {a['left']:g} to {a['right']:g}, y {a['top']:g} to {a['bottom']:g} ({a['basis'].upper()}; {a['source']})")
    if r["contact_sheet"]:
        out += ["", "CONTACT SHEET (private: it holds frames of the film)", f"  {r['contact_sheet']['file']}, tiles at {', '.join(clock(t) for t in r['contact_sheet']['tiles'])}"]
    out += ["", "NOT COVERED"] + [f"  - {x}" for x in r["not_covered"]]
    return "\n".join(out) + "\n"


NOT_COVERED = [
    "Burnt-in captions are never read from the picture. Rectangles are checked as supplied",
    "Drift compares track timing. It cannot hear or see lip-sync",
    "Meaning, spelling, facts, rights and how the film looks or sounds",
    "Black, frozen or repeated pictures",
    "How any app crops, covers or re-encodes the film",
]


# ---------------------------------------------------------------- the whole run

def inspect(args, cfg: dict, dest: dict) -> dict:
    files = {k: getattr(args, k) for k in ("video", "srt", "ass", "boxes", "config") if getattr(args, k)}
    data, errors = probe(args.video)
    streams = (data or {}).get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video" and not s.get("disposition", {}).get("attached_pic")), None)
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)
    checks, sheet, cues, boxes = [], None, [], None

    frames: list = []
    if v:
        with ThreadPoolExecutor(3) as pool:
            maps = ["-map", f"0:{v['index']}"] + (["-map", f"0:{a['index']}"] if a else [])
            full = pool.submit(run, ["ffmpeg", "-nostdin", "-v", "error", *source(args.video), *maps, "-f", "null", "-"])
            got = pool.submit(video_frames, args.video, v["index"])
            heard = pool.submit(audio_pass, args.video, a["index"], cfg) if a else None
            (code, _, err), frames, sound = full.result(), got.result(), heard.result() if heard else None

    opened = Check("file.open", cfg, "Opened as MP4", {"streams": [s.get("codec_name") or s.get("codec_type") for s in streams]})
    checks.append(opened)
    for kind in ("video", "audio"):
        n = sum(s.get("codec_type") == kind and not s.get("disposition", {}).get("attached_pic") for s in streams)
        if n > 1:
            opened.review(f"There are {n} {kind} tracks. Only the first was checked", "Export with one of each")
    if not v or not frames:
        what = "no video track" if data and not v else "no picture that can be decoded" if data else "; ".join(errors[:2]) or "it is not an MP4"
        opened.message = "The film cannot be read"
        opened.fail(f"The film cannot be read: {what}", "Export or copy the file again. A missing \"moov atom\" means the export or copy stopped early")
        done = {"file.open"} | {x for x in cfg["severity"] if x.startswith("captions.")}
        checks += [Check(x, cfg).skip("The film cannot be read") for x in cfg["severity"] if x not in done]
        for track in [t for t in ("srt", "ass") if getattr(args, t)] or [None]:
            checks += [Check(x, cfg, track=track).skip("The film cannot be read") for x in ("captions.parse",) + CAPTION_CHECKS]
    else:
        step = frames[-1]["d"] or 1 / cfg["video"]["fps"]
        vspan = (frames[0]["t"], frames[-1]["t"] + step)
        checks.append(check_decode(cfg, args.video, v, error_lines(err), code, frames, vspan[1]))
        checks.append(check_duration(cfg, data["format"], v, a, vspan, sound))
        checks += check_video(cfg, v, frames) + check_audio(cfg, a, sound, vspan)
        for track in ("srt", "ass"):
            if getattr(args, track):
                got_checks, got_cues = check_captions(cfg, track, getattr(args, track), vspan)
                checks += got_checks
                cues = cues or got_cues
        if not (args.srt or args.ass):
            checks += [Check(x, cfg).skip("No SRT or ASS file was given") for x in ("captions.parse",) + CAPTION_CHECKS]
        more, boxes = check_layout(cfg, args.boxes, cues, vspan)
        checks += more
        c = Check("sheet.created", cfg, "Contact sheet written; nobody has looked at it yet")
        checks.append(c)
        if args.no_sheet:
            c.skip("Switched off with --no-sheet")
        else:
            try:
                offset = as_float(data["format"].get("start_time")) or 0.0
                tiles = make_sheet(cfg, args.video, (*vspan, v["index"], offset), cues, boxes, checks, dest["sheet"])
                sheet = {"file": dest["sheet"].name, "tiles": tiles, "private": True}
            except RuntimeError as x:
                c.message = "No contact sheet"
                c.fail(f"The contact sheet could not be made: {x}", "Look at the film itself")

    rows = [c.as_dict() for c in checks]
    count = {s: sum(c["status"] == s for c in rows) for s in ("pass", "fail", "skip", "review")}
    count["hard_failures"] = sum(c["status"] == "fail" and c["severity"] == "error" for c in rows)
    verdict = "fail" if count["hard_failures"] else "needs_person" if count["fail"] or count["review"] else "pass"
    version = run(["ffmpeg", "-version"])[1].decode("utf-8", "replace").split("\n")[0].split(" Copyright")[0]
    return {
        "schema": REPORT_SCHEMA, "verdict": verdict, "summary": count,
        "inputs": {k: {"name": p.name, "bytes": p.stat().st_size, "sha256": sha256(p)} for k, p in files.items()},
        "checks": rows, "contact_sheet": sheet, "config": cfg, "not_covered": NOT_COVERED, "tools": {"ffmpeg": version},
    }


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for part in iter(lambda: f.read(1 << 20), b""):
            h.update(part)
    return h.hexdigest()


def options(argv) -> argparse.Namespace:
    p = argparse.ArgumentParser(prog="short_qa.py", description="Offline checks for a finished vertical short.", epilog="Exit codes: 0 no hard failure, 1 hard failure, 2 could not run, 3 a person must look (only with --strict).")
    p.add_argument("video", type=Path, nargs="?", help="the finished MP4")
    p.add_argument("--srt", type=Path, help="caption words and times")
    p.add_argument("--ass", type=Path, help="styled captions; only words, times and layers are read")
    p.add_argument("--boxes", type=Path, help="caption rectangles as JSON")
    p.add_argument("--config", type=Path, help="JSON settings laid over the defaults")
    p.add_argument("--expect-duration", type=float, metavar="S", help="the length the picture should have")
    p.add_argument("--out", type=Path, help="report folder (default: out/<film name> beside this tool, which Git ignores)")
    p.add_argument("--format", choices=("text", "json"), default="text", help="what to print; both files are always written")
    p.add_argument("--no-sheet", action="store_true", help="do not make the contact sheet")
    p.add_argument("--force", action="store_true", help="replace an earlier report; never an input")
    p.add_argument("--strict", action="store_true", help="exit 3 when a person must still look")
    p.add_argument("--print-config", action="store_true", help="print the default settings and stop")
    args = p.parse_args(argv)
    if not args.video and not args.print_config:
        p.error("give the MP4 to check")
    return args


def main(argv=None) -> int:
    args = options(argv)
    if args.print_config:
        print(json.dumps(DEFAULTS, indent=2))
        return 0
    try:
        for tool in ("ffmpeg", "ffprobe"):
            if not shutil.which(tool):
                raise CannotRun(f"{tool} is not installed or not on the PATH")
        inputs = [p for p in (args.video, args.srt, args.ass, args.boxes, args.config) if p]
        for p in inputs:
            if not p.is_file():
                raise CannotRun(f'"{p}" is not a file')
        user = {}
        if args.config:
            try:
                user = json.loads(read_text(args.config))
            except ValueError as x:
                raise CannotRun(f"The config is not valid JSON: {x}")
        cfg = merge_config(user)
        if args.expect_duration is not None:
            if not number(args.expect_duration) or args.expect_duration <= 0:
                raise CannotRun("--expect-duration must be above zero")
            cfg["duration"]["expected"] = args.expect_duration
        folder = args.out or Path(__file__).resolve().parent / "out" / args.video.stem
        dest = plan_outputs(folder, inputs, args.force)
        folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        if args.force and dest["sheet"].exists():
            dest["sheet"].unlink()  # an old sheet must not sit beside a new report
        report = inspect(args, cfg, dest)
        as_json, as_text = json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False) + "\n", text_report(report)
        write_private(dest["json"], as_json.encode())
        write_private(dest["text"], as_text.encode())
    except (CannotRun, OSError) as x:
        print(f"short-qa could not run: {x}", file=sys.stderr)
        if args.format == "json":
            print(json.dumps({"schema": REPORT_SCHEMA, "verdict": "error", "error": str(x)}))
        return 2
    sys.stdout.write(as_json if args.format == "json" else as_text)
    print(f"Written to {folder}", file=sys.stderr)
    return 1 if report["verdict"] == "fail" else 3 if args.strict and report["verdict"] == "needs_person" else 0


if __name__ == "__main__":
    sys.exit(main())
