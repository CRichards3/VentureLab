"""Missing and nonfinite values are refused by name, before anything is painted."""
import math
from dataclasses import replace

import pytest

import render
import shot
from charrig import ArmPose, FacePose, FootPose, HandShape, Mouth, Pose, RigInputError, solve
from charrig.pose import HANDS
from test_limits import standing

NAN, INF = math.nan, math.inf
BAD = (NAN, INF, -INF, None, "12", True)


@pytest.mark.parametrize("bad", BAD, ids=repr)
def test_every_number_in_the_pose_is_checked(bad):
    arm, face = ArmPose(), FacePose()
    cases = {k: {k: bad} for k in ("lean", "spine", "neck", "head_tilt", "head_turn", "head_nod", "stretch",
                                   "breath", "tuft")}
    cases |= {"root.x": dict(root=(bad, 600)), "root.y": dict(root=(270, bad))}
    for side in "lr":
        f, a = f"foot_{side}", f"arm_{side}"
        cases |= {f"{f}.ankle.x": {f: FootPose((bad, 772))}, f"{f}.ankle.y": {f: FootPose((250, bad))},
                  f"{f}.pitch": {f: FootPose((250, 772), bad)}, f"{f}.toe": {f: FootPose((250, 772), 0, bad)}}
        cases |= {f"{a}.{k}": {a: replace(arm, **{k: bad})} for k in ("shoulder", "elbow", "wrist", "shrug", "ik")}
        cases |= {f"{a}.target.x": {a: replace(arm, target=(bad, 5), ik=1)},
                  f"{a}.target.y": {a: replace(arm, target=(5, bad))},
                  f"{a}.hand.turn": {a: replace(arm, hand=HandShape(HANDS["open"], bad))},
                  f"{a}.hand.index[1]": {a: replace(arm, hand=HandShape(((0, bad, 1, 1),) + HANDS["open"][1:]))}}
    cases |= {f"face.{k}": dict(face=replace(face, **{k: bad})) for k in (
        "look_weight", "blink_l", "blink_r", "lids", "brow_raise", "brow_tilt")}
    cases |= {"face.gaze.x": dict(face=replace(face, gaze=(bad, 0))), "face.look.y": dict(face=replace(face, look=(9, bad))),
              "face.mouth.open": dict(face=replace(face, mouth=Mouth(10, bad, 0)))}
    for label, change in cases.items():
        with pytest.raises(RigInputError) as e:
            solve(standing(**change))
        assert str(e.value).startswith(label), (label, str(e.value))


def test_missing_points():
    for label, change in (("root", dict(root=None)), ("foot_l.ankle", dict(foot_l=FootPose(None))),
                          ("foot_r", dict(foot_r=None)), ("arm_r.target", dict(arm_r=ArmPose(ik=.5))),
                          ("arm_l", dict(arm_l=None)), ("face", dict(face=None)), ("root", dict(root=(1, 2, 3))),
                          ("root", dict(root=7)), ("facing", dict(facing=0))):
        with pytest.raises(RigInputError, match=label):
            solve(standing(**change))
    with pytest.raises(RigInputError):
        solve(None)


def test_optional_points_may_be_left_out():
    s = solve(standing(face=FacePose(gaze=(.2, .1), look=None), arm_r=ArmPose(target=None)))
    assert s.gaze == pytest.approx((.2, .1))


def test_defaults_alone_make_a_pose():
    assert isinstance(solve(standing()).pose, Pose)


@pytest.mark.parametrize("bad", BAD, ids=repr)
def test_draw_refuses_a_bad_time_and_leaves_the_canvas_alone(bad):
    surface, ctx = render.new_canvas(1)
    shot.draw(ctx, 1.0)
    surface.flush()
    before = bytes(surface.get_data())
    with pytest.raises(RigInputError, match="^t "):
        shot.draw(ctx, bad)
    surface.flush()
    assert bytes(surface.get_data()) == before
    shot.draw(ctx, 2.0)                                           # the context still works
    surface.flush()
    assert bytes(surface.get_data()) == render.frame_bytes(2.0, scale=1)


def test_times_outside_the_shot_hold_their_ground():
    for t in (-5, -.001, 6.001, 1e6):
        solve(shot.pose_at(t))
