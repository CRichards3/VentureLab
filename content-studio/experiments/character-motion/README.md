# Character motion

A reusable 2D character rig in Python and cairo, and one silent six-second shot that proves it. The figure
spots a moving object, recoils, takes two steps, reaches for it and misses.

This is an independent prototype. Nothing else in the repository uses it, and it uses nothing else here. The
figure, the object and the room are placeholders drawn in code.

![Frames from the shot, then the hands, mouths, eyes and debug skin](contact-sheet.png)

## Commands

Run these from this folder. You need Python 3.10 or newer and the cairo library (`libcairo2` on Debian and
Ubuntu). `video` also needs ffmpeg.

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```
```bash
.venv/bin/python -m pytest -q
```
```bash
.venv/bin/python render.py video
```
```bash
.venv/bin/python render.py measure
```
```bash
.venv/bin/python render.py sheet
```

`video` writes `out/shot-placeholder.mp4`. Add `--skin bones` to see the joints, or `--fps 60`.
`render.py still 4.5` writes one full-size PNG. `sheet` rewrites `contact-sheet.png`. Videos, stills and frame
sequences are ignored by git.

## Using it in a renderer

```python
from shot import draw
ctx.scale(2, 2)      # 540 x 960 scene on a 1080 x 1920 surface
draw(ctx, t)         # t in seconds
```

The caller owns the scale. `draw` paints the whole frame, background included, and puts the context back as it
found it. No host renderer was available here, so this contract follows a written description and has only
been run with the renderer in this folder.

## Putting another character on the rig

Joints and drawing are separate. `solve(pose)` returns a `Skeleton`; a skin receives it and draws. A skin never
moves a joint and never decides timing.

```python
import shot
from charrig.skins.base import Skin, joint

class Hero(Skin):
    parts = ("far_arm", "head", "near_arm")          # back to front

    def head(self, ctx, skel):
        with joint(ctx, skel, "head"):               # x forward, y down, origin at the base of the head
            ...                                      # skel.gaze, skel.pose.face.mouth, .blink_l, .lids

    def near_arm(self, ctx, skel):
        with joint(ctx, skel, "r_forearm"):          # runs along +x, from (0, 0) to (skel.prop.forearm, 0)
            ...
        with joint(ctx, skel, "r_hand"):             # starts exactly where the forearm ends
            ...

    def far_arm(self, ctx, skel): ...

draw = shot.make_draw(Hero())
```

`charrig/skins/placeholder.py` is a full example and `charrig/skins/bones.py` a short one. If the hero has other
limb lengths, change `Proportions` in `charrig/skeleton.py`. The shot's keys were set for the current
proportions, so a different build needs its keys checked: the tests say where a limit is hit.

## What the rig does

| Part | How |
|---|---|
| Transforms | Every joint is parent x local, and local is only a turn and a move, so parts cannot separate |
| Hands | Left and right, with `relaxed`, `open`, `splay`, `point` and `grip`; any two can be mixed, and `turn` rolls the hand over |
| Arms | Set by angles, or sent to a point (`target`, `ik`), or anywhere between |
| Head | Tilt, turn and nod, plus a tuft that trails behind |
| Eyes | A gaze direction, or a scene point to look at; when the head catches up the eyes recentre by themselves |
| Lids | Each eye blinks alone; lids also widen and narrow |
| Mouth | 12 shapes (`rest`, `smile`, `oh`, `ee`, `fv` and others), all mixable |
| Feet | In contact, a foot turns about a fixed ground point: heel, ball or both. The ankle is worked out from it |
| Facing | `facing=-1` mirrors the pose and puts the character's left side nearest the viewer |

Out-of-range values are pulled to `LIMITS` in `charrig/pose.py`. Missing or nonfinite values raise
`RigInputError` naming the field, before anything is painted. If the hips are placed too far from a planted
foot, the hips move and the foot stays.

Every curve is a pure function of `t`. The delays (head behind eyes, tuft behind head) are worked out by
evaluating an earlier time, not by remembering the last frame.

## Timing of the shot

| Seconds | What happens |
|---|---|
| 0.52 | Eyes jump to the object. The head follows about 0.1 s later, then the chest |
| 1.04 to 1.16 | Squash: eyes shut, knees bend, hips go forward |
| 1.16 to 1.40 | Recoil: weight on the back foot, front toes up, hands up, then a settle |
| 2.42 to 2.90 | Step one, after the weight has moved onto the front foot |
| 3.04 to 3.52 | Step two |
| 4.10 to 4.50 | Crouch and wind back, then lunge. The object leaves at 4.37 and the fingers shut at about 4.5 |
| 4.70 | Tips too far forward and catches the balance |
| 5.30 | Looks up from the empty hand |

## Measured

Taken on 26 December 2026 in a 4-core cloud container (Xeon, 2.1 GHz), Python 3.13.18, cairo 1.18.0.

| What | Result |
|---|---|
| Drawing 180 frames at 1080 x 1920 | 1.3 s in one process, 7 ms a frame |
| The whole video command, encoding included | 4.2 s, 0.5 MB file |
| Planted-foot drift, from the joints | 5 x 10^-13 export pixels, the rounding error of the arithmetic |
| Planted-foot drift, found again from painted pixels | 0.005 export pixels at most, over 604 samples in 4 contacts |
| Closest the grip gets to the object's centre | 35 scene units; the object's radius is 13 |

For the pixel figure, `render.py measure` paints a dot at each contact point through the same transforms at
export size and finds its centre from the pixels. 0.005 is the precision of that method. A separate test checks
that the painted shoe sole is byte-identical across every frame in which the foot is flat.

## Limitations

- One three-quarter view. `head_turn` slides the features; it does not turn the head to a profile or a back view.
- Limbs are rigid tapered shapes with round joints. There is no cloth, no skin deformation and no collision, so an
  arm can cross the face. In the lunge the sleeve covers part of the mouth for about 0.2 s.
- The steps are keyed by hand. This is a foot planter, not a walk generator, and it assumes level ground.
- Repeated frames are byte-identical on one machine. Another cairo version may smooth edges differently.
- Mouth shapes cover common speech positions, but nothing here has been synced to a voice.
- Whether the acting feels natural is a judgement. The tests check order, wind-up, balance and arcs, not appeal.
