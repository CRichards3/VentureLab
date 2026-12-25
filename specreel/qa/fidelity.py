#!/usr/bin/env python3
"""python fidelity.py <input photo> <cutout> <film.mp4> <out folder> [wrong-product photo ...]
Decodes the whole film, then finds the input photo inside its frames and measures how far the product on screen is from it.
Needs ffmpeg, numpy and opencv-python-headless. Wrong-product photos are controls: the same search must NOT find them.
  shape  = after the best flat perspective fit, how far details still sit from where the photo has them, in % of the product's height
  detail = correlation of fine light-and-dark pattern inside the product, 1 is identical (sweeps of light and motion blur lower it)
  colour = mean CIE76 difference inside the product. The engine lights the photo on purpose, so this is reported, not a pass mark
"""
import json, os, subprocess as sp, sys
from multiprocessing import get_context
import cv2, numpy as np
cv2.setNumThreads(1); photo, cut, film, out, *wrong = sys.argv[1:]; os.makedirs(out, exist_ok=True); R = {}

# 1. decode everything, strictly
d = sp.run(['ffmpeg', '-v', 'error', '-xerror', '-err_detect', 'explode', '-i', film, '-map', '0', '-f', 'null', '-'], capture_output=True, text=True)
j = json.loads(sp.run(['ffprobe', '-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration,size', '-of', 'json', film], capture_output=True, text=True).stdout)
v = next(s for s in j['streams'] if s['codec_type'] == 'video'); W, H, N = v['width'], v['height'], int(v['nb_read_frames'])
pts = [float(x.strip(',')) for x in sp.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', film], capture_output=True, text=True).stdout.split()]
gap = np.diff(pts); vol = sp.run(['ffmpeg', '-hide_banner', '-i', film, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
R['decode'] = dict(clean=d.returncode == 0 and not d.stderr.strip(), errors=d.stderr.strip()[:400], streams=j['streams'], format=j['format'], frames=N, evenly_spaced=bool(len(gap) and gap.min() > .030 and gap.max() < .037), sound=[l.split('] ')[-1] for l in vol.splitlines() if 'mean_volume' in l or 'max_volume' in l])

# 2. cutout against the input: did removing the background change or lose any product?
I = cv2.imread(photo); C = cv2.imread(cut, cv2.IMREAD_UNCHANGED); h, w = C.shape[:2]; assert abs(w / h - I.shape[1] / I.shape[0]) < .01, 'cutout was cropped'
S = cv2.resize(I, (w, h), interpolation=cv2.INTER_AREA); A = C[..., 3]; solid = A > 250; diff = np.abs(S.astype(int) - C[..., :3].astype(int)).mean(2)
ink = (255 - S.min(2)) > 16; ink = cv2.morphologyEx(ink.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
R['cutout'] = dict(size=[w, h], mean_change_of_255=round(float(diff[solid].mean()), 2), p99_change=round(float(np.percentile(diff[solid], 99)), 1), product_kept_pct=round(100 * float((A[ink] > 127).mean()), 2), background_left_pct=round(100 * float((A[~cv2.dilate(ink.astype(np.uint8), np.ones((9, 9))).astype(bool)] > 127).mean()), 3))

# 3. find the photo in the frames
sift = cv2.SIFT_create(6000, contrastThreshold=.015); g = lambda x: cv2.cvtColor(x, cv2.COLOR_BGR2GRAY)
clahe = cv2.createCLAHE(3, (8, 8))
def features(img, mask=None): return sift.detectAndCompute(clahe.apply(g(img)), mask)
def find(kd, fd, size):
    """Best plausible placement of a photo in a frame: mutual matches only, same way up, sensible size. Returns the number of agreeing points."""
    (k, q), (kf, qf) = kd, fd
    if qf is None or q is None or min(len(k), len(kf)) < 8: return 0, None
    m = [a for a in cv2.BFMatcher(crossCheck=True).match(q, qf)]; m = sorted(m, key=lambda a: a.distance)[:max(60, len(m) // 2)]
    if len(m) < 8: return 0, None
    M, ok = cv2.estimateAffinePartial2D(np.float32([k[a.queryIdx].pt for a in m]), np.float32([kf[a.trainIdx].pt for a in m]), method=cv2.RANSAC, ransacReprojThreshold=9, maxIters=20000, confidence=.9999)
    if M is None: return 0, None
    scale, turn = np.hypot(M[0, 0], M[1, 0]) * size / 1000, np.degrees(np.arctan2(M[1, 0], M[0, 0]))
    return (int(ok.sum()), np.vstack([M, [0, 0, 1]])) if .25 < scale < 4 and abs(turn) < 25 else (0, None)
def refine(M, frame):
    """Slide the photo into place with a flat perspective warp, using the whole product, not just matched points."""
    try: c, W2 = cv2.findTransformECC(clahe.apply(g(frame)), clahe.apply(g(S)), np.linalg.inv(M).astype(np.float32), cv2.MOTION_HOMOGRAPHY, (3, 60, 1e-6), (A > 200).astype(np.uint8) * 255, 5); return np.linalg.inv(W2)
    except cv2.error: return M
def frame(t):
    b = sp.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', film, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return np.frombuffer(b, np.uint8).reshape(H, W, 3)
lo = lambda x: x - cv2.GaussianBlur(x, (0, 0), 12)
def lab(x): return cv2.cvtColor(x.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
F = features(S, (A > 127).astype(np.uint8) * 255); ctl = {os.path.basename(p): features(cv2.resize(cv2.imread(p), (w, h))) for p in wrong}
def measure(t):
    f = frame(t); fd = features(f); n, M = find(F, fd, h); r = dict(t=round(float(t), 2), matches=n, controls={k: find(x, fd, h)[0] for k, x in ctl.items()})
    if n >= 12 and n > 2 * max(r['controls'].values(), default=0):
        M = refine(M, f); X = cv2.warpPerspective(S, M, (W, H), flags=cv2.INTER_AREA); m = cv2.erode(cv2.warpPerspective((A > 200).astype(np.uint8), M, (W, H)), np.ones((5, 5))) > 0; ys = np.where(m.any(1))[0]; tall = int(np.ptp(ys)) + 1 if len(ys) else 0
        if tall < 200: return r, None
        # track distinct points from the photo into the frame. The photo is laid over the frame's own backdrop first, so outlines can be compared too
        al = cv2.warpPerspective(A, M, (W, H)).astype(np.float32)[..., None] / 255; far = 1 - cv2.dilate((al[..., 0] > .02).astype(np.uint8), np.ones((25, 25))).astype(np.float32); den = cv2.GaussianBlur(far, (0, 0), 30)[..., None] + 1e-4; bg = cv2.GaussianBlur(f.astype(np.float32) * far[..., None], (0, 0), 30) / den; Y = (X * al + bg * (1 - al)).clip(0, 255).astype(np.uint8)
        gy, gf = clahe.apply(g(Y)), clahe.apply(g(f)); p0 = cv2.goodFeaturesToTrack(gy, 400, .01, 9, mask=cv2.dilate(m.astype(np.uint8), np.ones((9, 9))) * 255); lk = dict(winSize=(31, 31), maxLevel=3); p1, s1, _ = cv2.calcOpticalFlowPyrLK(gy, gf, p0, None, **lk); p2, s2, _ = cv2.calcOpticalFlowPyrLK(gf, gy, p1, None, **lk); good = (s1 & s2)[:, 0].astype(bool) & (np.linalg.norm(p0 - p2, axis=2)[:, 0] < 1); a0, a1 = p0[good, 0], p1[good, 0]
        T, _ = cv2.findHomography(a0, a1, cv2.RANSAC, 3); a0 = cv2.perspectiveTransform(a0[:, None], T)[:, 0]; off = np.linalg.norm(a0 - a1, axis=1); lost = 100 * (1 - good.mean()); r.update(points=int(good.sum()), points_lost_pct=round(float(lost), 1)); M = T @ M; X = cv2.warpPerspective(S, M, (W, H), flags=cv2.INTER_AREA); m = cv2.erode(cv2.warpPerspective((A > 200).astype(np.uint8), M, (W, H)), np.ones((5, 5))) > 0
        a, b = lo(g(X).astype(np.float32))[m], lo(g(f).astype(np.float32))[m]; r.update(shape_median_pct=round(100 * float(np.median(off)) / tall, 3), shape_p95_pct=round(100 * float(np.percentile(off, 95)) / tall, 3), detail=round(float(np.corrcoef(a, b)[0, 1]), 3), colour=round(float(np.linalg.norm(lab(X)[m] - lab(f)[m], axis=1).mean()), 1), product_height_px=int(tall)); return r, (f, X, m)
    return r, None
rows, keep = [], []
with get_context('fork').Pool(min(4, os.cpu_count())) as pool:
    for r, k in pool.imap(measure, np.arange(.5, N / 30 - .05, float(os.environ.get('STEP', .5)))):
        rows.append(r); print(json.dumps(r, default=float), flush=True)
        if k: keep.append((r, *k))
R['frames'] = rows; got = [r for r in rows if 'detail' in r]
if got: R['summary'] = dict(sampled=len(rows), found=len(got), least_matches=min(r['matches'] for r in got), best_control=max([max(r['controls'].values(), default=0) for r in rows]), shape_median_pct_worst=max(r['shape_median_pct'] for r in got), shape_p95_pct_worst=max(r['shape_p95_pct'] for r in got), detail_median=float(np.median([r['detail'] for r in got])), detail_worst=min(r['detail'] for r in got), colour_median=float(np.median([r['colour'] for r in got])))
json.dump(R, open(os.path.join(out, 'fidelity.json'), 'w'), indent=1, default=float); print(json.dumps({k: R.get(k) for k in ('decode', 'cutout', 'summary')}, indent=1, default=float))

# 4. pictures: input fitted to the frame | the decoded frame | edges of the input drawn over the frame
pick = [keep[i] for i in sorted({int(round(x)) for x in np.linspace(0, len(keep) - 1, 5)})] if keep else []; strips = []
for r, f, X, m in pick:
    ys, xs = np.where(m); p = 40; y0, y1, x0, x1 = max(0, ys.min() - p), min(H, ys.max() + p), max(0, xs.min() - p), min(W, xs.max() + p); a = np.full_like(f, 255); a[m] = X[m]; o = f.copy(); o[(cv2.Canny(g(X), 60, 140) > 0) & m] = (255, 0, 255); z = np.hstack([q[y0:y1, x0:x1] for q in (a, f, o)]); z = cv2.resize(z, (1500, int(1500 * z.shape[0] / z.shape[1])), interpolation=cv2.INTER_AREA); bar = np.full((44, 1500, 3), 255, np.uint8)
    for i, s in enumerate((f"input photo, fitted   t={r['t']}s", 'decoded frame', "input's edges over the frame")): cv2.putText(bar, s, (10 + 500 * i, 30), 0, .7, (30, 30, 30), 2)
    z = np.vstack([bar, z]); strips.append(z); cv2.imwrite(os.path.join(out, f"compare-{r['t']:05.2f}s.jpg"), z, [1, 90])
