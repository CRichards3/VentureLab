"""Binary path encoding shared by the two build scripts: 2 m lattice, morton-sorted, delta zigzag varints."""
import numpy as np
from shapely.ops import linemerge, unary_union
from shapely.geometry import Polygon
Q = 2.0

def parts(g, kind):
    if g is None or g.is_empty: return []
    if g.geom_type == kind: return [g]
    if hasattr(g, "geoms"): return [p for q in g.geoms for p in parts(q, kind)]
    return []

def morton(x, y):
    r = 0; x = int(x) & 0xFFFF; y = int(y) & 0xFFFF
    for i in range(16): r |= ((x >> i) & 1) << (2 * i) | ((y >> i) & 1) << (2 * i + 1)
    return r

class W:
    def __init__(s): s.b = bytearray()
    def u(s, v):
        while v > 127: s.b.append(v & 127 | 128); v >>= 7
        s.b.append(v)
    def z(s, v): s.u((v << 1) ^ (v >> 63))

def lattice(coords):
    a = np.round(np.asarray(coords)[:, :2] / Q).astype(int)
    keep = np.ones(len(a), bool); keep[1:] = np.any(a[1:] != a[:-1], axis=1)
    return a[keep]

def encode_paths(w, rings_list, attrs=None):
    """rings_list: list of features, each a list of rings/lines (int arrays)."""
    order = sorted(range(len(rings_list)), key=lambda i: morton(rings_list[i][0][0][0] + 20000, rings_list[i][0][0][1] + 20000))
    w.u(len(order)); px = py = 0
    for i in order:
        f = rings_list[i]
        w.u(len(f))
        if attrs is not None: w.b.append(int(attrs[i]))
        for r in f:
            w.u(len(r))
            for x, y in r.tolist():
                w.z(x - px); w.z(y - py); px, py = x, y

def lines_layer(geoms, tol, minlen=8):
    if not geoms: return []
    m = unary_union(geoms)
    m = linemerge(m) if m.geom_type == "MultiLineString" else m
    res = []
    for l in parts(m, "LineString"):
        if l.length < minlen: continue
        a = lattice(l.simplify(tol).coords)
        if len(a) > 1: res.append([a])
    return res

def polys_layer(polys, tol, minarea):
    res = []; attrs = []
    for p in polys:
        p = p.simplify(tol)
        for q in parts(p if p.is_valid else p.buffer(0), "Polygon"):
            if q.area < minarea: continue
            rings = [lattice(q.exterior.coords)[:-1]] + [lattice(h.coords)[:-1] for h in q.interiors if Polygon(h).area > minarea]
            rings = [r for r in rings if len(r) > 2]
            if rings: res.append(rings)
    return res

