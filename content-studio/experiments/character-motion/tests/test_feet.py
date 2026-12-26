"""Feet: fixed while planted, clear of the floor while moving."""
import math

import cairocffi as cairo

import render
import shot
from charrig.skins import Placeholder

PLANS = {"l": shot.FOOT_L, "r": shot.FOOT_R}


def test_planted_points_do_not_drift():
    for fps in (30, 60, 240):
        r = render.measure(fps, pixels=False)
        assert r["planted_intervals"] == 4
        assert r["drift_px_joints"] < 1e-6, r


def test_planted_points_sit_where_the_plan_says():
    for side, _, point, t, (x, y) in render.contact_samples(60):
        now = shot.skeleton_at(t).contacts(side)[point]
        assert math.hypot(now[0] - x, now[1] - y) < 1e-9


def test_drift_measured_from_painted_pixels():
    r = render.measure(30)
    assert r["samples"] > 400
    assert r["drift_px_from_pixels"] < 0.02, r


def _shoe_pixels(side, t):
    """The bottom 3 scene units of one painted leg, alone on an empty export-size canvas."""
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, 1080, 1920)
    ctx = cairo.Context(surface)
    ctx.scale(2, 2)
    Placeholder()._leg(ctx, shot.skeleton_at(t), side, 1)
    surface.flush()
    stride = surface.get_stride()
    return bytes(surface.get_data())[int(shot.GROUND - 3) * 2 * stride:int(shot.GROUND + 3) * 2 * stride]


def test_the_painted_shoe_is_pixel_identical_while_flat():
    checked = 0
    for side, plan in PLANS.items():
        for a, b in plan.intervals(shot.DURATION):
            flat = [i / 30 for i in range(181) if a <= i / 30 <= b and abs(plan.pitch(i / 30)) < 1e-9]
            first = _shoe_pixels(side, flat[0])
            assert any(first)
            for t in flat[1:]:
                assert _shoe_pixels(side, t) == first, (side, t)
                checked += 1
    assert checked > 150


def test_two_steps_and_always_one_foot_down():
    assert sum(len(p.swings) for p in PLANS.values()) == 2
    for i in range(1441):
        t = i / 240
        assert any(p.contact(t) for p in PLANS.values()), t


def test_no_part_of_a_shoe_goes_through_the_floor():
    for i in range(1441):
        t = i / 240
        s = shot.skeleton_at(t)
        for side in "lr":
            low = max(s.contacts(side)["heel"][1], s.contacts(side)["ball"][1], s.at(side + "_toe", 18, 0)[1])
            assert low <= shot.GROUND + .25, (side, t, low - shot.GROUND)


def test_swinging_feet_clear_the_floor():
    for side, plan in PLANS.items():
        for swing in plan.swings:
            mid = (swing.lift + swing.land) / 2
            low = max(p[1] for p in shot.skeleton_at(mid).contacts(side).values())
            assert shot.GROUND - low > 6


def test_no_joint_pops_between_frames():
    """Position steps at 480 Hz change smoothly: no jump where contact, swing or a blend begins."""
    dt = 1 / 480
    names = list(shot.skeleton_at(0).world)
    prev = last = None
    for i in range(int(6 / dt) + 1):
        skel = shot.skeleton_at(i * dt)
        now = [skel.at(n) for n in names]
        if prev and last:
            for n, a, b, c in zip(names, last, prev, now):
                kick = math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1])
                assert kick < 0.6, (n, i * dt, kick)
        last, prev = prev, now
