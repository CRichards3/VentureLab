"""Generate the sample GPX files. They are INVENTED: nobody ran or walked them, and none follows an official race course or a marked trail.
usage: python make_samples.py RAW_DIR TERRAIN_DIR OUT_DIR
 marathon: shortest paths through hand-picked waypoints on the San Francisco street graph (Overture), 3DEP elevations, simulated pacing.
 hikes:    least-cost path across the elevation grid with a slope penalty, simulated pacing."""
import sys, os, math, json, zlib, datetime as dt
import numpy as np, networkx as nx, shapely, pyarrow.parquet as pq
from shapely import from_wkb
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from places import PLACES
raw, tdir, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(26)

def resample(xy, step):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]; s = np.arange(0, d[-1], step); s = np.r_[s, d[-1]]
    return np.column_stack([np.interp(s, d, xy[:, 0]), np.interp(s, d, xy[:, 1])]), s

def write(fn, name, desc, lon, lat, ele, t, start):
    rows = [f'<trkpt lat="{a:.6f}" lon="{o:.6f}"><ele>{e:.1f}</ele><time>{(start + dt.timedelta(seconds=float(s))).strftime("%Y-%m-%dT%H:%M:%SZ")}</time></trkpt>' for a, o, e, s in zip(lat, lon, ele, t)]
    open(f"{out}/{fn}", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Hachure sample generator" xmlns="http://www.topografix.com/GPX/1/1">\n'
        f'<metadata><name>{name}</name><desc>{desc}</desc></metadata>\n<trk><name>{name}</name><trkseg>\n' + "\n".join(rows) + "\n</trkseg></trk>\n</gpx>\n")
    print(fn, len(rows), "pts")

# ---- marathon
from build_terrain_tiles import tile_elev
p = PLACES["san-francisco"]; kx = 111319.49 * math.cos(math.radians(p["lat"])); ky = 111132.95
t = pq.read_table(f"{raw}/san-francisco.segment.parquet", columns=["subtype", "class", "geometry"]).to_pydict()
ok = {"primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "pedestrian", "footway", "path", "cycleway"}
G = nx.Graph()
for st, c, w in zip(t["subtype"], t["class"], t["geometry"]):
    if st != "road" or c not in ok: continue
    a = shapely.get_coordinates(from_wkb(w)); a = np.column_stack([(a[:, 0] - p["lon"]) * kx, (a[:, 1] - p["lat"]) * ky])
    if np.abs(a).max() > 9000: continue
    f = 1.0 if c not in ("footway", "path", "cycleway") else 1.25
    k = [tuple(np.round(q / 2).astype(int)) for q in a]
    for u, v in zip(k, k[1:]):
        if u != v: G.add_edge(u, v, w=math.dist(u, v) * 2 * f)
G = G.subgraph(max(nx.connected_components(G), key=len)); N = np.array(G.nodes)
def near(lat, lon):
    q = np.array([(lon - p["lon"]) * kx, (lat - p["lat"]) * ky]) / 2
    return tuple(N[np.argmin(((N - q) ** 2).sum(1))].tolist())
way = [(37.7596, -122.4269), (37.7432, -122.4150), (37.7340, -122.4330), (37.7440, -122.4520), (37.7530, -122.4465), (37.7390, -122.4660), (37.7220, -122.4850),
       (37.7360, -122.5040), (37.7600, -122.5090), (37.7715, -122.4860), (37.7850, -122.5030), (37.7885, -122.4830), (37.8010, -122.4700), (37.8060, -122.4400), (37.8020, -122.4190),
       (37.8060, -122.4060), (37.7945, -122.3950), (37.7760, -122.3900), (37.7560, -122.3880), (37.7610, -122.3990), (37.7690, -122.4100), (37.7596, -122.4269)]
nodes = [near(*w) for w in way]; path = []
for u, v in zip(nodes, nodes[1:]):
    s = nx.astar_path(G, u, v, heuristic=lambda a, b: math.dist(a, b) * 2, weight="w"); path += s if not path else s[1:]
xy = np.array(path, float) * 2; L = np.hypot(*np.diff(xy, axis=0).T).sum(); print("loop length", L)
xy, s = resample(xy, 9.0)
if L < 42195: raise SystemExit("too short")
xy = gaussian_filter1d(xy, 1.2, axis=0) + gaussian_filter1d(rng.normal(0, 3.0, xy.shape), 6, axis=0)
R = 6371008.8; ex = math.radians(1) * R * math.cos(math.radians(p['lat'])) / kx; ey = math.radians(1) * R / ky      # measure on the sphere the app uses
s = np.r_[0, np.cumsum(np.hypot(*(np.diff(xy, axis=0) * [ex, ey]).T))]; keep = s <= 42200; xy, s = xy[keep], s[keep]
lon = p["lon"] + xy[:, 0] / kx; lat = p["lat"] + xy[:, 1] / ky
ele = gaussian_filter1d(tile_elev(raw, lon, lat), 5); ele = np.maximum(ele, 1.0)
gr = np.gradient(gaussian_filter1d(ele, 6), s); sk = s / 1000
pace = 318 + 900 * np.clip(gr, 0, .25) + 260 * np.clip(gr, -.12, 0) + 34 * np.clip((sk - 27) / 12, 0, 1) - 14 * (sk > 40) + gaussian_filter1d(rng.normal(0, 120, len(s)), 40)
sec = np.r_[0, np.cumsum(np.diff(s) / 1000 * pace[1:])]
write("made-up-marathon.gpx", "Made-up marathon (sample)", "Invented sample data. Not a real recording and not an official race course.", lon, lat, ele, sec, dt.datetime(2026, 10, 4, 14, 0))

# ---- hikes
def load(tid):
    ix = json.load(open(f"{tdir}/index.json"))["terrains"][tid]; b = zlib.decompress(open(f"{tdir}/{tid}.bin", "rb").read(), -15)
    n = ix["nx"] * ix["ny"]; vals = np.zeros(n, np.int64); i = 0
    for k in range(n):
        v = sh = 0
        while True:
            c = b[i]; i += 1; v |= (c & 127) << sh; sh += 7
            if c < 128: break
        vals[k] = (v >> 1) ^ -(v & 1)
    return ix, np.cumsum(np.cumsum(vals.reshape(ix["ny"], ix["nx"]), 0), 1) + ix["base"]
def least_cost(z, cell, pts, steep):
    ny, nx_ = z.shape; I = np.arange(ny * nx_).reshape(ny, nx_); r, c, w = [], [], []
    for dy, dx in [(0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (2, -1), (1, -2)]:
        ys, xs = slice(0, ny - dy), slice(max(0, -dx), nx_ - max(0, dx)); yd, xd = slice(dy, ny), slice(max(0, dx), nx_ - max(0, -dx))
        d = math.hypot(dx, dy) * cell; g = np.abs(z[yd, xd] - z[ys, xs]) / d
        r.append(I[ys, xs].ravel()); c.append(I[yd, xd].ravel()); w.append((d * (1 + (g / steep) ** 3)).ravel())
    M = coo_matrix((np.concatenate(w), (np.concatenate(r), np.concatenate(c))), shape=(ny * nx_,) * 2).tocsr(); path = []
    for a, b in zip(pts, pts[1:]):
        _, pr = dijkstra(M, directed=False, indices=I[a], return_predecessors=True); k = I[b]; s = [k]
        while k != I[a]: k = pr[k]; s.append(k)
        path += s[::-1] if not path else s[::-1][1:]
    return np.array([(k % nx_, k // nx_) for k in path], float)
def hike(tid, fn, name, pts, steep, start, dens=8.0):
    ix, z = load(tid); cell = ix["cell"]; kx = 111319.49 * math.cos(math.radians(ix["lat"]))
    ij = []
    for la, lo in pts: ij.append((int(round((ix["hy"] - (la - ix["lat"]) * ky) / cell)), int(round(((lo - ix["lon"]) * kx + ix["hx"]) / cell))))
    q = least_cost(z.astype(float), cell, ij, steep)
    q = gaussian_filter1d(q, 1.1, axis=0, mode="nearest"); xy = np.column_stack([q[:, 0] * cell - ix["hx"], ix["hy"] - q[:, 1] * cell]); xy, s = resample(xy, dens)
    xy += gaussian_filter1d(rng.normal(0, 14, xy.shape), 9, axis=0)
    el = map_coordinates(z.astype(float), [(ix["hy"] - xy[:, 1]) / cell, (xy[:, 0] + ix["hx"]) / cell], order=1); el = gaussian_filter1d(el, 4)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]; g = np.gradient(gaussian_filter1d(el, 5), s)
    v = 5.0 * np.exp(-3.0 * np.abs(g + .05)) / 3.6; sec = np.r_[0, np.cumsum(np.diff(s) / v[1:])]
    print(name, f"{s[-1]/1000:.1f} km, {el.min():.0f}-{el.max():.0f} m, {sec[-1]/3600:.1f} h")
    write(fn, name, "Invented sample data. Not a real recording, not a marked trail, not for navigation.", ix["lon"] + xy[:, 0] / kx, ix["lat"] + xy[:, 1] / ky, el, sec, start)
hike("grand-canyon", "made-up-canyon-crossing.gpx", "Made-up canyon day (sample)", [(36.0600, -112.0850), (36.0990, -112.0950), (36.0800, -112.1300), (36.0585, -112.1430)], .16, dt.datetime(2026, 4, 18, 12, 30))
hike("rainier", "made-up-ridge-day.gpx", "Made-up ridge day (sample)", [(46.7860, -121.7360), (46.8130, -121.7270), (46.8050, -121.7800), (46.7760, -121.7900)], .2, dt.datetime(2026, 8, 8, 13, 15))
