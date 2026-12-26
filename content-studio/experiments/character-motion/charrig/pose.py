"""What an animator sets. Angles are degrees. For a character facing right:

lean, spine, neck, head_tilt   positive tips forward (clockwise on screen)
shoulder                       0 hangs down, 90 points forward, negative goes behind
elbow                          0 straight, positive folds the forearm forward and up
wrist                          positive tips the hand toward the thumb side
foot pitch                     positive lifts the heel, negative lifts the toes

"right" and "left" are the character's own. Facing right, the right side is nearest the viewer.
"""
from dataclasses import dataclass, field, fields, replace
from typing import Optional, Tuple

from .curves import clamp, lerp
from .errors import RigInputError, finite, finite_point

Point = Tuple[float, float]

LIMITS = {
    "lean": (-35, 35), "spine": (-35, 40), "neck": (-35, 35), "head_tilt": (-35, 35),
    "head_turn": (-1, 1), "head_nod": (-1, 1), "stretch": (0.85, 1.15), "breath": (-1, 1),
    "tuft": (-60, 60), "shrug": (-8, 18),
    "shoulder": (-70, 190), "elbow": (0, 150), "wrist": (-70, 70), "ik": (0, 1), "turn": (-1, 1),
    "hip": (-60, 120), "knee": (0, 150), "pitch": (-45, 70), "toe": (-70, 25),
    "gaze": (-1, 1), "look_weight": (0, 1), "blink": (0, 1), "lids": (0, 1.35),
    "brow_raise": (-1, 1), "brow_tilt": (-1, 1),
    "mouth_width": (6, 40), "mouth_open": (0, 26), "mouth_curve": (-1, 1), "mouth_teeth": (0, 1),
    "finger": (-175, 175), "finger_length": (0.3, 1.2),
}


def limit(name, value, label):
    return clamp(finite(value, label), *LIMITS[name])


# --- hands -----------------------------------------------------------------------------------------
# Each finger is (first joint, second joint, first length, second length). Negative angles bend toward
# the thumb. Shorter lengths stand in for a finger folding toward or away from the viewer.
FINGERS = ("index", "middle", "ring", "thumb")
HANDS = {
    "relaxed": ((-6, -24, .95, .85), (2, -30, .95, .85), (10, -36, .90, .80), (-38, 16, .95, .90)),
    "open":    ((-13, 2, 1.0, 1.0), (3, 0, 1.05, 1.0), (20, -4, 1.0, .95), (-62, 14, 1.0, 1.0)),
    "splay":   ((-24, -4, 1.05, 1.05), (2, 0, 1.1, 1.1), (28, 6, 1.05, 1.0), (-84, 4, 1.1, 1.05)),
    "point":   ((-2, 0, 1.15, 1.15), (-4, -150, .72, .62), (4, -150, .68, .60), (-24, 40, .85, .75)),
    "grip":    ((-14, -112, .78, .70), (-6, -112, .80, .72), (2, -112, .76, .68), (-40, 62, .95, .85)),
}


@dataclass(frozen=True)
class HandShape:
    fingers: tuple
    turn: float = 1.0  # 1 is thumb up as posed; -1 is rolled over, thumb down, other side showing

    def mix(self, other, w):
        w = limit("ik", w, "hand mix")
        return HandShape(tuple(tuple(lerp(a, b, w) for a, b in zip(p, q))
                               for p, q in zip(self.fingers, other.fingers)),
                         lerp(self.turn, other.turn, w))


def hand(name, turn=1.0):
    if name not in HANDS:
        raise RigInputError(f"unknown hand pose {name!r}; choose from {', '.join(HANDS)}")
    return HandShape(HANDS[name], turn)


# --- mouths ----------------------------------------------------------------------------------------
@dataclass(frozen=True)
class Mouth:
    width: float
    open: float
    curve: float
    teeth: float = 0.0

    def mix(self, other, w):
        w = limit("ik", w, "mouth mix")
        return Mouth(*(lerp(getattr(self, f.name), getattr(other, f.name), w) for f in fields(self)))


MOUTHS = {
    "rest": Mouth(17, 0, .10), "smile": Mouth(24, 0, .75), "grin": Mouth(27, 9, .85, 1),
    "frown": Mouth(18, 0, -.65), "wry": Mouth(15, 0, -.25), "press": Mouth(13, 0, 0),
    "small_o": Mouth(9, 7, 0), "oh": Mouth(13, 15, 0), "ah": Mouth(19, 18, .15, .5),
    "ee": Mouth(27, 6, .3, 1), "grit": Mouth(25, 7, -.25, 1), "fv": Mouth(17, 3.5, .1, 1),
}


def mouth(name):
    if name not in MOUTHS:
        raise RigInputError(f"unknown mouth {name!r}; choose from {', '.join(MOUTHS)}")
    return MOUTHS[name]


# --- the pose --------------------------------------------------------------------------------------
@dataclass(frozen=True)
class ArmPose:
    shoulder: float = 6.0
    elbow: float = 16.0
    wrist: float = 0.0
    hand: HandShape = field(default_factory=lambda: hand("relaxed"))
    shrug: float = 0.0                 # lifts this shoulder, in scene units
    target: Optional[Point] = None     # scene point for the middle of the grip; None means unused
    ik: float = 0.0                    # 0 uses the angles above, 1 goes to the target


@dataclass(frozen=True)
class FootPose:
    ankle: Optional[Point]             # scene point, required
    pitch: float = 0.0
    toe: float = 0.0


@dataclass(frozen=True)
class FacePose:
    gaze: Point = (0.0, 0.0)           # x forward, y down, each -1..1
    look: Optional[Point] = None       # scene point to look at; None means use gaze only
    look_weight: float = 1.0
    blink_l: float = 0.0
    blink_r: float = 0.0
    lids: float = 1.0                  # above 1 is startled, below 1 is narrowed
    brow_raise: float = 0.0
    brow_tilt: float = 0.0             # positive is worried, negative is determined
    mouth: Mouth = MOUTHS["rest"]


@dataclass(frozen=True)
class Pose:
    root: Optional[Point]              # middle of the hips, scene units, required
    foot_l: FootPose
    foot_r: FootPose
    lean: float = 0.0
    spine: float = 0.0
    neck: float = 0.0
    head_tilt: float = 0.0
    head_turn: float = 0.55            # 0 faces the viewer, 1 is nearly side-on
    head_nod: float = 0.0
    stretch: float = 1.0
    breath: float = 0.0
    tuft: float = 0.0
    arm_l: ArmPose = field(default_factory=ArmPose)
    arm_r: ArmPose = field(default_factory=ArmPose)
    face: FacePose = field(default_factory=FacePose)
    facing: int = 1                    # 1 faces right, -1 faces left

    def but(self, **changes):
        return replace(self, **changes)


def checked(p: Pose) -> Pose:
    """Refuse missing or nonfinite input, and pull everything else inside LIMITS."""
    if not isinstance(p, Pose):
        raise RigInputError(f"expected a Pose, got {type(p).__name__}")
    if p.facing not in (1, -1):
        raise RigInputError(f"facing must be 1 or -1, got {p.facing!r}")

    def arm(a, n):
        if not isinstance(a, ArmPose):
            raise RigInputError(f"{n} must be an ArmPose")
        if not isinstance(a.hand, HandShape) or len(a.hand.fingers) != len(FINGERS):
            raise RigInputError(f"{n}.hand must be a HandShape with {len(FINGERS)} fingers")
        fingers = []
        for name, f in zip(FINGERS, a.hand.fingers):
            if f is None or len(f) != 4:
                raise RigInputError(f"{n}.hand.{name} must have 4 values")
            fingers.append(tuple(limit("finger" if i < 2 else "finger_length", v, f"{n}.hand.{name}[{i}]")
                                 for i, v in enumerate(f)))
        ik = limit("ik", a.ik, n + ".ik")
        if ik > 0 and a.target is None:
            raise RigInputError(f"{n}.target is missing while {n}.ik is above 0")
        return ArmPose(
            limit("shoulder", a.shoulder, n + ".shoulder"), limit("elbow", a.elbow, n + ".elbow"),
            limit("wrist", a.wrist, n + ".wrist"),
            HandShape(tuple(fingers), limit("turn", a.hand.turn, n + ".hand.turn")),
            limit("shrug", a.shrug, n + ".shrug"),
            None if a.target is None else finite_point(a.target, n + ".target"), ik)

    def foot(f, n):
        if not isinstance(f, FootPose):
            raise RigInputError(f"{n} must be a FootPose")
        return FootPose(finite_point(f.ankle, n + ".ankle"), limit("pitch", f.pitch, n + ".pitch"),
                        limit("toe", f.toe, n + ".toe"))

    f = p.face
    if not isinstance(f, FacePose) or not isinstance(f.mouth, Mouth):
        raise RigInputError("face must be a FacePose with a Mouth")
    gx, gy = finite_point(f.gaze, "face.gaze")
    face = FacePose(
        (clamp(gx, -1, 1), clamp(gy, -1, 1)),
        None if f.look is None else finite_point(f.look, "face.look"),
        *(limit(k, getattr(f, a), "face." + a) for a, k in (
            ("look_weight", "look_weight"), ("blink_l", "blink"), ("blink_r", "blink"),
            ("lids", "lids"), ("brow_raise", "brow_raise"), ("brow_tilt", "brow_tilt"))),
        Mouth(*(limit("mouth_" + k.name, getattr(f.mouth, k.name), "face.mouth." + k.name)
                for k in fields(Mouth))))
    body = {k: limit(k, getattr(p, k), k) for k in (
        "lean", "spine", "neck", "head_tilt", "head_turn", "head_nod", "stretch", "breath", "tuft")}
    return Pose(finite_point(p.root, "root"), foot(p.foot_l, "foot_l"), foot(p.foot_r, "foot_r"),
                arm_l=arm(p.arm_l, "arm_l"), arm_r=arm(p.arm_r, "arm_r"), face=face,
                facing=p.facing, **body)
