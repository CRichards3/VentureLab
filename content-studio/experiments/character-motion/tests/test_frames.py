"""A frame depends on its time and nothing else."""
import hashlib
import os
import pathlib
import random
import subprocess
import sys

import cairocffi as cairo

import render
import shot
from charrig.skins import Bones, Placeholder, Skin

ROOT = pathlib.Path(__file__).resolve().parents[1]
TIMES = [i / 30 for i in range(0, 180, 6)]


def sha(t, **kw):
    return hashlib.sha256(render.frame_bytes(t, **kw)).hexdigest()


def test_out_of_order_frames_match_at_export_size():
    forward = {t: sha(t) for t in TIMES}
    order = TIMES * 2
    random.Random(3).shuffle(order)
    assert {t: sha(t) for t in reversed(TIMES)} == forward
    for t in order:
        assert sha(t) == forward[t], t
    assert len(set(forward.values())) == len(TIMES)               # and the frames do differ


def test_one_reused_context_matches_fresh_ones():
    surface, ctx = render.new_canvas(1)
    for t in (4.5, .2, 2.7, 4.5, 1.3, 5.9, 0):
        shot.draw(ctx, t)
        surface.flush()
        assert bytes(surface.get_data()) == render.frame_bytes(t, scale=1), t


def test_a_fresh_process_paints_the_same_bytes():
    code = "import render,hashlib;print(hashlib.sha256(render.frame_bytes(4.4333)).hexdigest())"
    for seed in ("1", "99"):
        out = subprocess.run([sys.executable, "-c", code], cwd=ROOT, env={**os.environ, "PYTHONHASHSEED": seed},
                             capture_output=True, text=True, check=True)
        assert out.stdout.strip() == sha(4.4333)


def test_draw_leaves_the_context_as_it_found_it():
    _, ctx = render.new_canvas(2)
    ctx.set_line_width(7)
    before = ctx.get_matrix(), ctx.get_line_width(), ctx.get_line_cap(), ctx.clip_extents()
    shot.draw(ctx, 4.5)
    assert (ctx.get_matrix(), ctx.get_line_width(), ctx.get_line_cap(), ctx.clip_extents()) == before


def test_size_and_length():
    s = render.frame(0)
    assert (s.get_width(), s.get_height()) == (1080, 1920)
    assert shot.DURATION * shot.FPS == 180


def test_skins_draw_but_do_not_touch_the_joints():
    class Dot(Skin):
        parts = ("dot",)

        def dot(self, ctx, skel):
            ctx.arc(*skel.at("head"), 5, 0, 6.2832)
            ctx.fill()

    images = set()
    for skin in (Placeholder(), Bones(), Dot()):
        skel = shot.skeleton_at(4.5)
        before = dict(skel.world), dict(skel.local), skel.pose, skel.gaze
        surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, 540, 960)
        skin.draw(cairo.Context(surface), skel)
        surface.flush()
        assert (skel.world, skel.local, skel.pose, skel.gaze) == before
        images.add(bytes(surface.get_data()))
    assert len(images) == 3


def test_the_committed_contact_sheet_is_small():
    assert 10_000 < (ROOT / "contact-sheet.png").stat().st_size < 400_000
