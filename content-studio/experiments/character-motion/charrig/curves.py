"""Animation curves. Every curve is a pure function of time: no state, no clock, no random numbers."""
import math
from bisect import bisect_right

from .errors import finite


def clamp(v, lo, hi):
    return lo if v < lo else hi if v > hi else v


def lerp(a, b, w):
    return a + (b - a) * w


def smooth(t, t0, t1):
    """0 before t0, 1 after t1, smooth between."""
    u = clamp((t - t0) / (t1 - t0), 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)


class Track:
    """Monotone cubic through (time, value) keys.

    It never overshoots a key, so a held pose holds and a limit that the keys respect is respected
    everywhere. It passes through in-between keys without stopping. Overshoot is added on purpose
    with `spring`.
    """

    def __init__(self, *keys):
        self.t = [finite(k[0], "key time") for k in keys]
        self.v = [finite(k[1], "key value") for k in keys]
        if not keys or any(b <= a for a, b in zip(self.t, self.t[1:])):
            raise ValueError("Track needs keys in increasing time order")
        n = len(keys)
        h = [b - a for a, b in zip(self.t, self.t[1:])]
        s = [(b - a) / dt for a, b, dt in zip(self.v, self.v[1:], h)]
        self.m = [0.0] * n
        for i in range(1, n - 1):
            if s[i - 1] * s[i] > 0:
                w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
                self.m[i] = (w1 + w2) / (w1 / s[i - 1] + w2 / s[i])

    def __call__(self, t):
        if t <= self.t[0]:
            return self.v[0]
        if t >= self.t[-1]:
            return self.v[-1]
        i = bisect_right(self.t, t) - 1
        h = self.t[i + 1] - self.t[i]
        return hermite(self.v[i], self.v[i + 1], self.m[i] * h, self.m[i + 1] * h, (t - self.t[i]) / h)

    def rate(self, t, dt=1e-4):
        return (self(t + dt) - self(t - dt)) / (2 * dt)


def hermite(a, b, ma, mb, u):
    """Cubic from a to b with end slopes ma and mb, u in 0..1."""
    u2, u3 = u * u, u * u * u
    return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * mb


def spring(t, t0, size, hz, decay):
    """Follow-through after a hit at t0: starts at zero, swings to about `size`, dies away."""
    if t <= t0:
        return 0.0
    u = t - t0
    return size * math.exp(-decay * u) * math.sin(2 * math.pi * hz * u)


def blink(t, *starts, close=0.07, hold=0.03, reopen=0.14):
    """1 is shut. Lids fall faster than they rise."""
    shut = 0.0
    for t0 in starts:
        a = t0 + close
        shut = max(shut, smooth(t, t0, a) * (1.0 - smooth(t, a + hold, a + hold + reopen)))
    return shut
