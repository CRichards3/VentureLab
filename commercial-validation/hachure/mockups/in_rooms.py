"""Listing pictures in our modelled rooms, 2000 x 1500. usage: in_rooms.py <rooms folder> <art folder> <out folder> [listing ...]"""
import sys, os, json
import numpy as np
from place_art import load_exr, compose, Image
ROOMS = {'winnipesaukee': ('cabin', 'ledge'), 'squam': ('ledge', 'cabin'), 'ozarks': ('cabin', 'sofa'), 'moosehead': ('ledge', 'cabin'), 'tahoe': ('sofa', 'ledge'), 'cape-cod': ('desk', 'ledge'), 'mount-washington': ('ledge', 'sofa'), 'corner': ('night', 'ledge'), 'moon': ('night', 'ledge'), 'two-homes': ('sofa', 'night'), 'front-door': ('desk', 'ledge'), 'three-addresses': ('desk', 'sofa')}
def view(room, c, zoom, W=2000):
    """Crops the room around the print (zoom = how much of the width the print should fill) and enlarges it before the drawing goes in, so that the drawing stays sharp."""
    h, w, _ = room.shape; xs, ys = [p[0] for p in c], [p[1] for p in c]; cw = min(w, max((max(xs) - min(xs)) / zoom, (max(ys) - min(ys)) / .8 * 4 / 3)); ch = cw * .75; x = min(max(0, (min(xs) + max(xs)) / 2 - cw / 2), w - cw); y = min(max(0, (min(ys) + max(ys)) / 2 - ch * .43), h - ch); k = W / cw
    big = np.stack([np.asarray(Image.fromarray(room[..., i]).resize((W, W * 3 // 4), Image.BICUBIC, box=(x, y, x + cw, y + ch))) for i in range(3)], -1); return big, [((a - x) * k, (b - y) * k) for a, b in c]
rooms, art, out, *only = sys.argv[1:]; todo = {}
for k, (a, b) in ROOMS.items():
    if only and k not in only: continue
    w, h = Image.open(f'{art}/{k}/0.jpg').size; s = 'square' if w == h else 'landscape' if w > h else 'portrait'; todo.setdefault(f'{a}-{s}', []).append((k, '01-room', .31)); todo.setdefault(f'{b}-{s}', []).append((k, '07-room', .25))
for r, jobs in todo.items():
    if not os.path.exists(f'{rooms}/{r}.exr') or os.path.getmtime(f'{rooms}/{r}.exr') < os.path.getmtime(f'{rooms}/{r}.json'): print('waiting for', r); continue
    im, c = load_exr(f'{rooms}/{r}.exr'), json.load(open(f'{rooms}/{r}.json'))
    for k, n, z in jobs: os.makedirs(f'{out}/{k}', exist_ok=True); v, cc = view(im, c, z); compose(v, cc, Image.open(f'{art}/{k}/0.jpg')).save(f'{out}/{k}/{n}.jpg', quality=88)
    print(r, len(jobs))
