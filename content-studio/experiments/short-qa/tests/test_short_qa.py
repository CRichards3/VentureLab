"""python3 -m unittest discover -s tests      Makes its own films in a temporary folder; needs ffmpeg and ffprobe."""
import contextlib
import hashlib
import io
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
import unittest.mock
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
import make_fixtures  # noqa: E402
import short_qa as qa  # noqa: E402

TOOL = HERE.parent / "short_qa.py"
CHECK_IDS = set(qa.DEFAULTS["severity"])


def cli(*args):
    p = subprocess.run([sys.executable, str(TOOL), *map(str, args)], capture_output=True, text=True, timeout=300)
    return p.returncode, p.stdout, p.stderr


def digest(folder):
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.iterdir()) if p.is_file()}


# name: (film, extra options). Each runs once, in parallel, before the tests look at the reports.
RUNS = {
    "good": ("good", ["--srt", "good.srt", "--ass", "good.ass", "--boxes", "good.boxes.json", "--expect-duration", 6]),
    "bare": ("good", []),
    "srt-only": ("good", ["--srt", "good.srt"]),
    "srt-only-strict": ("good", ["--srt", "good.srt", "--strict", "--no-sheet"]),
    "no-audio": ("no-audio", ["--srt", "good.srt"]),
    "no-audio-allowed": ("no-audio", ["--config", "silent-ok.json", "--no-sheet"]),
    "wrong-format": ("wrong-format", []),
    "late-and-loud": ("late-and-loud", ["--no-sheet"]),
    "quiet-hole": ("quiet-hole", ["--no-sheet"]),
    "quiet-hole-tight": ("quiet-hole", ["--config", "tight-silence.json", "--no-sheet"]),
    "silent-track": ("silent-track", ["--no-sheet"]),
    "short-sound": ("short-sound", ["--no-sheet"]),
    "dropped-frames": ("dropped-frames", ["--no-sheet"]),
    "ntsc": ("ntsc", ["--no-sheet"]),
    "ntsc-allowed": ("ntsc", ["--config", "ntsc-ok.json", "--no-sheet"]),
    "sideways": ("sideways", ["--no-sheet"]),
    "rotated": ("rotated", []),
    "truncated": ("truncated", ["--srt", "good.srt"]),
    "damaged": ("damaged", ["--no-sheet"]),
    "headless": ("headless", ["--srt", "good.srt", "--boxes", "good.boxes.json"]),
    "not-mp4": ("playlist", []),
    "wrong-length": ("good", ["--expect-duration", 7, "--no-sheet"]),
    **{f"srt-{n}": ("good", ["--srt", f"{n}.srt", "--no-sheet"]) for n in ("overlap", "disorder", "late", "sparse", "fast", "broken")},
    "ass-overlap": ("good", ["--ass", "overlap.ass", "--no-sheet"]),
    **{f"box-{n}": ("good", ["--srt", "good.srt", "--boxes", f"{n}.boxes.json"] + ([] if n == "under-buttons" else ["--no-sheet"])) for n in ("under-buttons", "off-frame", "estimated", "covered", "partial", "studio", "studio-covered", "bad")},
    "box-soft": ("good", ["--srt", "good.srt", "--boxes", "under-buttons.boxes.json", "--config", "soft-zone.json", "--no-sheet"]),
}


class Films(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(prefix="short-qa-tests-")
        cls.addClassCleanup(cls.tmp.cleanup)
        cls.root = Path(cls.tmp.name)
        cls.fx = make_fixtures.make(cls.root / "fixtures")
        put = lambda name, data: (cls.fx / name).write_text(data if isinstance(data, str) else json.dumps(data))
        put("silent-ok.json", {"audio": {"required": False}})
        put("tight-silence.json", {"audio": {"silence_fail_over": 2.0}})
        put("ntsc-ok.json", {"video": {"fps": 29.97}})
        put("soft-zone.json", {"severity": {"layout.safe_area": "warning"}, "layout": {"safe_areas": [{"left": 80, "top": 270, "right": 940, "bottom": 1480, "basis": "confirmed", "source": "test"}]}})
        put("bad.boxes.json", {"schema": "short-qa/boxes@1", "canvas": {"width": 1080, "height": 1920}, "method": "measured", "captions": [{"start": 0, "end": 1, "x": 1, "y": 1, "w": "wide", "h": 5}]})
        put("playlist.mp4", "#EXTM3U\n#EXTINF:1,\nhttp://127.0.0.1:9/a.ts\n")
        cls.before = digest(cls.fx)

        def go(item):
            name, (film, extra) = item
            args = [cls.fx / a if isinstance(a, str) and not a.startswith("--") else a for a in extra]
            return name, cli(cls.fx / f"{film}.mp4", *args, "--out", cls.root / "reports" / name, "--format", "json")

        with ThreadPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as pool:
            cls.done = dict(pool.map(go, RUNS.items()))

    def report(self, name, code):
        rc, out, err = self.done[name]
        self.assertEqual(rc, code, f"{name}: {err}\n{out[-1500:]}")
        r = json.loads(out)
        self.assertEqual(r, json.loads((self.root / "reports" / name / "report.json").read_text()))
        return r

    def status(self, r, cid, track=None):
        return self.one(r, cid, track)["status"]

    def one(self, r, cid, track=None):
        rows = [c for c in r["checks"] if c["id"] == cid and (track is None or c["track"] == track)]
        self.assertEqual(len(rows), 1, f"{cid}: {rows}")
        return rows[0]

    def failed(self, r):
        return {c["id"] for c in r["checks"] if c["status"] == "fail"}

    def test_every_report_is_complete_json_and_text(self):
        for name in RUNS:
            r = json.loads(self.done[name][1])
            with self.subTest(name):
                self.assertEqual(r["schema"], "short-qa/report@1")
                self.assertEqual({c["id"] for c in r["checks"]}, CHECK_IDS)  # nothing is dropped silently
                self.assertEqual(sum(r["summary"][k] for k in ("pass", "fail", "skip", "review")), len(r["checks"]))
                self.assertEqual(self.done[name][0] == 1, r["summary"]["hard_failures"] > 0)
                for c in r["checks"]:
                    self.assertIn(c["status"], ("pass", "fail", "skip", "review"))
                    self.assertIn(c["severity"], ("error", "warning", "info"))
                    self.assertEqual(c["status"] in ("fail", "review"), bool(c["findings"]))
                    for f in c["findings"]:
                        self.assertTrue(f["fix"] and f["message"])
                text = (self.root / "reports" / name / "report.txt").read_text()
                self.assertTrue(text.startswith("SHORT QA REPORT"))
                self.assertNotIn(str(self.root), text + json.dumps(r))  # no private folder names

    def test_inputs_are_never_changed(self):
        self.assertEqual(self.before, digest(self.fx))

    def test_good_film_passes_and_brief_silence_is_fine(self):
        r = self.report("good", 0)
        self.assertEqual(r["verdict"], "pass")
        self.assertEqual(self.failed(r), set())
        quiet = self.one(r, "audio.silence")
        self.assertEqual(quiet["status"], "pass")
        self.assertAlmostEqual(quiet["measured"]["longest"], 0.6, delta=0.05)
        self.assertEqual(self.one(r, "duration.actual")["measured"]["video"], 6.0)
        self.assertEqual(self.one(r, "video.frame_rate")["measured"]["decoded_frames"], 180)
        self.assertIn("not compared with the pixels", self.one(r, "layout.visual_review")["message"])

    def test_default_zone_is_labelled_an_estimate(self):
        r = self.report("good", 0)
        self.assertEqual(r["config"]["layout"]["safe_areas"][0]["basis"], "estimate")
        self.assertIn("ESTIMATE", (self.root / "reports/good/report.txt").read_text())

    def test_without_boxes_a_person_must_look(self):
        for name in ("bare", "srt-only"):
            r = self.report(name, 0)
            self.assertEqual(r["verdict"], "needs_person")
            look = self.one(r, "layout.visual_review")
            self.assertEqual(look["status"], "review")
            self.assertIn("do not prove burnt-in placement", look["findings"][0]["message"])
            self.assertEqual(self.status(r, "layout.safe_area"), "skip")
        self.assertEqual(self.status(self.report("bare", 0), "captions.parse"), "skip")
        self.report("srt-only-strict", 3)

    def test_contact_sheet_is_a_private_jpeg(self):
        r = self.report("good", 0)
        sheet = self.root / "reports/good/contact-sheet.jpg"
        self.assertEqual(sheet.read_bytes()[:2], b"\xff\xd8")
        self.assertEqual(len(r["contact_sheet"]["tiles"]), 12)
        if os.name == "posix":
            self.assertEqual(stat.S_IMODE(sheet.stat().st_mode), 0o600)
            self.assertEqual(stat.S_IMODE(sheet.parent.stat().st_mode), 0o700)
        # The middle tiles must show the red guide for the bad caption.
        r = self.report("box-under-buttons", 1)
        self.assertTrue(any(2.0 <= t <= 3.9 for t in r["contact_sheet"]["tiles"]))
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(self.root / "reports/box-under-buttons/contact-sheet.jpg"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        red = sum(raw[i] > 180 and raw[i + 1] < 70 and raw[i + 2] < 70 for i in range(0, len(raw), 3))
        self.assertGreater(red, 500)

    def test_missing_audio(self):
        r = self.report("no-audio", 1)
        self.assertEqual(self.failed(r), {"audio.present"})
        self.assertEqual(self.status(r, "audio.loudness"), "skip")
        self.assertEqual(self.status(self.report("no-audio-allowed", 0), "audio.present"), "skip")

    def test_wrong_format(self):
        r = self.report("wrong-format", 1)
        self.assertEqual(self.failed(r), {"video.orientation", "video.codec", "video.frame_rate", "audio.codec"})

    def test_drift_loudness_and_peak(self):
        r = self.report("late-and-loud", 1)
        self.assertEqual(self.failed(r), {"audio.drift", "audio.loudness", "audio.true_peak"})
        self.assertAlmostEqual(self.one(r, "audio.drift")["measured"]["start_offset"], 0.4, delta=0.05)
        self.assertIsNotNone(self.one(r, "audio.true_peak")["findings"][0]["start"])
        r = self.report("short-sound", 1)
        self.assertEqual(self.failed(r), {"audio.drift"})
        self.assertAlmostEqual(self.one(r, "audio.drift")["measured"]["drift"], -1.5, delta=0.05)

    def test_silence(self):
        r = self.report("quiet-hole", 0)
        found = self.one(r, "audio.silence")
        self.assertEqual(found["status"], "review")
        self.assertAlmostEqual(found["findings"][0]["start"], 2.0, delta=0.05)
        self.assertEqual(self.status(self.report("quiet-hole-tight", 1), "audio.silence"), "fail")
        r = self.report("silent-track", 1)
        self.assertEqual(self.failed(r), {"audio.silence"})
        self.assertEqual(self.status(r, "audio.loudness"), "skip")

    def test_frame_timing(self):
        r = self.report("dropped-frames", 1)
        self.assertEqual(self.failed(r), {"video.frame_rate"})
        self.assertTrue(any(f["start"] == 1.967 and f["end"] == 2.333 for f in self.one(r, "video.frame_rate")["findings"]))
        self.assertEqual(self.failed(self.report("ntsc", 1)), {"video.frame_rate"})
        self.report("ntsc-allowed", 0)

    def test_display_orientation_follows_rotation(self):
        self.assertEqual(self.failed(self.report("sideways", 1)), {"video.orientation"})
        shown = self.one(self.report("rotated", 0), "video.orientation")
        self.assertEqual(shown["status"], "review")
        self.assertEqual((shown["measured"]["display_width"], shown["measured"]["stored_width"]), (1080, 1920))

    def test_cut_and_damaged_files(self):
        r = self.report("truncated", 1)
        self.assertLessEqual({"decode.full", "duration.actual", "captions.bounds"}, self.failed(r))
        self.assertLess(self.one(r, "duration.actual")["measured"]["video"], 5)
        self.assertIsNotNone(self.one(r, "decode.full")["findings"][0]["start"])
        self.assertIn("decode.full", self.failed(self.report("damaged", 1)))
        for name in ("headless", "not-mp4"):
            r = self.report(name, 1)
            self.assertEqual(self.failed(r), {"file.open"})
            self.assertEqual({c["status"] for c in r["checks"]}, {"fail", "skip"})

    def test_expected_length(self):
        self.assertEqual(self.failed(self.report("wrong-length", 1)), {"duration.actual"})

    def test_caption_times(self):
        r = self.report("srt-overlap", 1)
        self.assertEqual(self.failed(r), {"captions.order"})
        f = self.one(r, "captions.order")["findings"][0]
        self.assertEqual((f["start"], f["end"], f["severity"]), (1.5, 1.9, "error"))
        self.assertEqual(self.failed(self.report("srt-disorder", 1)), {"captions.order"})
        self.assertEqual(self.failed(self.report("srt-late", 1)), {"captions.bounds"})
        self.assertEqual(self.status(self.report("srt-sparse", 0), "captions.gaps"), "review")
        fast = self.report("srt-fast", 0)
        self.assertEqual((self.failed(fast), self.one(fast, "captions.speed")["severity"], fast["verdict"]), ({"captions.speed"}, "warning", "needs_person"))
        self.assertEqual(self.failed(self.report("srt-broken", 1)), {"captions.parse"})
        states = [f["status"] for f in self.one(self.report("ass-overlap", 1), "captions.order")["findings"]]
        self.assertEqual(states, ["fail", "review"])  # same layer, then another layer

    def test_caption_rectangles(self):
        r = self.report("box-under-buttons", 1)
        self.assertEqual(self.failed(r), {"layout.safe_area"})
        f = self.one(r, "layout.safe_area")["findings"][0]
        self.assertEqual((f["start"], f["end"]), (2.0, 3.9))
        self.assertIn("estimated safe area", f["message"])
        self.assertEqual(self.failed(self.report("box-off-frame", 1)), {"layout.in_frame", "layout.safe_area"})
        r = self.report("box-covered", 1)
        self.assertEqual(self.failed(r), {"layout.occlusion"})
        f = self.one(r, "layout.occlusion")["findings"][0]
        self.assertEqual((f["start"], f["end"]), (4.5, 5.5))
        self.assertEqual(self.status(self.report("box-estimated", 0), "layout.visual_review"), "review")
        self.assertEqual(self.status(self.report("box-partial", 0), "layout.coverage"), "review")
        self.assertEqual(self.report("box-studio", 0)["verdict"], "pass")
        self.assertEqual(self.failed(self.report("box-studio-covered", 1)), {"layout.occlusion"})
        r = self.report("box-bad", 1)
        self.assertEqual((self.failed(r), self.status(r, "layout.visual_review")), ({"layout.data"}, "review"))
        r = self.report("box-soft", 0)
        self.assertEqual(self.one(r, "layout.safe_area")["severity"], "warning")
        self.assertNotIn("estimate", self.one(r, "layout.safe_area")["findings"][0]["message"])

    def test_reports_never_overwrite_an_input(self):
        def refuse(folder, *args):
            before = digest(folder)
            for force in ([], ["--force"]):
                code, out, err = cli(*args, *force, "--format", "json")
                self.assertEqual(code, 2, out)
                self.assertIn("Nothing was written", err)
                self.assertEqual(json.loads(out)["verdict"], "error")
                self.assertEqual(before, digest(folder))

        d = self.root / "clash"
        d.mkdir()
        film = d / "film.mp4"
        shutil.copy(self.fx / "good.mp4", film)
        shutil.copy(self.fx / "good.boxes.json", d / "report.json")
        refuse(d, film, "--boxes", d / "report.json", "--out", d)
        refuse(d, film, "--out", film)  # a film where a folder should be
        for link in (os.symlink, os.link):
            out = self.root / f"clash-{link.__name__}"
            out.mkdir()
            link(film, out / "contact-sheet.jpg")
            refuse(d, film, "--out", out)
        alias = self.root / "alias"
        alias.symlink_to(d)
        refuse(d, film, "--boxes", alias / "report.json", "--out", d)

    def test_an_earlier_report_needs_force_and_links_are_not_followed(self):
        out, film, other = self.root / "again", self.fx / "good.mp4", self.root / "bystander.txt"
        other.write_text("mine")
        self.assertEqual(cli(film, "--out", out, "--no-sheet")[0], 0)
        self.assertEqual(cli(film, "--out", out, "--no-sheet")[0], 2)
        (out / "report.txt").unlink()
        (out / "report.txt").symlink_to(other)
        self.assertEqual(cli(film, "--out", out, "--no-sheet", "--force")[0], 0)
        self.assertEqual(other.read_text(), "mine")
        self.assertTrue((out / "report.txt").read_text().startswith("SHORT QA REPORT"))


class Parts(unittest.TestCase):
    def test_srt_reader(self):
        cues, bad = qa.parse_srt("\n1\n00:00:01,000 --> 00:00:02,500 X1:0\n<i>Two</i>\nlines\n\n\n2\n00:00:03.000 --> 00:00:04.000\nnext\n")
        self.assertEqual([(c["start"], c["end"], c["text"]) for c in cues], [(1, 2.5, "Two lines"), (3, 4, "next")])
        self.assertEqual(bad, [])
        _, bad = qa.parse_srt("1\n00:00:01,000 --> 00:00:02,000\nfirst\n\nstray\n\n2\n00:00:03,000 --> 00:00:04,000\n\n")
        self.assertEqual([b[0] for b in bad], [5, 8])  # line numbers

    def test_ass_reader(self):
        head = "[Events]\nFormat: Layer, Start, End, Style, Text\n"
        cues, bad = qa.parse_ass(head + "Comment: 0,0:00:00.00,0:00:09.00,A,note\nDialogue: 2,0:00:01.00,0:00:02.50,A,{\\k20}Hi,{\\b1} you\\Nthere\nDialogue: 0,0:00:01.00,0:00:02.00,A,{\\p1}m 0 0 l 5 5{\\p0}\n")
        self.assertEqual([(c["start"], c["end"], c["layer"], c["text"]) for c in cues], [(1, 2.5, 2, "Hi, you there")])
        self.assertEqual(bad, [])
        self.assertEqual(len(qa.parse_ass(head + "Dialogue: 0,soon,later,A,x\n")[1]), 1)

    def captions(self, text, suffix=".srt"):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / f"c{suffix}"
            p.write_bytes(text if isinstance(text, bytes) else text.encode())
            checks, _ = qa.check_captions(qa.merge_config({}), suffix[1:], p, (0.0, 10.0))
        return {c.id: c for c in checks}

    def test_word_by_word_highlighting_is_timed_as_one_caption(self):
        rows = "".join(f"Dialogue: 0,0:00:0{i // 4}.{i % 4 * 25:02d},0:00:0{(i + 1) // 4}.{(i + 1) % 4 * 25:02d},A,one two three four\n" for i in range(4))
        got = self.captions("[Events]\nFormat: Layer, Start, End, Style, Text\n" + rows, ".ass")
        self.assertEqual(got["captions.speed"].measured["max_words_per_second"], 4.0)
        self.assertEqual(got["captions.order"].status, "pass")

    def test_unreadable_and_empty_caption_files_fail(self):
        for text in (b"\xff\x00\x81bad", ""):
            got = self.captions(text)
            self.assertEqual((got["captions.parse"].status, got["captions.order"].status), ("fail", "skip"))

    def test_backwards_and_blinking_captions(self):
        got = self.captions("1\n00:00:02,000 --> 00:00:01,000\nback\n")
        self.assertEqual(got["captions.order"].status, "fail")
        got = self.captions("1\n00:00:01,000 --> 00:00:02,000\na\n\n2\n00:00:02,020 --> 00:00:03,000\nb\n")
        self.assertEqual((got["captions.gaps"].status, got["captions.gaps"].severity), ("fail", "warning"))

    def test_config_typos_and_nonsense_are_refused(self):
        for bad in ([], {"vidoe": {}}, {"audio": {"loudness": -14}}, {"audio": {"loudness_min": "-14"}}, {"audio": {"max_end_offset": -1}}, {"audio": {"required": 1}}, {"video": {"fps": float("nan")}}, {"video": {"fps": None}}, {"severity": {"decode.full": "off"}}, {"sheet": {"tiles": 0}},
                    {"layout": {"safe_areas": []}}, {"layout": {"safe_areas": [{"left": 0, "top": 0, "right": 5000, "bottom": 10}]}}, {"layout": {"safe_areas": [{"left": 0, "top": 0, "right": 50, "bottom": 10, "basis": "official"}]}}):
            with self.subTest(bad), self.assertRaises(qa.CannotRun):
                qa.merge_config(bad)
        area = {"left": 0, "top": 0, "right": 1080, "bottom": 1920}
        self.assertEqual(qa.merge_config({"layout": {"safe_areas": [area]}})["layout"]["safe_areas"][0]["basis"], "estimate")
        self.assertEqual(qa.merge_config({}), qa.DEFAULTS)

    def test_boxes_are_scaled_from_their_canvas(self):
        data = {"schema": qa.BOXES_SCHEMA, "canvas": {"width": 540, "height": 960}, "method": "measured", "captions": [{"start": 0, "end": 1, "x": 50, "y": 200, "w": 400, "h": 50}]}
        b = qa.parse_boxes(json.dumps(data), qa.DEFAULTS)["captions"][0]
        self.assertEqual((b["left"], b["top"], b["right"], b["bottom"]), (100, 400, 900, 500))
        for change in ({"canvas": {"width": 960, "height": 540}}, {"method": "guessed"}, {"schema": "other"}, {"captions": {}}, {"captions": [{"start": 2, "end": 1, "x": 0, "y": 0, "w": 1, "h": 1}]}, {"captions": [7]}):
            with self.subTest(change), self.assertRaises(ValueError):
                qa.parse_boxes(json.dumps({**data, **change}), qa.DEFAULTS)
        with self.assertRaises(ValueError):
            qa.parse_boxes('[{"boxes": []}]', qa.DEFAULTS)

    def test_cannot_run(self):
        with tempfile.TemporaryDirectory() as d:
            config = Path(d) / "c.json"
            config.write_text('{"audio": {"typo": 1}}')
            film = Path(d) / "x.mp4"
            film.write_text("x")
            for args in ([Path(d) / "none.mp4"], [film, "--config", config], [film, "--expect-duration", "nan"], [film, "--srt", Path(d) / "none.srt"]):
                self.assertEqual(cli(*args, "--out", Path(d) / "out")[0], 2, args)
            self.assertFalse((Path(d) / "out").exists())
        self.assertEqual(json.loads(cli("--print-config")[1]), qa.DEFAULTS)

    def test_no_ffmpeg(self):
        with contextlib.redirect_stderr(io.StringIO()) as err, unittest.mock.patch("shutil.which", return_value=None):
            self.assertEqual(qa.main([str(TOOL)]), 2)
        self.assertIn("not installed", err.getvalue())


if __name__ == "__main__":
    unittest.main()
