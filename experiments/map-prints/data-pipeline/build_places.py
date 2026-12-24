"""Turn raw Overture parquet into one compact binary per place.
usage: python build_places.py RAW_DIR OUT_DIR
Projection: local equirectangular around the place centre, metres, y up. Coordinates are stored on a 2 m lattice.

Layers in each file (see src/data/decode.ts for the reader):
  streets0..5  polylines inside the core box, by class: 0 motorway/trunk 1 primary 2 secondary 3 tertiary 4 residential 5 pedestrian
  ring0..3     main roads outside the core box (coarser) - only used for the horizon and for route context
  water        polygons, core box, 3 m tolerance
  waterRing    polygons, whole ring box, 25 m tolerance
  parks        polygons, core box
  blocks       city blocks: polygonised street centre lines minus water and parks, + 1 attribute byte = bearing 0..89
"""
import sys, os, math, json, zlib, base64, struct
import numpy as np, shapely, pyarrow.parquet as pq
from shapely import from_wkb, box, STRtree
from shapely.ops import linemerge, polygonize, unary_union
from shapely.geometry import MultiLineString, Polygon, MultiPolygon, LineString
from places import PLACES, RELEASE
from encode import W, Q, parts, encode_paths, lines_layer, polys_layer, lattice

raw, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
CLASS = {"motorway": 0, "trunk": 0, "primary": 1, "secondary": 2, "tertiary": 3, "residential": 4,
         "unclassified": 4, "living_street": 4, "pedestrian": 5}

def bearing(poly):
    c = np.asarray(poly.exterior.coords); d = np.diff(c, axis=0); L = np.hypot(d[:, 0], d[:, 1])
    a = np.arctan2(d[:, 1], d[:, 0]) * 4
    t = math.atan2((np.sin(a) * L).sum(), (np.cos(a) * L).sum()) / 4
    return int(round(math.degrees(t))) % 90

index = {}
for pid, p in PLACES.items():
    kx = 111319.49 * math.cos(math.radians(p["lat"])); ky = 111132.95
    def load(layer, cols):
        t = pq.read_table(f"{raw}/{pid}.{layer}.parquet", columns=cols + ["geometry"]).to_pydict()
        g = from_wkb(t["geometry"])
        g = shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - p["lon"]) * kx, (c[:, 1] - p["lat"]) * ky]))
        return t, g
    core = box(-p["hx"] * 1000, -p["hy"] * 1000, p["hx"] * 1000, p["hy"] * 1000)
    ringb = box(-p["ring"] * 1000, -p["ring"] * 1000, p["ring"] * 1000, p["ring"] * 1000)
    t, g = load("segment", ["subtype", "class"])
    by = {k: [] for k in range(6)}
    for st, c, geom in zip(t["subtype"], t["class"], g):
        if st == "road" and c in CLASS: by[CLASS[c]].append(geom)
    stats = {}; w = W()
    allcore = []
    for k in range(6):
        inside = [x for x in shapely.intersection(np.array(by[k], dtype=object), core) if not x.is_empty] if by[k] else []
        inside = [l for x in inside for l in parts(x, "LineString")]
        allcore += inside if k < 6 else []
        lay = lines_layer(inside, 2.5); stats[f"streets{k}"] = len(lay); encode_paths(w, lay)
    ringarea = ringb.difference(core)
    for k in range(4):
        o = [x for x in shapely.intersection(np.array(by[k], dtype=object), ringarea) if not x.is_empty] if by[k] else []
        lay = lines_layer([l for x in o for l in parts(x, "LineString")], 9, 60); stats[f"ring{k}"] = len(lay); encode_paths(w, lay)
    t, g = load("water", ["subtype", "class"])
    wat = []
    for st, c, geom in zip(t["subtype"], t["class"], g):
        if st in ("human_made", "spring") or c in ("wastewater", "basin", "cape"): continue
        wat += parts(geom, "Polygon")
    wat = unary_union([x.buffer(0) for x in wat])
    wcore = wat.intersection(core)
    lay = polys_layer(parts(wcore, "Polygon"), 3, 600); stats["water"] = len(lay); encode_paths(w, lay)
    lay = polys_layer(parts(wat.intersection(ringb), "Polygon"), 25, 20000); stats["waterRing"] = len(lay); encode_paths(w, lay)
    t, g = load("land_use", ["subtype", "class"])
    pk = []
    for st, c, geom in zip(t["subtype"], t["class"], g):
        if st == "park" and c != "dog_park" or c in ("cemetery", "golf_course", "nature_reserve", "recreation_ground", "zoo") or st == "protected":
            pk += parts(geom, "Polygon")
    parks = unary_union([x.buffer(0) for x in pk]).intersection(core).difference(wcore)
    parks = parks.buffer(-1).buffer(1)
    lay = polys_layer([x for x in parts(parks, "Polygon") if x.area > 2500], 3, 2000); stats["parks"] = len(lay); encode_paths(w, lay)
    noded = unary_union(allcore + [core.exterior] + [l for x in parts(wcore, "Polygon") for l in [LineString(x.exterior.coords)]])
    blocks = []; att = []
    cut = unary_union([wcore.buffer(1), parks.buffer(1)]); shapely.prepare(cut)
    for b in polygonize(noded):
        if b.area < 250 or 4 * b.area / b.length < 14: continue
        if cut.intersects(b): b = b.difference(cut)
        for q in parts(b, "Polygon"):
            if q.area < 250 or 4 * q.area / q.length < 12: continue
            s = polys_layer([q], 2.2, 200)
            for r in s: blocks.append(r); att.append(bearing(q))
    stats["blocks"] = len(blocks); encode_paths(w, blocks, att)
    comp = zlib.compress(bytes(w.b), 9)[2:-4]
    open(f"{out}/{pid}.bin", "wb").write(comp)
    index[pid] = dict(id=pid, name=p["name"], region=p["region"], lon=p["lon"], lat=p["lat"], hx=p["hx"] * 1000, hy=p["hy"] * 1000, ring=p["ring"] * 1000, counts=stats)
    print(pid, len(w.b), "->", len(comp), stats, flush=True)
json.dump(dict(release=RELEASE, quantum=Q, places=index), open(f"{out}/index.json", "w"), indent=1)
