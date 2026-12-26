"""The performance: what leads, what winds up, where the weight is, and that the reach misses."""
import math

import cairocffi as cairo

import shot
from charrig import affine
from charrig.skins import Placeholder

DT = 1 / 240


def onset(value, t0, t1, share=.2):
    """First time a value has covered `share` of its change over the window."""
    a, b = value(t0), value(t1)
    t = t0
    while abs(value(t) - a) < share * abs(b - a):
        t += DT
    return t


def world_angle(joint):
    return lambda t: affine.angle(shot.skeleton_at(t).world[joint])


def test_eyes_lead_the_head_and_the_head_leads_the_body():
    eyes = onset(lambda t: shot.skeleton_at(t).gaze[1], .50, .66)
    head = onset(world_angle("head"), .50, .92)
    chest = onset(world_angle("chest"), .50, .93)
    assert eyes + .03 < head < chest, (eyes, head, chest)
    eyes = onset(lambda t: shot.skeleton_at(t).gaze[1], shot.OVER - .01, 5.42)
    head = onset(world_angle("head"), shot.OVER - .01, 5.75)
    assert eyes + .03 < head, (eyes, head)


def test_recoil_is_wound_up_then_overshoots_and_settles():
    x = lambda t: shot.skeleton_at(t).at("head")[0]
    rest, wound = x(1.0), max(x(i * DT) for i in range(int(1.04 / DT), int(1.25 / DT)))
    back = min(x(i * DT) for i in range(int(1.25 / DT), int(1.7 / DT)))
    assert wound > rest + 5                                       # goes the wrong way first
    assert back < rest - 25
    assert x(1.95) > back + 10


def test_reach_is_wound_up():
    grip = lambda t: shot.skeleton_at(t).grip("r")
    hips = lambda t: shot.skeleton_at(t).at("pelvis")
    assert grip(shot.WIND)[0] < grip(3.75)[0] - 40
    assert hips(shot.WIND)[1] > hips(3.75)[1] + 20 and hips(shot.WIND)[0] < hips(3.75)[0] - 10
    assert hips(shot.GRAB)[0] > hips(shot.WIND)[0] + 30


def test_the_reaching_hand_travels_in_an_arc():
    pts = [shot.skeleton_at(shot.GO + i * DT).grip("r") for i in range(int((shot.GRAB - shot.GO) / DT))]
    (ax, ay), (bx, by) = pts[0], pts[-1]
    span = math.hypot(bx - ax, by - ay)
    bow = max(abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / span for x, y in pts)
    assert bow > .15 * span, bow / span


def test_weight_is_over_the_standing_foot_before_the_other_lifts():
    for other, lift in (("l", shot.R_LIFT), ("r", shot.L_LIFT)):
        s = shot.skeleton_at(lift)
        spots = s.contacts(other)
        assert spots["heel"][0] <= s.at("pelvis")[0] <= spots["ball"][0], (other, lift)


def test_it_nearly_catches_the_object_and_misses():
    gaps = {i * DT: math.dist(shot.skeleton_at(i * DT).grip("r"), shot.object_at(i * DT)) for i in range(int(6 / DT))}
    closest = min(gaps.values())
    assert closest < 40, closest
    for t in gaps:                                                # no fingertip ever touches it
        s = shot.skeleton_at(t)
        for f in ("index", "middle", "ring", "thumb"):
            tip = s.at(f"r_{f}2", s.prop.finger, 0)
            assert math.dist(tip, shot.object_at(t)) > 13 + 4, (f, t)   # object radius, fingertip radius
    assert abs(min(gaps, key=gaps.get) - shot.GRAB) < .15
    assert math.dist(shot.skeleton_at(shot.GRAB).grip("r"), shot.AIM) < 30   # shut where it had been


def test_hand_stays_on_the_forearm_in_joints_and_in_pixels():
    for i in range(181):
        s = shot.skeleton_at(i / 30)
        for side in "lr":
            assert math.dist(s.at(side + "_hand"), s.at(side + "_forearm", s.prop.forearm, 0)) < 1e-9
            if i % 10 == 0:
                hand, sleeve = _mask(s, side, "hand"), _mask(s, side, "sleeve")
                assert sum(1 for a, b in zip(hand, sleeve) if a and b) > 100, (side, i)


def _mask(s, side, what):
    from charrig.skins.base import capsule, joint
    surface = cairo.ImageSurface(cairo.FORMAT_A8, 540, 960)
    ctx = cairo.Context(surface)
    if what == "hand":
        Placeholder()._hand(ctx, s, side, (0, 0, 0), (0, 0, 0))
    else:
        with joint(ctx, s, side + "_forearm"):
            capsule(ctx, s.prop.forearm - 2, 10.5, 8.6)
            ctx.fill()
    surface.flush()
    return bytes(surface.get_data())


def test_blinks_close_fully_and_reopen():
    shut = [shot.pose_at(i * DT).face.blink_r for i in range(int(6 / DT))]
    assert max(shut) == 1 and min(shut) == 0
    closings = sum(1 for a, b in zip(shut, shut[1:]) if a < .99 <= b)
    assert closings == len(shot.BLINKS)
