"""Fetch AWS Terrain Tiles (terrarium PNG, z13), resample to a 32 m local grid, add water outlines from Overture, bake.
usage: python build_terrain.py RAW_DIR OUT_DIR      (HTTPS_PROXY / SSL_CA_FILE honoured)
All three areas are in the conterminous US at z13, where the tile set's source is USGS 3DEP (public domain); see DATA_LICENSES.md."""
import sys, os, math, json, io, zlib, urllib.request, ssl
import numpy as np, shapely
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc
from shapely import from_wkb, box
from shapely.ops import unary_union
from places import RELEASE
raw, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); os.makedirs(f"{raw}/tiles", exist_ok=True)
TERRAINS = {
    "rainier": dict(name="Mount Rainier", region="Washington", lon=-121.7600, lat=46.8520, hx=7.68, hy=10.24),
    "grand-canyon": dict(name="Grand Canyon", region="Arizona", lon=-112.1150, lat=36.0900, hx=7.68, hy=10.24),
    "crater-lake": dict(name="Crater Lake", region="Oregon", lon=-122.1080, lat=42.9400, hx=7.68, hy=10.24),
}
Z = 13; CELL = 32.0
ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CA_FILE"))
srcs = {}
def tile(x, y):
    f = f"{raw}/tiles/{Z}_{x}_{y}.png"
    if not os.path.exists(f):
        with urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{x}/{y}.png", context=ctx) as r:
            srcs[r.headers.get("x-amz-meta-x-imagery-sources", "?")] = 1
            open(f, "wb").write(r.read())
    a = np.asarray(Image.open(f).convert("RGB")).astype(float)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
def mosaic(b):
    fx = lambda lon: (lon + 180) / 360 * 2 ** Z
    fy = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2 ** Z
    x0, x1, y0, y1 = int(fx(b[0])) , int(fx(b[2])), int(fy(b[3])), int(fy(b[1]))
    m = np.block([[tile(x, y) for x in range(x0, x1 + 1)] for y in range(y0, y1 + 1)])
    return m, x0, y0
proxy = os.environ.get("HTTPS_PROXY", "").replace("https://", "http://") or None
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=proxy, tls_ca_file_path=os.environ.get("SSL_CA_FILE"))
wds = ds.dataset(f"overturemaps-us-west-2/release/{RELEASE}/theme=base/type=water/", filesystem=s3)
from encode import W, encode_paths, polys_layer, lines_layer, parts
index = {}
for tid, t in TERRAINS.items():
    kx = 111319.49 * math.cos(math.radians(t["lat"])); ky = 111132.95
    nx = int(t["hx"] * 2000 / CELL) + 1; ny = int(t["hy"] * 2000 / CELL) + 1
    X = np.linspace(-t["hx"] * 1000, t["hx"] * 1000, nx); Y = np.linspace(t["hy"] * 1000, -t["hy"] * 1000, ny)
    lon = t["lon"] + X / kx; lat = t["lat"] + Y / ky
    b = (lon[0] - .004, lat[-1] - .004, lon[-1] + .004, lat[0] + .004)
    m, tx, ty = mosaic(b)
    m = gaussian_filter(m, 0.7)
    px = ((lon + 180) / 360 * 2 ** Z - tx) * 256 - .5
    py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 2 ** Z - ty) * 256 - .5
    g = map_coordinates(m, np.meshgrid(py, px, indexing="ij"), order=3, mode="nearest")
    lo = math.floor(g.min()); q = np.round((g - lo)).astype(np.int32)      # 1 m vertical steps
    # row-wise 2-D predictor, zigzag, little-endian u16
    p = q.copy(); p[1:, 1:] = q[1:, 1:] - q[1:, :-1] - q[:-1, 1:] + q[:-1, :-1]; p[0, 1:] = q[0, 1:] - q[0, :-1]; p[1:, 0] = q[1:, 0] - q[:-1, 0]
    z = ((p << 1) ^ (p >> 31)).astype(np.uint32)
    w = W()
    for v in z.ravel().tolist(): w.u(v)
    f = ((pc.field("bbox", "xmin") < b[2]) & (pc.field("bbox", "xmax") > b[0]) & (pc.field("bbox", "ymin") < b[3]) & (pc.field("bbox", "ymax") > b[1]))
    wt = wds.to_table(columns=["geometry", "subtype", "class"], filter=f).to_pydict()
    geo = shapely.transform(from_wkb(wt["geometry"]), lambda c: np.column_stack([(c[:, 0] - t["lon"]) * kx, (c[:, 1] - t["lat"]) * ky]))
    area = box(-t["hx"] * 1000, -t["hy"] * 1000, t["hx"] * 1000, t["hy"] * 1000)
    polys = [q for x in geo for q in parts(x, "Polygon")]
    polys = [q for q in parts(unary_union([x.buffer(0) for x in polys]).intersection(area), "Polygon") if q.area > 30000]
    streams = [l for x, s in zip(geo, wt["subtype"]) if s in ("stream", "river") for l in parts(x.intersection(area), "LineString")]
    wl = polys_layer(polys, 6, 20000); encode_paths(w, wl)
    sl = lines_layer(streams, 12, 900); encode_paths(w, sl)
    comp = zlib.compress(bytes(w.b), 9)[2:-4]; open(f"{out}/{tid}.bin", "wb").write(comp)
    index[tid] = dict(id=tid, name=t["name"], region=t["region"], lon=t["lon"], lat=t["lat"], hx=t["hx"] * 1000, hy=t["hy"] * 1000, nx=nx, ny=ny, cell=CELL, base=lo, min=int(g.min()), max=int(round(g.max())), water=len(wl), streams=len(sl))
    print(tid, nx, ny, g.min(), g.max(), len(comp), len(wl), len(sl), flush=True)
fam = sorted({s.strip().split("/")[0] for k in srcs for s in k.split(",")}); print("tile sources:", fam)
json.dump(dict(release=RELEASE, zoom=Z, demSources=fam, terrains=index), open(f"{out}/index.json", "w"), indent=1)
