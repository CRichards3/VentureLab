"""2D transforms as (a, b, c, d, e, f): x' = a*x + c*y + e, y' = b*x + d*y + f. Same order as cairo."""
import math

IDENTITY = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


def mul(m, n):
    """Apply n first, then m (parent * local)."""
    a, b, c, d, e, f = m
    A, B, C, D, E, F = n
    return (a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D,
            a * E + c * F + e, b * E + d * F + f)


def local(x, y, degrees):
    """Rotate, then move. Positive degrees turn clockwise on screen because y points down."""
    r = math.radians(degrees)
    cos, sin = math.cos(r), math.sin(r)
    return (cos, sin, -sin, cos, x, y)


def apply(m, x, y):
    a, b, c, d, e, f = m
    return a * x + c * y + e, b * x + d * y + f


def invert_apply(m, x, y):
    a, b, c, d, e, f = m
    det = a * d - b * c
    x, y = x - e, y - f
    return (d * x - c * y) / det, (a * y - b * x) / det


def angle(m):
    return math.degrees(math.atan2(m[1], m[0]))


def mirror_x(x0):
    return (-1.0, 0.0, 0.0, 1.0, 2.0 * x0, 0.0)
