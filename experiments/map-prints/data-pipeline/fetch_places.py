"""Fetch raw Overture Maps features for each place from the public S3 bucket.
usage: python fetch_places.py RAW_DIR [place ...]     (needs pyarrow; anonymous access, no key)
Set SSL_CA_FILE if you sit behind a TLS-inspecting proxy; HTTPS_PROXY is honoured."""
import os, sys, time, math
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
from places import PLACES, RELEASE

proxy = os.environ.get("HTTPS_PROXY", "").replace("https://", "http://") or None
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=proxy, tls_ca_file_path=os.environ.get("SSL_CA_FILE"))
ROOT = f"overturemaps-us-west-2/release/{RELEASE}"
LAYERS = {
    "segment": (f"{ROOT}/theme=transportation/type=segment/", ["id", "geometry", "subtype", "class", "subclass", "names", "sources"]),
    "water": (f"{ROOT}/theme=base/type=water/", ["id", "geometry", "subtype", "class", "sources"]),
    "land_use": (f"{ROOT}/theme=base/type=land_use/", ["id", "geometry", "subtype", "class", "sources"]),
}
raw = sys.argv[1]; which = sys.argv[2:] or list(PLACES)
os.makedirs(raw, exist_ok=True)
for layer, (path, cols) in LAYERS.items():
    data = ds.dataset(path, filesystem=s3)
    for pid in which:
        out = f"{raw}/{pid}.{layer}.parquet"
        if os.path.exists(out): continue
        p = PLACES[pid]; t = time.time()
        dy = p["ring"] / 111.2; dx = dy / math.cos(math.radians(p["lat"]))
        b = (p["lon"] - dx, p["lat"] - dy, p["lon"] + dx, p["lat"] + dy)
        f = ((pc.field("bbox", "xmin") < b[2]) & (pc.field("bbox", "xmax") > b[0]) &
             (pc.field("bbox", "ymin") < b[3]) & (pc.field("bbox", "ymax") > b[1]))
        tab = data.to_table(columns=cols, filter=f)
        pq.write_table(tab, out)
        print(pid, layer, tab.num_rows, f"{time.time()-t:.0f}s", flush=True)
