"""Planted feet. A foot is always either in contact or swinging between two contacts.

In contact, the foot turns about a fixed ground point: the ball when the heel is up (pitch above 0),
the heel when the toes are up (pitch below 0). The ankle is worked out from that point, so rolling
through a step cannot slide the foot. In a swing, the ankle leaves and arrives at the speed the roll
gives it, so there is no hitch at lift-off or landing.
"""
import math
from dataclasses import dataclass

from .curves import Track, hermite, smooth
from .pose import FootPose
from .skeleton import DEFAULT


@dataclass(frozen=True)
class Swing:
    lift: float      # time the ball leaves the ground
    land: float      # time the heel touches down
    to: float        # new flat-foot ankle x
    height: float = 26.0


class FootPlan:
    def __init__(self, x, ground, swings=(), pitch=Track((0, 0)), prop=DEFAULT):
        self.ground, self.pitch, self.prop, self.swings = ground, pitch, prop, tuple(swings)
        self.places = [x] + [s.to for s in self.swings]
        for a, b in zip(self.swings, self.swings[1:]):
            if b.lift <= a.land:
                raise ValueError("a foot must land before it lifts again")

    def _place(self, t):
        """(index of the current or last contact, swing under way or None)"""
        i = 0
        for s in self.swings:
            if t <= s.lift:
                return i, None
            if t < s.land:
                return i, s
            i += 1
        return i, None

    def contact(self, t):
        """(which points hold the ground, their fixed scene positions), or None in the air."""
        i, swing = self._place(t)
        if swing:
            return None
        deg, x = self.pitch(t), self.places[i]
        names = ("heel", "ball") if abs(deg) < 1e-9 else ("ball",) if deg > 0 else ("heel",)
        return {n: (x + getattr(self.prop, n)[0], self.ground) for n in names}

    def intervals(self, end):
        """[(start, stop)] of every contact up to `end`."""
        edges = [0.0] + [v for s in self.swings for v in (s.lift, s.land)] + [end]
        return list(zip(edges[::2], edges[1::2]))

    def _planted(self, i, deg):
        px, py = self.prop.ball if deg > 0 else self.prop.heel
        r = math.radians(deg)
        c, s = math.cos(r), math.sin(r)
        return (self.places[i] + px - (c * px - s * py), self.ground - (s * px + c * py))

    def pose(self, t):
        i, swing = self._place(t)
        deg = self.pitch(t)
        if not swing:
            return FootPose(self._planted(i, deg), deg, -max(deg, 0.0))
        span, e = swing.land - swing.lift, 1e-4
        a, b = self._planted(i, self.pitch(swing.lift)), self._planted(i + 1, self.pitch(swing.land))
        a0 = self._planted(i, self.pitch(swing.lift - e))
        b1 = self._planted(i + 1, self.pitch(swing.land + e))
        u = (t - swing.lift) / span
        up = swing.height * 16 * (u * (1 - u)) ** 2
        x, y = (hermite(a[k], b[k], (a[k] - a0[k]) / e * span, (b1[k] - b[k]) / e * span, u) for k in (0, 1))
        return FootPose((x, y - up), deg, -max(deg, 0.0) * (1 - smooth(u, 0.0, 0.45)))
