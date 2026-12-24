/** Position-based marble simulation in a rotating circular maze. Deterministic: same seed, same outcome. */
export interface Ring { R: number; gaps: [number, number][]; }        // solid circle except gaps [centre angle, half width in px]
export interface Spoke { a: number; r0: number; r1: number; }
export interface DrumOpts { n: number; r: number; rings: Ring[]; spokes: Spoke[]; wall: number; cx: number; cy: number; floor: number; width: number; omega: number; seconds: number; fps: number; startR: [number, number]; seed: number; speed: number; }
export interface Recording { frames: Uint16Array[]; escaped: Uint16Array; angle: Float32Array; group: Uint8Array; }
const TAU = Math.PI * 2;
export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wrapA = (a: number) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };

export function simulate(o: DrumOpts): Recording {
  const { n, r, rings, spokes, wall, cx, cy, floor, width } = o, rand = rng(o.seed), hw = wall / 2 + r, Rout = rings[rings.length - 1].R;
  const x = new Float64Array(n), y = new Float64Array(n), px = new Float64Array(n), py = new Float64Array(n), group = new Uint8Array(n), out = new Uint8Array(n);
  // Seed on a jittered hex lattice inside the start annulus, avoiding walls.
  let k = 0; const step = r * 2.04, pts: [number, number][] = [];
  for (let j = -200; j < 200; j++) for (let i = -200; i < 200; i++) { const X = (i + (j & 1) / 2) * step, Y = j * step * .866, d = Math.hypot(X, Y); if (d < o.startR[0] + hw || d > o.startR[1] - hw) continue; if (rings.some(g => Math.abs(d - g.R) < hw)) continue; const a = Math.atan2(Y, X); if (spokes.some(s => d > s.r0 && d < s.r1 && Math.abs(wrapA(a - s.a)) * d < hw)) continue; pts.push([X, Y]); }
  pts.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  if (pts.length < n) throw new Error(`only ${pts.length} marbles fit the start area`);
  for (; k < n; k++) { x[k] = px[k] = cx + pts[k][0] + (rand() - .5) * .3; y[k] = py[k] = cy + pts[k][1] + (rand() - .5) * .3; group[k] = Math.floor((Math.atan2(pts[k][1], pts[k][0]) + Math.PI) / TAU * 5) % 5; }
  const sub = 8, frames: Uint16Array[] = [], escaped = new Uint16Array(Math.round(o.seconds * o.fps)), angle = new Float32Array(escaped.length);
  const dt = o.speed / o.fps / sub, g = 1500, cs = r * 2, gw = Math.ceil(width / cs) + 2, gh = Math.ceil((floor + 200) / cs) + 2, head = new Int32Array(gw * gh), next = new Int32Array(n), maxv = r * 1.1;
  let phi = 0;
  const walls = (i: number, dphi: number) => {
    const dx = x[i] - cx, dy = y[i] - cy; let d = Math.hypot(dx, dy);
    if (out[i]) { // outside: glance off the drum, land on the floor
      if (d < Rout + hw) { const f = (Rout + hw) / (d || 1); x[i] = cx + dx * f; y[i] = cy + dy * f; }
      if (y[i] > floor - r) { y[i] = floor - r; px[i] += (x[i] - px[i]) * .25; } if (x[i] < r) x[i] = r; if (x[i] > width - r) x[i] = width - r; return;
    }
    if (d > Rout + hw) { out[i] = 1; return; }
    const pd = Math.hypot(px[i] - cx, py[i] - cy), th = Math.atan2(dy, dx), local = th - phi; let nd = d;
    for (const q of rings) {
      if (Math.abs(d - q.R) >= hw && (d - q.R) * (pd - q.R) > 0) continue;
      let edge = false, open = false; for (const [ga, gh] of q.gaps) { const s = Math.abs(wrapA(local - ga)) * q.R; if (s < gh - r) { open = true; break; } if (s < gh) edge = true; } if (open) continue;
      void edge; nd = pd >= q.R ? q.R + hw : q.R - hw; break;
    }
    if (nd !== d) { const f = nd / (d || 1); x[i] = cx + dx * f; y[i] = cy + dy * f; d = nd; // wall drags what touches it
      const tx = -Math.sin(th), ty = Math.cos(th), vt = (x[i] - px[i]) * tx + (y[i] - py[i]) * ty, want = dphi * d, fr = (want - vt) * .12; x[i] += tx * fr; y[i] += ty * fr; }
    for (const s of spokes) { if (d < s.r0 || d > s.r1) continue; const X = x[i] - cx, Y = y[i] - cy, a = wrapA(Math.atan2(Y, X) - phi - s.a), arc = a * d; if (Math.abs(arc) >= hw) continue;
      const pa = wrapA(Math.atan2(py[i] - cy, px[i] - cx) - (phi - dphi) - s.a), side = pa >= 0 ? 1 : -1, na = phi + s.a + side * hw / d; x[i] = cx + Math.cos(na) * d; y[i] = cy + Math.sin(na) * d; }
  };
  for (let f = 0; f < escaped.length; f++) {
    const rec = new Uint16Array(n * 2); let e = 0; for (let i = 0; i < n; i++) { rec[i * 2] = Math.max(0, Math.min(65535, x[i] * 32)); rec[i * 2 + 1] = Math.max(0, Math.min(65535, y[i] * 32)); e += out[i]; } frames.push(rec); escaped[f] = e; angle[f] = phi;
    const om = o.omega * Math.min(1, f / (o.fps * .8));
    for (let s = 0; s < sub; s++) {
      const dphi = om * dt; phi += dphi;
      for (let i = 0; i < n; i++) { let vx = (x[i] - px[i]) * .9992, vy = (y[i] - py[i]) * .9992 + g * dt * dt; const v = Math.hypot(vx, vy); if (v > maxv) { vx *= maxv / v; vy *= maxv / v; } px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy; }
      for (let it = 0; it < 1; it++) {
        head.fill(-1); for (let i = 0; i < n; i++) { const c = Math.floor(x[i] / cs) + 1 + (Math.floor((y[i] + 100) / cs) + 1) * gw; if (c < 0 || c >= head.length) continue; next[i] = head[c]; head[c] = i; }
        for (let i = 0; i < n; i++) { const ci = Math.floor(x[i] / cs) + 1, cj = Math.floor((y[i] + 100) / cs) + 1;
          for (let b = Math.max(0, cj - 1); b <= cj + 1 && b < gh; b++) for (let a = Math.max(0, ci - 1); a <= ci + 1 && a < gw; a++) for (let j = head[a + b * gw]; j >= 0; j = next[j]) { if (j <= i) continue; const dx = x[j] - x[i], dy = y[j] - y[i], q = dx * dx + dy * dy; if (q >= cs * cs || q === 0) continue; const d = Math.sqrt(q), m = (cs - d) / d * .47; x[i] -= dx * m; y[i] -= dy * m; x[j] += dx * m; y[j] += dy * m; } }
        for (let i = 0; i < n; i++) walls(i, dphi);
      }
    }
  }
  return { frames, escaped, angle, group };
}
