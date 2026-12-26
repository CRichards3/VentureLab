"""One silent six-second shot: spot it, recoil, two steps, reach, miss.

draw(ctx, t) paints the frame at t seconds into a 540 x 960 space. The caller scales the context, so
ctx.scale(2, 2) on a 1080 x 1920 surface gives the export size. pose_at(t) is the same moment as data.
"""
import math

from charrig import ArmPose, FacePose, Pose, RigInputError, Skeleton, hand, mouth, solve
from charrig.curves import Track, blink, clamp, lerp, smooth, spring
from charrig.errors import finite
from charrig.skins import Placeholder
from charrig.skins.base import ellipse, fill, hexa
from charrig.walk import FootPlan, Swing

WIDTH, HEIGHT, DURATION, FPS = 540, 960, 6.0, 30
GROUND = 790.0
HIPS = GROUND - 18 - 150                                          # standing hip height

# --- beats ------------------------------------------------------------------------------------------
SPOT, HIT, KICK = 0.52, 1.04, 1.16                                # eyes land on it; squash; spring back
R_LIFT, R_LAND, L_LIFT, L_LAND = 2.42, 2.90, 3.04, 3.52           # step one, step two
WIND, GO, GRAB = 4.10, 4.20, 4.50                                 # lowest crouch; launch; fingers shut
DODGE = 4.37
OVER = 5.30                                                       # looks up from the empty hand

# --- the moving object --------------------------------------------------------------------------------
_OX = Track((0, 610), (.30, 520), (.65, 420), (1.0, 292), (1.14, 262), (1.45, 330), (1.9, 408), (2.5, 436),
            (3.2, 446), (3.8, 452), (DODGE, 454), (4.48, 473), (4.72, 468), (5.1, 420), (5.6, 392), (6, 398))
_OY = Track((0, 250), (.30, 276), (.65, 318), (1.0, 405), (1.14, 426), (1.45, 372), (1.9, 352), (2.5, 392),
            (3.2, 424), (3.8, 446), (DODGE, 448), (4.48, 404), (4.72, 300), (5.1, 226), (5.6, 206), (6, 214))


def object_at(t):
    hover = smooth(t, 1.5, 2.2) * (1 - smooth(t, 4.0, DODGE)) + smooth(t, 5.0, 5.6)
    return (_OX(t) + 4 * hover * math.sin(2 * math.pi * .55 * t),
            _OY(t) + 6 * hover * math.sin(2 * math.pi * .90 * t + .8))


AIM = object_at(DODGE - .04)                                      # where the hand is sent, now out of date

# --- feet ---------------------------------------------------------------------------------------------
FOOT_R = FootPlan(142, GROUND, [Swing(R_LIFT, R_LAND, 252, 24)], Track(
    (0, 0), (2.20, 0), (R_LIFT, 36), (2.55, 34), (2.80, -13), (R_LAND, -17), (3.0, 0), (3.16, 0),
    (4.10, 0), (4.22, 0), (4.46, 40), (4.68, 44), (5.02, 0), (6, 0)))
FOOT_L = FootPlan(186, GROUND, [Swing(L_LIFT, L_LAND, 326, 26)], Track(
    (0, 0), (1.14, 0), (1.36, -20), (1.52, -17), (1.78, 0), (2.76, 0), (L_LIFT, 38), (3.17, 36),
    (3.42, -13), (L_LAND, -18), (3.62, 0), (6, 0)))

# --- body ---------------------------------------------------------------------------------------------
_X = Track((0, 163), (.55, 163), (.9, 166), (HIT, 167), (KICK, 171), (1.38, 148), (1.62, 150), (1.95, 160),
           (R_LIFT, 190), (2.66, 208), (R_LAND, 230), (L_LIFT, 246), (3.28, 268), (L_LAND, 288), (3.72, 296),
           (WIND, 279), (GO, 281), (4.50, 322), (4.68, 326), (5.05, 301), (5.4, 293), (6, 291))
_DROP = Track((0, 0), (.9, 0), (HIT, 2), (KICK, 17), (1.34, 7), (1.6, 11), (2.0, 3), (2.25, 7), (R_LIFT, 7),
              (2.64, 0), (R_LAND, 9), (2.99, 10), (3.26, 0), (L_LAND, 9), (3.62, 10), (3.80, 5), (WIND, 33),
              (GO, 31), (4.46, 4), (4.62, 9), (4.80, 17), (5.15, 4), (5.5, 1), (6, 1))
_LEAN = Track((0, 0), (.9, 1), (HIT, 2), (KICK, 7), (1.36, -8), (1.62, -6), (2.0, -1), (2.3, 6), (3.0, 7),
              (3.5, 5), (3.78, 2), (WIND, 15), (GO, 15), (4.48, 17), (4.70, 19), (5.08, 1), (5.5, -1), (6, -1))
_SPINE = Track((0, 2), (.75, 2), (.95, -2), (HIT, 0), (KICK, 13), (1.36, -11), (1.65, -6), (2.25, 6), (3.5, 5),
               (3.80, 2), (WIND, 19), (GO, 18), (4.46, 0), (4.72, 15), (5.08, 5), (5.5, 1), (6, 0))
_STRETCH = Track((0, 1), (HIT, 1), (KICK, .91), (1.32, 1.07), (1.6, 1), (3.85, 1), (WIND, .93), (4.42, 1.09),
                 (4.66, .98), (4.9, 1), (6, 1))
_SHRUG = Track((0, 0), (HIT, 0), (KICK, 5), (1.36, 13), (1.75, 7), (2.2, 0), (6, 0))
_TURN = Track((0, .30), (.60, .30), (.92, .74), (KICK, .78), (1.4, .52), (1.9, .70), (4.5, .78), (4.75, .70),
              (5.05, .55), (5.35, .55), (5.7, .66), (6, .66))

# --- arms (shoulder, elbow, wrist) ----------------------------------------------------------------------
_R = (Track((0, 5), (HIT, 5), (KICK, -9), (1.36, 42), (1.7, 36), (2.2, 22), (R_LIFT, 12), (R_LAND, -13), (3.02, -13),
            (L_LAND, 24), (3.78, 14), (WIND, -42), (GO, -44), (4.46, 112), (4.62, 108), (4.92, 60), (5.2, 58),
            (5.55, 46), (6, 24)),
      Track((0, 18), (HIT, 18), (KICK, 44), (1.36, 104), (1.7, 98), (2.2, 62), (R_LAND, 30), (L_LAND, 48), (3.78, 40),
            (WIND, 74), (GO, 70), (4.46, 6), (4.62, 14), (4.92, 74), (5.2, 86), (5.55, 78), (6, 50)),
      Track((0, 0), (KICK, -14), (1.36, 34), (1.7, 16), (2.2, 0), (WIND, -20), (GO, -26), (4.42, 10), (4.62, 12),
            (4.92, -8), (5.2, 0), (6, -6)))
_L = (Track((0, -6), (HIT, -6), (KICK, -18), (1.40, 84), (1.75, 70), (2.25, 24), (R_LAND, 26), (3.02, 26), (L_LAND, -14),
            (3.78, -6), (WIND, 16), (GO, 14), (4.50, -52), (4.66, -54), (4.95, 10), (5.3, -4), (6, -5)),
      Track((0, 14), (HIT, 14), (KICK, 40), (1.40, 74), (1.75, 72), (2.25, 50), (R_LAND, 44), (L_LAND, 24), (3.78, 28),
            (WIND, 58), (4.50, 22), (4.95, 34), (5.3, 18), (6, 15)),
      Track((0, 0), (1.40, 38), (1.75, 16), (2.25, 0), (4.0, 0), (4.5, -18), (5.1, 0), (6, 0)))
_IK = Track((0, 0), (4.24, 0), (4.44, 1), (4.60, 1), (4.86, 0), (6, 0))


def _blend(t, keys):
    """Hold a shape, then ease to the next: (start, seconds, shape)."""
    out = keys[0][2]
    for t0, span, shape in keys[1:]:
        if t > t0:
            out = out.mix(shape, smooth(t, t0, t0 + span))
    return out


_HAND_R = ((0, 0, hand("relaxed")), (KICK, .14, hand("splay")), (1.75, .35, hand("relaxed")),
           (GO, .20, hand("open")), (GRAB - .05, .07, hand("grip")), (5.02, .22, hand("open", -1)),
           (5.62, .30, hand("relaxed", -.8)))
_HAND_L = ((0, 0, hand("relaxed")), (KICK + .02, .14, hand("splay")), (1.8, .35, hand("relaxed")),
           (GO, .2, hand("open")), (4.9, .3, hand("relaxed")))
_MOUTH = ((0, 0, mouth("rest")), (.60, .12, mouth("small_o")), (HIT, .08, mouth("grit")), (KICK, .10, mouth("ah")),
          (1.55, .25, mouth("small_o")), (1.98, .25, mouth("rest")), (2.3, .35, mouth("smile")),
          (3.82, .18, mouth("press")), (GO + .06, .14, mouth("ah")), (GRAB, .08, mouth("grit")),
          (4.86, .16, mouth("small_o")), (5.45, .20, mouth("wry")))
_LIDS = Track((0, .84), (SPOT, .84), (.64, 1.10), (HIT, 1.12), (KICK, .75), (1.27, 1.32), (1.6, 1.22), (2.1, 1.0),
              (3.75, 1.0), (WIND, .70), (GO, .72), (4.4, 1.05), (4.6, 1.15), (4.9, 1.05), (5.3, 1.05), (5.75, .74), (6, .74))
_BROW = Track((0, 0), (SPOT, 0), (.66, .6), (HIT, .6), (KICK, -.6), (1.28, 1), (1.7, .7), (2.3, .3), (3.7, .3), (WIND, -.7),
              (GO, -.7), (4.45, .3), (4.7, .7), (5.3, .5), (5.7, 0), (6, 0))
_WORRY = Track((0, 0), (HIT, 0), (1.3, .7), (2.0, .3), (2.5, 0), (3.75, 0), (WIND, -.9), (GO, -.9), (4.5, 0), (4.8, .8), (5.4, .5),
               (5.8, -.2), (6, -.2))
BLINKS = (.585, 1.055, 2.02, 3.60, 4.93, OVER - .02)

# --- attention: the eyes jump first, the head follows, the body last ---------------------------------
IDLE = (470.0, 690.0)
LOOKS = ((SPOT, "object"), (GRAB + .04, "hand"), (OVER, "object"))
SACCADE, HEAD_LAG, HEAD_TIME = 0.07, 0.09, 0.30


def _attend(t, hand_pos, lag, span):
    """Where attention is, given how late and how slowly this body part follows."""
    seen = {"object": object_at(t - .04), "hand": hand_pos}       # tracking runs a frame behind
    x, y = IDLE
    for t0, what in LOOKS:
        w = smooth(t, t0 + lag, t0 + lag + span)
        x, y = lerp(x, seen[what][0], w), lerp(y, seen[what][1], w)
    return x, y


def _body(t):
    lean = _LEAN(t) + spring(t, 1.38, -2.2, 1.9, 4.5) + spring(t, 4.72, 2.0, 1.7, 4.5)
    spine = _SPINE(t) + spring(t, 1.40, -3.0, 1.9, 4.5) + spring(t, 4.74, 3.0, 1.7, 4.5)
    calm = 1 - smooth(t, .9, HIT) + smooth(t, 5.2, 5.8)
    breath = .75 * calm * math.sin(2 * math.pi * t / 2.6)
    return dict(root=(_X(t), HIPS + _DROP(t) - .9 * breath), lean=lean, spine=spine, stretch=_STRETCH(t),
                breath=breath, foot_l=FOOT_L.pose(t), foot_r=FOOT_R.pose(t))


def _arms(t):
    late = t - .035                                               # the far arm trails the near one
    shrug = _SHRUG(t)
    follow = smooth(t, GRAB - .03, GRAB + .16)                    # momentum carries the hand past
    aim = (AIM[0] + 7 * follow, AIM[1] + 16 * follow)
    r = ArmPose(*(k(t) for k in _R), _blend(t, _HAND_R), shrug + 4 * _IK(t), aim, _IK(t))
    return r, ArmPose(*(k(late) for k in _L), _blend(t, _HAND_L), shrug)


def _head_angle(t, body, hand_pos):
    """Head angle in the scene: tips toward what it looks at, on top of a share of the body's lean."""
    x, y = _attend(t, hand_pos, HEAD_LAG, HEAD_TIME)
    hx, hy = body["root"][0] + 12, body["root"][1] - 170
    up = math.degrees(math.atan2(y - hy, max(x - hx, 90)))
    jerk = spring(t, KICK, -9, 1.6, 4.0) + spring(t, 4.62, 5, 1.8, 4.5)
    return clamp(.34 * up, -20, 16) + jerk + .30 * (body["lean"] + body["spine"])


def pose_at(t) -> Pose:
    """The whole performance at one moment. Depends on t and nothing else."""
    t = finite(t, "t")
    body, (arm_r, arm_l) = _body(t), _arms(t)
    first = solve(Pose(arm_r=arm_r, arm_l=arm_l, **body))         # only to learn where the hand is
    hand_pos = first.grip("r")
    angle = _head_angle(t, body, hand_pos)
    past = t - .08
    before = _head_angle(past, _body(past), hand_pos)             # the tuft remembers 80 ms ago
    drag = (_X(t) - _X(past)) * -.9
    carried = angle - body["lean"] - body["spine"]
    nod = clamp((_attend(t, hand_pos, HEAD_LAG, HEAD_TIME)[1] - body["root"][1] + 170) / 260, -1, 1)
    shut = blink(t, *BLINKS)
    face = FacePose(look=_attend(t, hand_pos, 0.0, SACCADE), blink_l=shut, blink_r=shut, lids=_LIDS(t),
                    brow_raise=_BROW(t), brow_tilt=_WORRY(t), mouth=_blend(t, _MOUTH))
    return Pose(arm_r=arm_r, arm_l=arm_l, neck=carried * .4, head_tilt=carried * .6, head_turn=_TURN(t),
                head_nod=nod, tuft=clamp((before - angle) * 1.3 + drag, -45, 45), face=face, **body)


def skeleton_at(t) -> Skeleton:
    return solve(pose_at(t))


# --- scene ----------------------------------------------------------------------------------------------
WALL, BAND, FLOOR, SEAM, SHADOW = map(hexa, ("#E6E3DC", "#DAD6CD", "#C9C2B5", "#B9B1A3", "#AFA798"))
OBJECT, RIBBON, GLINT = map(hexa, ("#E0803A", "#EBA56E", "#F8D9BC"))


def _room(ctx):
    ctx.set_source_rgb(*WALL)
    ctx.paint()
    ctx.set_source_rgb(*BAND)
    ctx.rectangle(0, 716, WIDTH, 24)
    ctx.fill()
    ctx.set_source_rgb(*FLOOR)
    ctx.rectangle(0, 740, WIDTH, HEIGHT - 740)
    ctx.fill()
    ctx.set_source_rgb(*SEAM)                                     # fixed marks to judge the feet against
    ctx.set_line_width(2)
    for i in range(-2, 13):
        ctx.move_to(270 + (i * 60 - 300) * .86, 740)
        ctx.line_to(270 + (i * 60 - 300) * 1.75, HEIGHT)
    ctx.stroke()


def _shadows(ctx, skel, obj):
    hx = skel.world["pelvis"][4]
    ellipse(ctx, hx + 6, GROUND + 3, 74, 9)
    ctx.set_source_rgba(*SHADOW, .55)
    ctx.fill()
    for side in "lr":
        x = (skel.contacts(side)["heel"][0] + skel.contacts(side)["ball"][0]) / 2
        lift = GROUND - max(p[1] for p in skel.contacts(side).values())
        ellipse(ctx, x + 6, GROUND + 1.5, 30, 5)
        ctx.set_source_rgba(*SHADOW, .95 * (1 - clamp(lift / 40, 0, .8)))
        ctx.fill()
    ellipse(ctx, obj[0], GROUND + 6, 15, 3.6)
    ctx.set_source_rgba(*SHADOW, .7)
    ctx.fill()


def _object(ctx, t, now):
    pts = [now] + [object_at(t - i * .016) for i in range(1, 15)]  # the ribbon is the recent path
    ctx.set_line_cap(1)
    for i in range(len(pts) - 1, 0, -1):
        k = 1 - i / len(pts)
        ctx.set_source_rgb(*(lerp(w, c, .25 + .75 * k) for w, c in zip(WALL, RIBBON)))
        ctx.set_line_width(1.5 + 9 * k)
        ctx.move_to(*pts[i])
        ctx.line_to(*pts[i - 1])
        ctx.stroke()
    ellipse(ctx, *now, 13, 13)
    fill(ctx, OBJECT)
    ellipse(ctx, now[0] - 4, now[1] - 4.5, 3.4, 2.8)
    fill(ctx, GLINT)


def make_draw(skin):
    """The same performance worn by any skin."""
    def draw(ctx, t):
        t = finite(t, "t")
        skel, obj = skeleton_at(t), object_at(t)                  # everything that can fail, before any paint
        ctx.save()
        try:
            _room(ctx)
            _shadows(ctx, skel, obj)
            _object(ctx, t, obj)
            skin.draw(ctx, skel)
        finally:
            ctx.restore()
    return draw


draw = make_draw(Placeholder())

__all__ = ["DURATION", "FPS", "HEIGHT", "WIDTH", "RigInputError", "draw", "make_draw", "object_at",
           "pose_at", "skeleton_at"]
