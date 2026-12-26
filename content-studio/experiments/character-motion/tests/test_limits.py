"""Pose limits, attachment and reach."""
import math
import random

import pytest

import shot
from charrig import LIMITS, ArmPose, FacePose, FootPose, Pose, RigInputError, hand, mouth, solve
from charrig.pose import HANDS, MOUTHS, checked

FRAMES = [i / 30 for i in range(181)]


def standing(**kw):
    base = dict(root=(270, 620), foot_l=FootPose((290, 772)), foot_r=FootPose((250, 772)))
    return Pose(**{**base, **kw})


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def wild(rng):
    """A pose far outside every limit."""
    n = lambda s=400: rng.uniform(-s, s)
    pt = lambda: (rng.uniform(-300, 900), rng.uniform(-300, 1300))
    arm = lambda: ArmPose(n(), n(), n(), hand(rng.choice(list(HANDS)), n(4)), n(90), pt(), rng.uniform(-1, 2))
    face = FacePose((n(9), n(9)), pt(), n(3), n(3), n(3), n(5), n(5), n(5), mouth(rng.choice(list(MOUTHS))))
    return standing(root=pt(), lean=n(), spine=n(), neck=n(), head_tilt=n(), head_turn=n(5), head_nod=n(5),
                    stretch=n(5), breath=n(5), tuft=n(), arm_l=arm(), arm_r=arm(), face=face,
                    foot_l=FootPose(pt(), n(), n()), foot_r=FootPose(pt(), n(), n()), facing=rng.choice((1, -1)))


def assert_sound(s):
    p, prop = s.pose, s.prop
    for name, m in s.world.items():
        assert all(map(math.isfinite, m)), name
    for side in "lr":
        for k in ("hip", "knee", "shoulder", "elbow", "wrist"):
            lo, hi = LIMITS[k]
            assert lo - 1e-9 <= s.angles[f"{side}_{k}"] <= hi + 1e-9, (side, k, s.angles)
        # Bones neither stretch nor separate: the measured gap between joints is the bone's length.
        assert dist(s.at(side + "_upper_arm"), s.at(side + "_forearm")) == pytest.approx(prop.upper_arm)
        assert dist(s.at(side + "_forearm"), s.at(side + "_hand")) == pytest.approx(prop.forearm)
        assert dist(s.at(side + "_forearm", prop.forearm, 0), s.at(side + "_hand")) < 1e-9
        assert dist(s.at(side + "_shin", prop.shin, 0), s.at(side + "_foot")) < 1e-9
    assert math.hypot(*s.gaze) <= 1 + 1e-9
    for k in ("lean", "spine", "neck", "head_tilt", "stretch", "tuft"):
        assert LIMITS[k][0] <= getattr(p, k) <= LIMITS[k][1]


def test_wild_poses_are_pulled_inside_the_limits():
    rng = random.Random(7)
    for _ in range(1500):
        assert_sound(solve(wild(rng)))


def test_shot_never_leans_on_the_limits():
    for t in FRAMES:
        pose = shot.pose_at(t)
        assert checked(pose) == pose, f"a value was clamped at {t:.3f}"
        s = shot.skeleton_at(t)
        assert_sound(s)
        assert s.root_shift < 1e-9, f"hips had to be moved at {t:.3f}"
        assert max(s.foot_gap.values()) < 1e-9


def test_feet_win_when_the_hips_go_too_far():
    s = solve(standing(root=(420, 560)))
    assert s.root_shift > 50
    assert max(s.foot_gap.values()) < 1e-6


def test_arm_reaches_a_near_target_and_points_at_a_far_one():
    for name in HANDS:
        for wrist in (-30, 0, 30):
            near = solve(standing(arm_r=ArmPose(wrist=wrist, hand=hand(name), target=(350, 540), ik=1)))
            assert near.arm_gap["r"] < 1e-6
            assert dist(near.grip("r"), (350, 540)) < 1e-6
    far = solve(standing(arm_r=ArmPose(target=(900, 520), ik=1)))
    sx, sy = far.at("r_upper_arm")
    gx, gy = far.grip("r")
    assert far.arm_gap["r"] > 300
    assert far.angles["r_elbow"] < 6
    assert math.atan2(gy - sy, gx - sx) == pytest.approx(math.atan2(520 - sy, 900 - sx), abs=1e-6)


def test_facing_left_is_an_exact_mirror():
    a = solve(standing(arm_r=ArmPose(target=(350, 540), ik=1), lean=9))
    b = solve(Pose(root=(270, 620), foot_l=FootPose((290, 772)), foot_r=FootPose((250, 772)), lean=9,
                   arm_l=ArmPose(target=(190, 540), ik=1), facing=-1))
    swap = {"l": "r", "r": "l"}
    for name in a.world:
        other = swap[name[0]] + name[1:] if name[1:2] == "_" else name
        (x, y), (u, v) = a.at(name), b.at(other)
        assert (x, y) == pytest.approx((540 - u, v)), name


def test_left_and_right_hands_are_independent():
    s = solve(standing(arm_r=ArmPose(90, 0, 0, hand("point")), arm_l=ArmPose(20, 60, 0, hand("grip"))))
    spread = lambda side: dist(s.at(side + "_hand"), s.at(side + "_index2", 9, 0))
    assert spread("r") > spread("l") + 10


def test_rolled_hand_puts_the_thumb_on_the_other_side():
    for turn, sign in ((1, -1), (-1, 1)):
        s = solve(standing(arm_r=ArmPose(90, 0, 0, hand("open", turn))))
        assert (s.at("r_thumb2")[1] - s.at("r_hand")[1]) * sign > 5


def test_unknown_names_are_refused():
    with pytest.raises(RigInputError, match="unknown hand"):
        hand("claw")
    with pytest.raises(RigInputError, match="unknown mouth"):
        mouth("zz")
