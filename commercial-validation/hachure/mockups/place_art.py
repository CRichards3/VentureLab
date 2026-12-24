"""Puts a drawing into a rendered room, keeping that room's light. Usage: place_art.py <rooms folder> <room-shape> <art image or -> <out.jpg> [width]"""
import sys, json, numpy as np
from PIL import Image
def load_exr(path):
    import bpy; im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()
to_lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); to_s = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 1e-9, None) ** (1 / 2.4) - .055)
def tone(x, knee=.72): x = np.clip(x, 0, None); return np.where(x < knee, x, knee + (1 - knee) * (1 - np.exp(-(x - knee) / (1 - knee))))
def homography(src, dst):
    A = [];
    for (x, y), (u, v) in zip(src, dst): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y, -u], [0, 0, 0, x, y, 1, -v * x, -v * y, -v]]
    return np.linalg.svd(np.array(A, float))[2][-1].reshape(3, 3)
def compose(room, corners, art=None):
    """room: linear light. The blank print has a reflectance of 0.8, so dividing by it leaves the light that falls on the paper."""
    h, w, _ = room.shape; c = np.array(corners); cx, cy = c.mean(0); x0, x1, y0, y1 = c[:, 0].min(), c[:, 0].max(), c[:, 1].min(), c[:, 1].max(); pad = (x1 - x0) * .1
    patch = room[int(y0 + pad):int(y1 - pad), int(x0 + pad):int(x1 - pad)]; level = np.percentile(patch.mean(-1), 60) / .8; gain = .86 / level; img = room * gain
    if art is not None:
        S = 2; H = homography([(0, 0), (1, 0), (1, 1), (0, 1)], corners); inv = np.linalg.inv(H); X0, X1, Y0, Y1 = int(x0) - 2, int(x1) + 3, int(y0) - 2, int(y1) + 3; ys, xs = np.mgrid[0:(Y1 - Y0) * S, 0:(X1 - X0) * S]; p = np.stack([xs / S + X0 + .5 / S, ys / S + Y0 + .5 / S, np.ones_like(xs, float)], -1) @ inv.T; u, v = p[..., 0] / p[..., 2], p[..., 1] / p[..., 2]; inside = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)
        tw = int((x1 - x0) * S); a = to_lin(np.asarray(art.convert('RGB').resize((tw, round(tw * art.height / art.width)), Image.LANCZOS), np.float32) / 255); ah, aw, _ = a.shape; fx, fy = np.clip(u, 0, 1) * (aw - 1), np.clip(v, 0, 1) * (ah - 1); ix, iy = np.clip(fx.astype(int), 0, aw - 2), np.clip(fy.astype(int), 0, ah - 2); dx, dy = (fx - ix)[..., None], (fy - iy)[..., None]; col = (a[iy, ix] * (1 - dx) + a[iy, ix + 1] * dx) * (1 - dy) + (a[iy + 1, ix] * (1 - dx) + a[iy + 1, ix + 1] * dx) * dy
        down = lambda q: q.reshape(Y1 - Y0, S, X1 - X0, S, -1).mean((1, 3)); m = down(inside.astype(np.float32)); col = down(col * inside[..., None]) / np.clip(m, 1e-6, None); reg = img[Y0:Y1, X0:X1]; light = reg / .8; img[Y0:Y1, X0:X1] = reg * (1 - m) + light * (col * .94 + .004) * m
    return Image.fromarray((np.clip(to_s(tone(img)), 0, 1) * 255 + .5).astype(np.uint8))
if __name__ == '__main__':
    d, rs, art, out = sys.argv[1:5]; im = compose(load_exr(f'{d}/{rs}.exr'), json.load(open(f'{d}/{rs}.json')), None if art == '-' else Image.open(art))
    if len(sys.argv) > 5: im = im.resize((int(sys.argv[5]), int(sys.argv[5]) * im.height // im.width), Image.LANCZOS)
    im.save(out, quality=90)
