/**
 * Turns the cutout model's soft guess into a clean, full-resolution cutout. Pure pixel work, no DOM.
 * The model knows WHERE the product is; the photo's own colours know exactly where its edge is.
 * It only changes transparency and removes background colour bleeding into the edge. It never paints new detail.
 */
export interface Image { data: Uint8ClampedArray; w: number; h: number }
const ch3 = (d: Uint8ClampedArray, p: number, b: number[]) => Math.max(Math.abs(d[p] - b[0]), Math.abs(d[p + 1] - b[1]), Math.abs(d[p + 2] - b[2]));
/** Colour of a plain studio backdrop, or null when the border of the photo is busy. */
export function plainBackdrop(im: Image, tol = 20): number[] | null {
  const { data: d, w, h } = im, px: number[] = [], st = Math.max(1, Math.round((w + h) / 900));
  for (let i = 0; i < w; i += st) px.push(i * 4, ((h - 1) * w + i) * 4); for (let j = 0; j < h; j += st) px.push(j * w * 4, (j * w + w - 1) * 4);
  const med = [0, 1, 2].map((c) => { const v = px.map((p) => d[p + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
  return px.filter((p) => ch3(d, p, med) <= tol).length / px.length >= 0.72 ? med : null;
}
export function boxBlur(a: Float32Array, w: number, h: number, r: number, passes = 2): Float32Array {
  if (r < 1) return a; let s = a, t = new Float32Array(a.length); const n = 2 * r + 1;
  for (let k = 0; k < passes; k++) { for (let j = 0; j < h; j++) { let v = 0; const o = j * w; for (let i = -r; i <= r; i++) v += s[o + Math.min(w - 1, Math.max(0, i))]; for (let i = 0; i < w; i++) { t[o + i] = v / n; v += s[o + Math.min(w - 1, i + r + 1)] - s[o + Math.max(0, i - r)]; } }
    const u = k === 0 && s === a ? new Float32Array(a.length) : s; for (let i = 0; i < w; i++) { let v = 0; for (let j = -r; j <= r; j++) v += t[Math.min(h - 1, Math.max(0, j)) * w + i]; for (let j = 0; j < h; j++) { u[j * w + i] = v / n; v += t[Math.min(h - 1, j + r + 1) * w + i] - t[Math.max(0, j - r) * w + i]; } } s = u; }
  return s;
}
/** Edge-aware smoothing of a mask, guided by the brightness of the photo (He et al., guided filter). */
function guided(I: Float32Array, p: Float32Array, w: number, h: number, r: number, eps: number) {
  const mul = (a: Float32Array, b: Float32Array) => a.map((v, i) => v * b[i]) as Float32Array, B = (a: Float32Array) => boxBlur(a, w, h, r, 1); const mi = B(I), mp = B(p), cip = B(mul(I, p)), cii = B(mul(I, I)); const a = new Float32Array(I.length), b = new Float32Array(I.length);
  for (let i = 0; i < I.length; i++) { a[i] = (cip[i] - mi[i] * mp[i]) / (cii[i] - mi[i] * mi[i] + eps); b[i] = mp[i] - a[i] * mi[i]; } const ma = B(a), mb = B(b); return I.map((v, i) => Math.min(1, Math.max(0, ma[i] * v + mb[i]))) as Float32Array;
}
export interface MatteResult { data: Uint8ClampedArray; method: 'plain' | 'busy'; coverage: number; warnings: string[] }
/** `mask` is the model output, 0..1, already resized to the photo. */
export function refine(im: Image, mask: Float32Array, o: { keepShadows?: boolean } = {}): MatteResult {
  const { data: d, w, h } = im, n = w * h, bg = plainBackdrop(im), out = new Uint8ClampedArray(d), a = new Float32Array(n), warnings: string[] = [];
  if (bg) {
    // 1. backdrop = colour close to the backdrop AND not confidently product; found by flooding in from the edge and from every hole the model sees
    const dist = new Float32Array(n); for (let i = 0; i < n; i++) dist[i] = ch3(d, i * 4, bg);
    const isBg = new Uint8Array(n), q: number[] = []; const can = (p: number) => !isBg[p] && (dist[p] < 9 ? mask[p] < 0.86 : dist[p] < 26 ? mask[p] < 0.42 : o.keepShadows ? false : mask[p] < 0.12 && grey(d, p * 4, bg));
    for (let i = 0; i < w; i++) q.push(i, (h - 1) * w + i); for (let j = 0; j < h; j++) q.push(j * w, j * w + w - 1); for (let p = 0; p < n; p++) if (mask[p] < 0.06 && dist[p] < 26) q.push(p);
    while (q.length) { const p = q.pop()!; if (!can(p)) continue; isBg[p] = 1; const x = p % w; if (x > 0) q.push(p - 1); if (x < w - 1) q.push(p + 1); if (p >= w) q.push(p - w); if (p < n - w) q.push(p + w); }
    for (let p = 0; p < n; p++) a[p] = isBg[p] ? 0 : 1;
    // 2. specks the model never believed in
    dropSpecks(a, mask, w, h);
    // 3. soft edge: how far each border pixel has travelled from backdrop towards the product colour just inside it
    const near = boxBlur(a, w, h, 2, 1); const edge: number[] = []; for (let p = 0; p < n; p++) if (near[p] > 0.02 && near[p] < 0.98) edge.push(p);
    const a2 = Float32Array.from(a);
    for (const p of edge) { const x = p % w, y = (p / w) | 0; let best = 0, bp = -1; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (a[k] && near[k] > 0.9 && dist[k] > best) { best = dist[k]; bp = k; } } if (bp < 0) { a2[p] = a[p]; continue; } if (best < 18) { a2[p] = Math.min(1, Math.max(0, (near[p] - 0.3) / 0.45)); continue; } a2[p] = Math.min(1, Math.max(0, (dist[p] - 3) / (best * 0.92 - 3))); if (a[p] && near[p] > 0.85) a2[p] = Math.max(a2[p], 0.9); if (!a[p] && near[p] < 0.12) a2[p] = 0; }
    for (let p = 0; p < n; p++) { const v = a2[p]; out[p * 4 + 3] = v * 255; if (v > 0.02 && v < 0.995) for (let c = 0; c < 3; c++) out[p * 4 + c] = Math.min(255, Math.max(0, (d[p * 4 + c] - (1 - v) * bg[c]) / v)); }
    a.set(a2);
  } else {
    const I = new Float32Array(n), m = new Float32Array(n); for (let p = 0; p < n; p++) { I[p] = (d[p * 4] * 0.3 + d[p * 4 + 1] * 0.59 + d[p * 4 + 2] * 0.11) / 255; m[p] = smooth(mask[p], 0.25, 0.7); }
    dropSpecks(m, mask, w, h); const g = guided(I, m, w, h, Math.max(2, Math.round(Math.max(w, h) / 420)), 1e-4); for (let p = 0; p < n; p++) a[p] = smooth(m[p] > 0.99 && g[p] > 0.6 ? 1 : g[p], 0.12, 0.9);
    // colour of the product just inside the edge replaces colour that belongs to the room
    const r = Math.max(2, Math.round(Math.max(w, h) / 380)), solid = new Float32Array(n); for (let p = 0; p < n; p++) solid[p] = a[p] > 0.97 ? 1 : 0; const sw = boxBlur(solid, w, h, r, 2);
    for (let c = 0; c < 3; c++) { const v = new Float32Array(n); for (let p = 0; p < n; p++) v[p] = solid[p] * d[p * 4 + c]; const b = boxBlur(v, w, h, r, 2); for (let p = 0; p < n; p++) if (a[p] > 0.01 && a[p] < 0.97 && sw[p] > 0.01) out[p * 4 + c] = b[p] / sw[p]; }
    for (let p = 0; p < n; p++) out[p * 4 + 3] = a[p] * 255;
  }
  let cov = 0, soft = 0, border = 0; for (let p = 0; p < n; p++) { cov += a[p]; if (a[p] > 0.15 && a[p] < 0.85) soft++; } for (let i = 0; i < w; i++) border += (a[i] > 0.5 ? 1 : 0) + (a[(h - 1) * w + i] > 0.5 ? 1 : 0); for (let j = 0; j < h; j++) border += (a[j * w] > 0.5 ? 1 : 0) + (a[j * w + w - 1] > 0.5 ? 1 : 0); cov /= n;
  if (cov < 0.02) warnings.push('Almost nothing was found. Try a photo where the product is larger.'); else if (cov > 0.93) warnings.push('The whole photo was kept. Use it as a full photo instead of a cutout.');
  if (border / (2 * (w + h)) > 0.06) warnings.push('The product runs off the edge of the photo, so the cut side will look flat.'); if (soft / n > 0.06) warnings.push('Some parts are half transparent. Check the cutout, or use the brush to fix it.');
  return { data: out, method: bg ? 'plain' : 'busy', coverage: cov, warnings };
}
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A soft studio shadow is the backdrop made darker without changing its hue. */
function grey(d: Uint8ClampedArray, p: number, bg: number[]) { const k = [0, 1, 2].map((c) => d[p + c] / Math.max(1, bg[c])); return Math.max(...k) - Math.min(...k) < 0.08 && k[0] > 0.45; }
/** Removes islands the model had little faith in, keeps real separate parts (a pair of speakers, a cable). */
function dropSpecks(a: Float32Array, mask: Float32Array, w: number, h: number) {
  const n = w * h, id = new Int32Array(n), q: number[] = []; let k = 0; const info: { n: number; m: number }[] = [{ n: 0, m: 0 }];
  for (let s = 0; s < n; s++) { if (id[s] || a[s] < 0.5) continue; k++; const o = { n: 0, m: 0 }; info.push(o); id[s] = k; q.push(s); while (q.length) { const p = q.pop()!; o.n++; o.m += mask[p]; const x = p % w; if (x > 0 && !id[p - 1] && a[p - 1] >= 0.5) { id[p - 1] = k; q.push(p - 1); } if (x < w - 1 && !id[p + 1] && a[p + 1] >= 0.5) { id[p + 1] = k; q.push(p + 1); } if (p >= w && !id[p - w] && a[p - w] >= 0.5) { id[p - w] = k; q.push(p - w); } if (p < n - w && !id[p + w] && a[p + w] >= 0.5) { id[p + w] = k; q.push(p + w); } } }
  const top = Math.max(1, ...info.map((i) => i.n)); for (let p = 0; p < n; p++) if (id[p]) { const o = info[id[p]]; if (o.n < top * 0.0008 || (o.m / o.n < 0.4 && o.n < top * 0.5)) a[p] = 0; }
}
