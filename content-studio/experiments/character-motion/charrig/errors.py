import math


class RigInputError(ValueError):
    """A pose or time value the rig refuses. The message names the field."""


def finite(value, name):
    """Return value as a float, or raise naming the field. Missing, text and bool are refused."""
    if value is None:
        raise RigInputError(f"{name} is missing")
    if isinstance(value, (bool, str, bytes)):
        raise RigInputError(f"{name} must be a number, got {value!r}")
    try:
        v = float(value)
    except (TypeError, ValueError):
        raise RigInputError(f"{name} must be a number, got {value!r}") from None
    if not math.isfinite(v):
        raise RigInputError(f"{name} is not finite ({v})")
    return v


def finite_point(value, name):
    if value is None:
        raise RigInputError(f"{name} is missing")
    try:
        x, y = value
    except (TypeError, ValueError):
        raise RigInputError(f"{name} must be an (x, y) pair, got {value!r}") from None
    return finite(x, name + ".x"), finite(y, name + ".y")
