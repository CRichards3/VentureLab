/** Planar line work on an integer lattice: split every crossing, join the pieces, and trace the ground between them.
 *  Used by the place builder (city blocks) and by drawings that need to walk the street network. */
export interface Seg { ax: number; ay: number; bx: number; by: number; /** smaller = more important road */ c: number }
export interface Chain { pts: number[]; c: number }

const K = 2 ** 25; // lattice coordinates stay within ±2^24, so a point packs into one exact number
export const nodeKey = (x: number, y: number) => (x + K / 2) * K + (y + K / 2);

/** Cuts a flat [x,y,…] polyline into lattice segments and adds them to `out`. */
export function pushLine(out: Seg[], pts: ArrayLike<number>, c: number, closed = false) {
  const n = pts.length; let px = Math.round(pts[0]), py = Math.round(pts[1]); const sx = px, sy = py;
  for (let i = 2; i < n; i += 2) { const x = Math.round(pts[i]), y = Math.round(pts[i + 1]); if (x !== px || y !== py) out.push({ ax: px, ay: py, bx: x, by: y, c }); px = x; py = y; }
  if (closed && (px !== sx || py !== sy)) out.push({ ax: px, ay: py, bx: sx, by: sy, c });
}

/** Splits segments wherever they cross or touch, rounding to the lattice, until nothing crosses. `snap` closes gaps up to that many units. */
export function nodeSegments(input: Seg[], snap = 0.75, passes = 5): Seg[] {
  let segs = dedupe(input);
  for (let pass = 0; pass < passes; pass++) {
    const cell = Math.max(24, medianLength(segs) * 1.6), grid = new Map<number, number[]>(), cuts: (number[] | undefined)[] = new Array(segs.length); let found = 0;
    const cut = (i: number, x: number, y: number) => { const s = segs[i]; if ((x === s.ax && y === s.ay) || (x === s.bx && y === s.by)) return; (cuts[i] ??= []).push(x, y); found++; };
    const reach = pass === 0 ? snap : 0.72;
    segs.forEach((s, i) => {
      const x0 = Math.min(s.ax, s.bx) - 1, x1 = Math.max(s.ax, s.bx) + 1, y0 = Math.min(s.ay, s.by) - 1, y1 = Math.max(s.ay, s.by) + 1;
      for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
        if (!touchesCell(s, gx * cell - 1, gy * cell - 1, cell + 2)) continue; // long diagonals only visit the cells they pass through
        const k = (gx + 1e6) * 4e6 + gy + 1e6, bin = grid.get(k); if (!bin) { grid.set(k, [i]); continue; }
        for (const j of bin) {
          const t = segs[j]; if (Math.min(t.ax, t.bx) > x1 || Math.max(t.ax, t.bx) < x0 || Math.min(t.ay, t.by) > y1 || Math.max(t.ay, t.by) < y0) continue;
          near(s, t.ax, t.ay, reach) && cut(i, t.ax, t.ay); near(s, t.bx, t.by, reach) && cut(i, t.bx, t.by); near(t, s.ax, s.ay, reach) && cut(j, s.ax, s.ay); near(t, s.bx, s.by, reach) && cut(j, s.bx, s.by);
          const dx = s.bx - s.ax, dy = s.by - s.ay, ex = t.bx - t.ax, ey = t.by - t.ay, den = dx * ey - dy * ex; if (!den) continue;
          const qx = t.ax - s.ax, qy = t.ay - s.ay, u = (qx * ey - qy * ex) / den, v = (qx * dy - qy * dx) / den; if (u <= 0 || u >= 1 || v <= 0 || v >= 1) continue;
          const X = Math.round(s.ax + dx * u), Y = Math.round(s.ay + dy * u); cut(i, X, Y); cut(j, X, Y);
        }
        bin.push(i);
      }
    });
    if (!found) break;
    const next: Seg[] = [];
    segs.forEach((s, i) => {
      const c = cuts[i]; if (!c) { next.push(s); return; }
      const dx = s.bx - s.ax, dy = s.by - s.ay, L = dx * dx + dy * dy, at: [number, number, number][] = []; for (let k = 0; k < c.length; k += 2) at.push([((c[k] - s.ax) * dx + (c[k + 1] - s.ay) * dy) / L, c[k], c[k + 1]]);
      at.sort((p, q) => p[0] - q[0]); at.push([1, s.bx, s.by]); let x = s.ax, y = s.ay; for (const [, X, Y] of at) { if (X !== x || Y !== y) next.push({ ax: x, ay: y, bx: X, by: Y, c: s.c }); x = X; y = Y; }
    });
    segs = dedupe(next);
  }
  return segs;
}
function touchesCell(s: Seg, x: number, y: number, w: number) {
  // separating axis along the segment's normal; the caller already walks only the bounding box
  const nx = s.by - s.ay, ny = s.ax - s.bx, d = nx * s.ax + ny * s.ay, a = nx * x + ny * y - d, b = nx * w, c = ny * w; const lo = a + Math.min(0, b) + Math.min(0, c), hi = a + Math.max(0, b) + Math.max(0, c); return lo <= 0 && hi >= 0;
}
function near(s: Seg, x: number, y: number, r: number) {
  const dx = s.bx - s.ax, dy = s.by - s.ay, L2 = dx * dx + dy * dy, px = x - s.ax, py = y - s.ay, t = px * dx + py * dy; if (t <= 0 || t >= L2) return false; const cr = px * dy - py * dx; return cr * cr <= r * r * L2;
}
function medianLength(s: Seg[]) { if (!s.length) return 40; const v: number[] = []; for (let i = 0; i < s.length; i += Math.max(1, s.length >> 9)) v.push(Math.hypot(s[i].bx - s[i].ax, s[i].by - s[i].ay)); v.sort((a, b) => a - b); return v[v.length >> 1]; }
function dedupe(segs: Seg[]) {
  const seen = new Map<number, Map<number, number>>(), out: Seg[] = [];
  for (const s of segs) {
    if (s.ax === s.bx && s.ay === s.by) continue; const a = nodeKey(s.ax, s.ay), b = nodeKey(s.bx, s.by), k = Math.min(a, b), l = Math.max(a, b); let m = seen.get(k); if (!m) seen.set(k, (m = new Map())); const at = m.get(l);
    if (at === undefined) { m.set(l, out.length); out.push(s); } else if (s.c < out[at].c) out[at] = { ...out[at], c: s.c };
  }
  return out;
}

export interface Net { x: number[]; y: number[]; /** outgoing half-edges per node */ out: number[][]; from: number[]; to: number[]; c: number[] }
/** half-edge i runs from[i] → to[i]; its twin is i ^ 1 */
export function network(segs: Seg[]): Net {
  const id = new Map<number, number>(), n: Net = { x: [], y: [], out: [], from: [], to: [], c: [] };
  const node = (x: number, y: number) => { const k = nodeKey(x, y); let i = id.get(k); if (i === undefined) { i = n.x.length; id.set(k, i); n.x.push(x); n.y.push(y); n.out.push([]); } return i; };
  for (const s of segs) { const a = node(s.ax, s.ay), b = node(s.bx, s.by), e = n.from.length; n.from.push(a, b); n.to.push(b, a); n.c.push(s.c, s.c); n.out[a].push(e); n.out[b].push(e + 1); }
  return n;
}

/** Runs of same-class segments between junctions, as polylines. */
export function chains(segs: Seg[]): Chain[] {
  const n = network(segs), used = new Uint8Array(n.from.length), res: Chain[] = []; const pass = (v: number) => n.out[v].length === 2 && n.c[n.out[v][0]] === n.c[n.out[v][1]];
  const walk = (e: number) => { const pts = [n.x[n.from[e]], n.y[n.from[e]]], c = n.c[e]; for (;;) { used[e] = used[e ^ 1] = 1; const v = n.to[e]; pts.push(n.x[v], n.y[v]); if (!pass(v)) break; const o = n.out[v], f = o[0] === (e ^ 1) ? o[1] : o[0]; if (used[f]) break; e = f; } res.push({ pts, c }); };
  for (let v = 0; v < n.out.length; v++) if (!pass(v)) for (const e of n.out[v]) if (!used[e]) walk(e);
  for (let e = 0; e < used.length; e++) if (!used[e]) walk(e); // closed loops with no junction
  return res;
}

export interface Face { /** outer ring first (counter-clockwise, y up), then holes */ rings: number[][]; area: number }
/** Every enclosed piece of ground between the lines. Dead ends are ignored. */
export function faces(segs: Seg[]): Face[] {
  const n = network(segs), N = n.x.length, dead = new Uint8Array(n.from.length), deg = n.out.map(o => o.length), stack: number[] = [];
  for (let v = 0; v < N; v++) if (deg[v] === 1) stack.push(v);
  while (stack.length) { const v = stack.pop()!; for (const e of n.out[v]) if (!dead[e]) { dead[e] = dead[e ^ 1] = 1; deg[v]--; if (--deg[n.to[e]] === 1) stack.push(n.to[e]); } }
  // next[e]: at the far end of e, take the edge just clockwise of the way we came, so the ground on the left stays on the left
  const next = new Int32Array(n.from.length).fill(-1), ang = (e: number) => Math.atan2(n.y[n.to[e]] - n.y[n.from[e]], n.x[n.to[e]] - n.x[n.from[e]]);
  for (let v = 0; v < N; v++) { const o = n.out[v].filter(e => !dead[e]); if (!o.length) continue; const s = o.map(e => [ang(e), e] as const).sort((a, b) => a[0] - b[0]).map(q => q[1]); for (let i = 0; i < s.length; i++) next[s[i] ^ 1] = s[(i + s.length - 1) % s.length]; }
  const seen = new Uint8Array(next.length), solid: Face[] = [], outer: number[][] = [];
  for (let e = 0; e < next.length; e++) {
    if (dead[e] || seen[e]) continue; const ring: number[] = []; let f = e, guard = 0; do { seen[f] = 1; ring.push(n.x[n.from[f]], n.y[n.from[f]]); f = next[f]; } while (f !== e && f >= 0 && guard++ < next.length);
    const a = ringArea(ring); if (a > 0) solid.push({ rings: [ring], area: a }); else if (a < 0) outer.push(ring);
  }
  // the outside of a separate cluster is a hole in whatever surrounds it
  if (outer.length > 1) {
    const box = solid.map(f => bounds(f.rings[0]));
    for (const r of outer) { const b = bounds(r); let best = -1; solid.forEach((f, i) => { const q = box[i]; if (q[0] < b[0] && q[1] < b[1] && q[2] > b[2] && q[3] > b[3] && (best < 0 || f.area < solid[best].area) && inRing(f.rings[0], r[0], r[1])) best = i; }); if (best >= 0) { solid[best].rings.push(r); solid[best].area += ringArea(r); } }
  }
  return solid;
}
export function ringArea(r: ArrayLike<number>) { let a = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; }
export function bounds(r: ArrayLike<number>): [number, number, number, number] { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < r.length; i += 2) { if (r[i] < a) a = r[i]; if (r[i] > c) c = r[i]; if (r[i + 1] < b) b = r[i + 1]; if (r[i + 1] > d) d = r[i + 1]; } return [a, b, c, d]; }
export function inRing(r: ArrayLike<number>, x: number, y: number) { let t = false; for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) t = !t; return t; }
export const inPolygon = (rings: ArrayLike<number>[], x: number, y: number) => { let t = false; for (const r of rings) if (inRing(r, x, y)) t = !t; return t; };

/** Douglas–Peucker on a flat polyline; ends are kept. */
export function simplify(p: ArrayLike<number>, tol: number): number[] {
  const n = p.length / 2; if (n < 3) return Array.from(p); const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [0, n - 1], t2 = tol * tol;
  while (st.length) { const b = st.pop()!, a = st.pop()!, ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, L = dx * dx + dy * dy; let m = -1, md = t2; for (let i = a + 1; i < b; i++) { const qx = p[i * 2] - ax, qy = p[i * 2 + 1] - ay; let d: number; if (!L) d = qx * qx + qy * qy; else { const t = Math.max(0, Math.min(1, (qx * dx + qy * dy) / L)), ex = qx - t * dx, ey = qy - t * dy; d = ex * ex + ey * ey; } if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push(a, m, m, b); } }
  const o: number[] = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 2], p[i * 2 + 1]); return o;
}
/** Simplify a closed ring without favouring its first point. */
export function simplifyRing(r: ArrayLike<number>, tol: number): number[] {
  const n = r.length / 2; if (n < 5) return Array.from(r); let far = 0, fd = -1; for (let i = 1; i < n; i++) { const d = (r[i * 2] - r[0]) ** 2 + (r[i * 2 + 1] - r[1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const a: number[] = [], b: number[] = []; for (let i = 0; i <= far; i++) a.push(r[i * 2], r[i * 2 + 1]); for (let i = far; i <= n; i++) b.push(r[(i % n) * 2], r[(i % n) * 2 + 1]); const p = simplify(a, tol), q = simplify(b, tol); return [...p.slice(0, -2), ...q.slice(0, -2)];
}
