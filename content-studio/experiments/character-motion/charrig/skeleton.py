"""Turns a Pose into joints. Nothing here draws.

Body joints (pelvis, chest, neck, head, foot, toe) keep x forward and y down at rest. Limb and finger
joints run along their own +x axis, so a limb of length L ends at (L, 0) in its own space. Every joint
is parent * local, and local is a turn plus a move, so a child cannot come off its parent.
"""
import math
from dataclasses import dataclass, field
from typing import Dict

from . import affine as A
from .curves import clamp, lerp
from .pose import FINGERS, LIMITS, FacePose, Pose, checked


@dataclass(frozen=True)
class Proportions:
    """Replace these to fit another character. Units are scene units (540 x 960)."""
    waist: float = 38            # pelvis to chest
    ribs: float = 62             # chest to neck
    neck: float = 13
    shoulder: tuple = (14, 48)   # half the shoulder width as seen, height above the chest joint
    hip: float = 8               # half the hip width as seen
    upper_arm: float = 53
    forearm: float = 49
    palm: float = 17
    finger: float = 9.5          # each of a finger's two bones
    grip: float = 25             # wrist to the middle of the grip
    thigh: float = 78
    shin: float = 76
    heel: tuple = (-13, 18)      # contact points in foot space; the ankle is the origin
    ball: tuple = (23, 18)
    eyes: tuple = (15, -51)      # the point the gaze is measured from, in head space


DEFAULT = Proportions()
FINGER_BASE = {"index": (1.0, -6.6), "middle": (1.08, 0.0), "ring": (.98, 6.4), "thumb": (.42, -7.2)}
REACH = 0.999                    # a knee or elbow never locks dead straight
MIN_LEG = 0.30


@dataclass
class Skeleton:
    pose: Pose                   # after checking and limiting
    prop: Proportions
    local: Dict[str, tuple] = field(default_factory=dict)
    world: Dict[str, tuple] = field(default_factory=dict)
    parent: Dict[str, str] = field(default_factory=dict)
    angles: Dict[str, float] = field(default_factory=dict)   # solved joint angles, degrees
    gaze: tuple = (0.0, 0.0)
    root_shift: float = 0.0      # how far the hips were moved so the feet could stay where asked
    arm_gap: Dict[str, float] = field(default_factory=dict)  # target distance left over by IK
    foot_gap: Dict[str, float] = field(default_factory=dict)

    def at(self, joint, x=0.0, y=0.0):
        """Scene position of a point given in a joint's own space."""
        return A.apply(self.world[joint], x, y)

    def grip(self, side):
        return self.at(side + "_hand", self.prop.grip, 0)

    def contacts(self, side):
        p = self.prop
        return {"heel": self.at(side + "_foot", *p.heel), "ball": self.at(side + "_foot", *p.ball)}


def two_bone(dx, dy, l1, l2, bend):
    """Angles (first bone, second bone) in degrees that put the tip at (dx, dy). bend is 1 or -1."""
    d = clamp(math.hypot(dx, dy), abs(l1 - l2) + 1e-6, (l1 + l2) * REACH)
    base = math.atan2(dy, dx)
    inner = math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1))
    first = base - bend * inner
    ex, ey = l1 * math.cos(first), l1 * math.sin(first)
    second = math.atan2(d * math.sin(base) - ey, d * math.cos(base) - ex)
    return math.degrees(first), math.degrees(second)


def near(angle, ref):
    """The same direction, written as the turn closest to ref."""
    return angle + 360.0 * round((ref - angle) / 360.0)


def solve(pose: Pose, prop: Proportions = DEFAULT) -> Skeleton:
    p = checked(pose)
    s = Skeleton(p, prop)
    flip = None if p.facing == 1 else A.mirror_x(p.root[0])

    def inside(pt):              # scene point -> the right-facing space everything is solved in
        return pt if pt is None or flip is None else A.apply(flip, *pt)

    def add(name, parent, x, y, deg):
        s.local[name] = m = A.local(x, y, deg)
        s.parent[name] = parent
        s.world[name] = A.mul(s.world[parent], m) if parent else m

    feet = {"l": p.foot_l, "r": p.foot_r}
    ankles = {k: inside(f.ankle) for k, f in feet.items()}
    root = _hips_for_feet(p, prop, ankles)
    s.root_shift = math.hypot(root[0] - p.root[0], root[1] - p.root[1])

    add("pelvis", None, *root, p.lean)
    add("chest", "pelvis", 0, -prop.waist * p.stretch, p.spine)
    add("neck", "chest", 1, -prop.ribs * p.stretch, p.neck)
    add("head", "neck", 1, -prop.neck, p.head_tilt)
    add("tuft", "head", -4, -100, p.tuft)

    for side, z in _depth(p):
        _leg(s, add, side, z * prop.hip, ankles[side], feet[side])
        _arm(s, add, side, z, p.arm_r if side == "r" else p.arm_l, inside)

    if flip is not None:
        s.world = {k: A.mul(flip, m) for k, m in s.world.items()}
    s.gaze = _gaze(s, p.face)
    return s


def _depth(p):
    """The side nearest the viewer sits a little behind, as in a three-quarter view."""
    return (("r", -1), ("l", 1)) if p.facing == 1 else (("l", -1), ("r", 1))


def _hips_for_feet(p, prop, ankles):
    """Feet win. If the hips are too far from (or too near) an ankle, move the hips just enough."""
    x, y = p.root
    r = math.radians(p.lean)
    most, least = (prop.thigh + prop.shin) * REACH, (prop.thigh + prop.shin) * MIN_LEG
    for _ in range(24):
        moved = 0.0
        for side, z in _depth(p):
            hx, hy = x + z * prop.hip * math.cos(r), y + z * prop.hip * math.sin(r)
            ax, ay = ankles[side]
            dx, dy = ax - hx, ay - hy
            d = math.hypot(dx, dy)
            over = d - most if d > most else d - least if d < least else 0.0
            if over:
                ux, uy = (dx / d, dy / d) if d > 1e-9 else (0.0, 1.0)
                x, y, moved = x + ux * over, y + uy * over, max(moved, abs(over))
        if moved < 1e-9:
            break
    return x, y


def _leg(s, add, side, hx, ankle, foot):
    prop = s.prop
    ox, oy = A.apply(s.world["pelvis"], hx, 0)
    lean = s.pose.lean
    thigh, shin = two_bone(ankle[0] - ox, ankle[1] - oy, prop.thigh, prop.shin, 1)
    hip = clamp(near(lean + 90 - thigh, 0), *LIMITS["hip"])      # positive swings the knee forward
    knee = clamp(near(shin - thigh, 60), *LIMITS["knee"])
    s.angles[side + "_hip"], s.angles[side + "_knee"] = hip, knee
    add(side + "_thigh", "pelvis", hx, 0, 90 - hip)
    add(side + "_shin", side + "_thigh", prop.thigh, 0, knee)
    turned = 90 - hip + knee + lean
    add(side + "_foot", side + "_shin", prop.shin, 0, foot.pitch - turned)
    add(side + "_toe", side + "_foot", *prop.ball, foot.toe)
    fx, fy = A.apply(s.world[side + "_foot"], 0, 0)
    s.foot_gap[side] = math.hypot(fx - ankle[0], fy - ankle[1])


def _arm(s, add, side, z, arm, inside):
    prop = s.prop
    sx, sy = z * prop.shoulder[0], -prop.shoulder[1] * s.pose.stretch - arm.shrug
    ox, oy = A.apply(s.world["chest"], sx, sy)
    body = A.angle(s.world["chest"])
    shoulder, elbow = arm.shoulder, arm.elbow
    target = inside(arm.target)
    if target is not None and arm.ik > 0:
        # Forearm and hand act as one bone that ends at the middle of the grip.
        w = math.radians(-arm.wrist)
        gx, gy = prop.forearm + prop.grip * math.cos(w), prop.grip * math.sin(w)
        first, second = two_bone(target[0] - ox, target[1] - oy, prop.upper_arm, math.hypot(gx, gy), -1)
        second -= math.degrees(math.atan2(gy, gx))
        k_shoulder = near(body + 90 - first, 60)
        k_elbow = near(first - second, 60)
        shoulder = lerp(shoulder, clamp(k_shoulder, *LIMITS["shoulder"]), arm.ik)
        elbow = lerp(elbow, clamp(k_elbow, *LIMITS["elbow"]), arm.ik)
    s.angles[side + "_shoulder"], s.angles[side + "_elbow"] = shoulder, elbow
    s.angles[side + "_wrist"] = arm.wrist
    add(side + "_upper_arm", "chest", sx, sy, 90 - shoulder)
    add(side + "_forearm", side + "_upper_arm", prop.upper_arm, 0, -elbow)
    add(side + "_hand", side + "_forearm", prop.forearm, 0, -arm.wrist)
    turn = arm.hand.turn
    for name, (a1, a2, l1, l2) in zip(FINGERS, arm.hand.fingers):
        bx, by = FINGER_BASE[name]
        add(f"{side}_{name}1", side + "_hand", bx * prop.palm, by * turn, a1 * turn)
        add(f"{side}_{name}2", f"{side}_{name}1", l1 * prop.finger, 0, a2 * turn)
    if target is not None:
        gx, gy = A.apply(s.world[side + "_hand"], prop.grip, 0)
        s.arm_gap[side] = math.hypot(gx - target[0], gy - target[1])


def _gaze(s, face: FacePose):
    """Pupil offset inside the unit circle. Measured in head space, so when the head catches up with
    the eyes, the eyes swing back toward the middle on their own."""
    gx, gy = face.gaze
    if face.look is not None and face.look_weight > 0:
        ex, ey = s.prop.eyes
        x, y = A.invert_apply(s.world["head"], *face.look)
        x, y = x - ex, y - ey
        d = math.hypot(x, y) + 45.0
        gx, gy = lerp(gx, x / d, face.look_weight), lerp(gy, y / d, face.look_weight)
    n = math.hypot(gx, gy)
    return (gx / n, gy / n) if n > 1 else (gx, gy)
