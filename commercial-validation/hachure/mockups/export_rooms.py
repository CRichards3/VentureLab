"""Rendered rooms -> small pictures with a blank print, plus where the print sits (percent of the picture). Usage: export_rooms.py <out folder> <rooms folder> [another rooms folder, later ones win]"""
import sys, json, glob, os
from place_art import load_exr, compose, Image
out, idx = sys.argv[1], {}
for d in sys.argv[2:]:
    for f in sorted(glob.glob(d + '/*-*.exr')):
        k = os.path.basename(f)[:-4]; r = load_exr(f); h, w, _ = r.shape; c = json.load(open(f[:-4] + '.json')); im = compose(r, c); im.resize((min(1600, w), min(1600, w) * h // w), Image.LANCZOS).save(f'{out}/{k}-blank.webp', quality=82, method=6); xs, ys = [p[0] for p in c], [p[1] for p in c]; idx[k] = [round(v, 3) for v in (min(xs) / w * 100, min(ys) / h * 100, (max(xs) - min(xs)) / w * 100, (max(ys) - min(ys)) / h * 100)]
json.dump(idx, open(out + '/index.json', 'w'), indent=1); print(idx)
