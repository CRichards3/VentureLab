"""Takes the real maker's name off the demo products, because every brand in the portfolio is invented.
Amazon Berkeley Objects licenses the photos, not Amazon's trademarks. Already run on the photos here; running it twice does no harm.
Each patch is filled from the surface beside it, along the grain. Nothing else in the photo changes. Needs opencv-python-headless and numpy."""
import cv2, numpy as np, pathlib
H = pathlib.Path(__file__).parent
# photo, corners clockwise from start-top, direction to blend in, soft edge in px
P = [('oven/photos/0', [(892, 32), (1074, 24), (1074, 42), (892, 52)], 'v', 1), ('oven/photos/2', [(603, 25), (758, 17), (758, 29), (603, 39)], 'v', 1),
     ('suitcase/photos/5', [(1456, 1089), (1582, 1071), (1582, 1101), (1456, 1117)], 'v', 2), ('suitcase/photos/2', [(936, 642), (1022, 641), (1022, 655), (936, 656)], 'v', 1), ('suitcase/photos/2', [(941, 839), (1024, 839), (1024, 857), (941, 857)], 'v', 1),
     ('pen/photos/2', [(446, 1118), (604, 1262), (580, 1290), (425, 1148)], 'h', 1),
     ('backpack/photos/2', [(413, 1211), (447, 1223), (447, 1246), (413, 1240)], 'v', 1), ('shoe/photos/5', [(112, 243), (152, 243), (142, 308), (102, 308)], 'h', 1), ('shoe/photos/2', [(108, 139), (124, 139), (123, 200), (110, 200)], 'v', 1)]
rng = np.random.default_rng(7)
for name, q, way, soft in P:
    f = H / f'{name}.webp'; im = cv2.imread(str(f), cv2.IMREAD_UNCHANGED); rgb = im[..., :3].astype(np.float32)
    M = cv2.getPerspectiveTransform(np.float32(q), np.float32([(0, 0), (1, 0), (1, 1), (0, 1)])); I = np.linalg.inv(M)
    x0, y0 = np.min(q, 0); x1, y1 = np.max(q, 0); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); D = np.stack([X, Y, np.ones_like(X)], -1) @ M.T; U, V = D[..., 0] / D[..., 2], D[..., 1] / D[..., 2]
    def at(u, v):
        S = np.stack([u, v, np.ones_like(u)], -1) @ I.T; return cv2.remap(rgb, (S[..., 0] / S[..., 2]).astype(np.float32), (S[..., 1] / S[..., 2]).astype(np.float32), cv2.INTER_LINEAR)
    w, h = np.hypot(*np.subtract(q[1], q[0])), np.hypot(*np.subtract(q[3], q[0])); t = U if way == 'h' else V; d = w if way == 'h' else h; a = b = 0; N = 3
    for e in range(N):
        o = np.full_like(U, e / d); a = a + (at(-o, V) if way == 'h' else at(U, -o)) / N; b = b + (at(1 + o, V) if way == 'h' else at(U, 1 + o)) / N
    s = np.clip(t, 0, 1)[..., None]; s = s * s * (3 - 2 * s); fill = a * (1 - s) + b * s + rng.normal(0, 1.6, U.shape)[..., None]
    k = np.clip(np.minimum(np.minimum(U, 1 - U) * w, np.minimum(V, 1 - V) * h) / soft + 0.0, 0, 1)[..., None]; r = rgb[y0:y1 + 1, x0:x1 + 1]; im[y0:y1 + 1, x0:x1 + 1, :3] = np.clip(r * (1 - k) + fill * k, 0, 255)
    cv2.imwrite(str(f), im, [cv2.IMWRITE_WEBP_QUALITY, 94]); print('cleaned', name)

# The pen's clip curves, so follow its top edge, blending the clean clip on the left into the clean clip on the right.
f = H / 'pen/photos/0.webp'; im = cv2.imread(str(f), cv2.IMREAD_UNCHANGED); src = im.astype(np.float32); X0, X1, D0, D1 = 386, 574, 52, 60
top = np.array([int(np.argmax(im[:, x, 3] > 200)) for x in range(X0 - 6, X1 + 7)]); top = np.polyval(np.polyfit(np.arange(len(top)), top, 3), np.arange(len(top)))
ramp = lambda x, o: np.mean([[np.interp(top[j - X0 + 6] + o * (D0 + (D1 - D0) * (x - X0) / (X1 - X0)), np.arange(src.shape[0]), src[:, j, c]) for c in range(3)] for j in range(x - 3, x + 4)], 0)
O = np.linspace(0, 1, 90); A = np.array([ramp(X0, o) for o in O]); B = np.array([ramp(X1, o) for o in O])
for x in range(X0, X1 + 1):
    u = (x - X0) / (X1 - X0); u = u * u * (3 - 2 * u); d = D0 + (D1 - D0) * (x - X0) / (X1 - X0); t0 = top[x - X0 + 6]
    for y in range(int(t0) + 2, int(t0 + d)):
        o = (y - t0) / d; im[y, x, :3] = np.clip(np.array([np.interp(o, O, A[:, c]) * (1 - u) + np.interp(o, O, B[:, c]) * u for c in range(3)]) + rng.normal(0, 1.6), 0, 255)
cv2.imwrite(str(f), im, [cv2.IMWRITE_WEBP_QUALITY, 94]); print('cleaned pen/photos/0')

# A scrap of white background left inside the shoe's heel loop.
f = H / 'shoe/photos/2.webp'; im = cv2.imread(str(f), cv2.IMREAD_UNCHANGED); z = im[228:274, 122:142]; z[cv2.dilate((z[..., :3].min(-1) > 185).astype(np.uint8), np.ones((3, 3))) > 0, 3] = 0; cv2.imwrite(str(f), im, [cv2.IMWRITE_WEBP_QUALITY, 94])

# Carry the same patches into the small copies the website shows as "before". Rerun this after make-sources.mjs.
B = {}
for name, q, *_ in P + [('pen/photos/0', [(X0, 440), (X1, 440), (X1, 622), (X0, 622)])]: B.setdefault(name, []).append(q)
for name, qs in B.items():
    big = cv2.imread(str(H / f'{name}.webp'), cv2.IMREAD_UNCHANGED); g = H / (name.replace('photos', 'source') + '.jpg'); sm = cv2.imread(str(g)); k = sm.shape[1] / big.shape[1]
    al = big[..., 3:].astype(np.float32) / 255 if big.shape[2] == 4 else np.ones(big.shape[:2] + (1,), np.float32); a = cv2.resize(al, sm.shape[1::-1], interpolation=cv2.INTER_AREA)[..., None]; c = cv2.resize(big[..., :3], sm.shape[1::-1], interpolation=cv2.INTER_AREA)
    for q in qs:
        m = np.zeros(sm.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(np.array(q) * k)], 255); m = cv2.dilate(m, np.ones((3, 3), np.uint8))[..., None] / 255 * (a > 0.98); sm = np.uint8(sm * (1 - m) + c * m)
    cv2.imwrite(str(g), sm, [cv2.IMWRITE_JPEG_QUALITY, 88]); print('copy cleaned', g.relative_to(H))
