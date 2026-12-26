"""The only thing a character has to provide: draw(ctx, skeleton).

A skin reads joints and the face; it never changes them and never decides timing. To swap in another
hero, subclass Skin, list the parts back to front, and draw each one in its joint's own space.
"""
import math
from contextlib import contextmanager

import cairocffi as cairo


class Skin:
    parts = ()                   # method names, back to front

    def draw(self, ctx, skel):
        for name in self.parts:
            ctx.save()
            try:
                getattr(self, name)(ctx, skel)
            finally:
                ctx.restore()


@contextmanager
def joint(ctx, skel, name):
    """Draw inside a joint's own space."""
    ctx.save()
    try:
        ctx.transform(cairo.Matrix(*skel.world[name]))
        yield ctx
    finally:
        ctx.restore()


def hexa(s):
    return tuple(int(s[i:i + 2], 16) / 255 for i in (1, 3, 5))


def shade(rgb, k):
    """k below 1 darkens, above 1 moves toward white."""
    return tuple(c * k for c in rgb) if k <= 1 else tuple(c + (1 - c) * (k - 1) for c in rgb)


def fill(ctx, rgb, line=None, width=2.2):
    ctx.set_source_rgb(*rgb)
    if line is None:
        ctx.fill()
        return
    ctx.fill_preserve()
    ctx.set_source_rgb(*line)
    ctx.set_line_width(width)
    ctx.stroke()


def ellipse(ctx, x, y, rx, ry):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(max(rx, 1e-3), max(ry, 1e-3))
    ctx.new_sub_path()
    ctx.arc(0, 0, 1, 0, 2 * math.pi)
    ctx.restore()


def capsule(ctx, length, r0, r1):
    """A tapered limb along +x with round ends, centred on both joints."""
    k = math.acos(max(-1.0, min(1.0, (r0 - r1) / length)))
    ctx.new_sub_path()
    ctx.arc(length, 0, r1, -k, k)
    ctx.arc(0, 0, r0, k, 2 * math.pi - k)
    ctx.close_path()


def blob(ctx, pts):
    """Smooth closed curve through points."""
    n = len(pts)
    ctx.move_to(*pts[0])
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        ctx.curve_to(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                     p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, *p2)
    ctx.close_path()
