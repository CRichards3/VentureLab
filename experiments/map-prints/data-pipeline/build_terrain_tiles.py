"""Bilinear elevation lookup straight from AWS terrarium z13 tiles (used only to give the sample marathon its hills)."""
import os, math, ssl, urllib.request, numpy as np
from PIL import Image
Z = 13; ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CA_FILE"))
def tile_elev(raw, lon, lat):
    X = (lon + 180) / 360 * 2 ** Z * 256 - .5; Y = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 2 ** Z * 256 - .5; cache = {}
    def px(x, y):
        k = (x // 256, y // 256)
        if k not in cache:
            f = f"{raw}/tiles/{Z}_{k[0]}_{k[1]}.png"
            if not os.path.exists(f): open(f, "wb").write(urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{k[0]}/{k[1]}.png", context=ctx).read())
            a = np.asarray(Image.open(f).convert("RGB")).astype(float); cache[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        return cache[k][y % 256, x % 256]
    r = []
    for x, y in zip(X, Y):
        i, j = int(x), int(y); u, v = x - i, y - j
        r.append((px(i, j) * (1 - u) + px(i + 1, j) * u) * (1 - v) + (px(i, j + 1) * (1 - u) + px(i + 1, j + 1) * u) * v)
    return np.array(r)
