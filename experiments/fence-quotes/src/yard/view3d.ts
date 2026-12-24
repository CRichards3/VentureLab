import type { FenceSpec, Pt, Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import type { House, Look } from './model';
/** Draws the fence in perspective on a 2D canvas. No 3D library: the scene is a few hundred flat faces sorted back to front. */
export interface Cam { yaw: number; pitch: number; zoom: number }
export interface Scene { site: Site; layout: Layout; spec: FenceSpec; look: Look; house: House | null; ground?: string; labels?: { at: Pt; text: string }[]; bare?: boolean }
type V = [number, number, number];
interface Face { d: number; draw: (c: CanvasRenderingContext2D) => void }
const hex = (h: string): V => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const tone = (h: string, k: number, a = 1) => { const c = hex(h).map(v => Math.max(0, Math.min(255, Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1))))); return a < 1 ? `rgba(${c},${a})` : `rgb(${c})`; };
const LIGHT = (() => { const v: V = [-0.55, 0.62, 0.56], L = Math.hypot(...v); return v.map(x => x / L) as V; })();
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function draw3d(ctx: CanvasRenderingContext2D, W: number, H: number, sc: Scene, cam: Cam) {
  ctx.clearRect(0, 0, W, H);
  const { site, layout, spec, look } = sc, h = spec.heightFt, pts = site.runs.flatMap(r => r.points);
  if (!pts.length || !layout.posts.length) return;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y); if (sc.house) { xs.push(sc.house.x + sc.house.w * 0.15, sc.house.x + sc.house.w * 0.85); ys.push(sc.house.y + sc.house.h * 0.6); }
  const lo = { x: Math.min(...xs), y: Math.min(...ys) }, hi = { x: Math.max(...xs), y: Math.max(...ys) }, C: V = [(lo.x + hi.x) / 2, (lo.y + hi.y) / 2, h * 0.42];
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // Camera space: x right, y up, z towards the viewer.
  const rot = (p: V): V => { const x = p[0] - C[0], y = p[1] - C[1], z = p[2] - C[2], u = x * cy + y * sy, v = -x * sy + y * cy; return [u, z * cp - v * sp, v * cp + z * sp]; };
  const span = Math.max(hi.x - lo.x, hi.y - lo.y, 8), D = span * 1.9 + 26;
  const raw = (p: V): [number, number, number] => { const q = rot(p), k = D / Math.max(D * 0.08, D - q[2]); return [q[0] * k, -q[1] * k, q[2]]; };
  // Fit the fence itself to the frame, then apply the visitor's zoom.
  const box = pts.flatMap(p => [raw([p.x, p.y, 0]), raw([p.x, p.y, h + 0.6])]); if (sc.house) box.push(raw([sc.house.x + sc.house.w / 2, sc.house.y + sc.house.h * 0.7, 14]));
  const bx0 = Math.min(...box.map(b => b[0])), bx1 = Math.max(...box.map(b => b[0])), by0 = Math.min(...box.map(b => b[1])), by1 = Math.max(...box.map(b => b[1]));
  const padX = sc.bare ? 0.04 : 0.09, k = Math.min((W * (1 - 2 * padX)) / Math.max(bx1 - bx0, 1), (H * (sc.bare ? 0.84 : 0.74)) / Math.max(by1 - by0, 1)) * cam.zoom, ox = W / 2 - ((bx0 + bx1) / 2) * k, oy = H * (sc.bare ? 0.52 : 0.53) - ((by0 + by1) / 2) * k;
  const P = (p: V): [number, number] => { const q = raw(p); return [ox + q[0] * k, oy + q[1] * k]; };
  const depth = (p: V) => rot(p)[2], px = k; // px per ft near the middle of the scene
  const path = (c: CanvasRenderingContext2D, ps: V[]) => { c.beginPath(); ps.forEach((p, i) => { const q = P(p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); };
  const poly = (c: CanvasRenderingContext2D, ps: V[], fill: string) => { path(c, ps); c.fillStyle = fill; c.fill(); c.strokeStyle = fill; c.lineWidth = 0.5; c.stroke(); };
  const seg = (c: CanvasRenderingContext2D, a: V, b: V, col: string, wFt: number, min = 0.5) => { const p = P(a), q = P(b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.strokeStyle = col; c.lineWidth = Math.max(min, wFt * px); c.stroke(); };
  const faces: Face[] = [], add = (ps: V[], draw: Face['draw'], bias = 0) => faces.push({ d: ps.reduce((a, p) => a + depth(p), 0) / ps.length + bias, draw });
  const lit = (n: [number, number]) => 0.74 + 0.3 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1]);
  const viewDir: [number, number] = [-sy, cy]; // horizontal direction from the scene to the viewer

  // ground
  if (!sc.bare) {
    const m = span * 0.16 + 7, g = sc.ground ?? '#b9c98f', r = [[lo.x - m, lo.y - m], [hi.x + m, lo.y - m], [hi.x + m, hi.y + m], [lo.x - m, hi.y + m]].map(p => [p[0]!, p[1]!, 0] as V);
    path(ctx, r.map(p => [p[0], p[1], -1.3] as V)); ctx.fillStyle = tone(g, 0.62); ctx.fill();
    for (let i = 0; i < 4; i++) { const a = r[i]!, b = r[(i + 1) % 4]!; poly(ctx, [a, b, [b[0], b[1], -1.3], [a[0], a[1], -1.3]], tone(g, 0.66)); }
    poly(ctx, r, g); ctx.save(); path(ctx, r); ctx.clip();
    const n = 9; for (let i = 0; i < n; i += 2) { const t0 = i / n, t1 = (i + 1) / n, y0 = lo.y - m + (hi.y - lo.y + 2 * m) * t0, y1 = lo.y - m + (hi.y - lo.y + 2 * m) * t1; poly(ctx, [[lo.x - m, y0, 0], [hi.x + m, y0, 0], [hi.x + m, y1, 0], [lo.x - m, y1, 0]], tone(g, 1.09)); }
    ctx.restore();
  }
  const sh = (p: Pt, z: number): V => [p.x - (LIGHT[0] / LIGHT[2]) * z * 0.62, p.y - (LIGHT[1] / LIGHT[2]) * z * 0.62, 0];
  const see = spec.kind === 'chainlink' ? 0.07 : spec.kind === 'aluminum' || spec.kind === 'splitrail' ? 0.1 : spec.woodStyle === 'spaced' && spec.kind === 'wood' ? 0.15 : 0.22;
  if (!sc.bare) { for (const s of layout.stretches) { const a = layout.posts[s.startPost]!, b = layout.posts[s.endPost]!; path(ctx, [[a.x, a.y, 0], [b.x, b.y, 0], sh(b, h), sh(a, h)]); ctx.fillStyle = `rgba(30,45,20,${see})`; ctx.fill(); } }

  // house, only there to show which way round the plan is
  if (sc.house && !sc.bare) {
    const { x, y, w, h: d } = sc.house, z = 10, top = 17, A: V[] = [[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], up = (p: V, v: number): V => [p[0], p[1], v];
    path(ctx, [A[1]!, A[2]!, A[3]!, sh({ x, y: y + d }, z), sh({ x: x + w, y: y + d }, z), sh({ x: x + w, y }, z)]); ctx.fillStyle = 'rgba(30,45,20,.16)'; ctx.fill();
    ([[0, 1, [0, -1]], [1, 2, [1, 0]], [2, 3, [0, 1]], [3, 0, [-1, 0]]] as [number, number, [number, number]][]).forEach(([i, j, n]) => {
      if (n[0] * viewDir[0] + n[1] * viewDir[1] <= 0) return; const a = A[i]!, b = A[j]!, gable = n[0] !== 0, f: V[] = gable ? [a, b, up(b, z), [a[0], y + d / 2, top], up(a, z)] : [a, b, up(b, z), up(a, z)];
      add(f, c => { poly(c, f, tone('#f1efe8', lit(n) + 0.04)); if (!gable) for (const t of [0.14, 0.4, 0.72]) { const X = a[0] + (b[0] - a[0]) * t, X2 = a[0] + (b[0] - a[0]) * (t + (t === 0.4 ? 0.14 : 0.12)); poly(c, t === 0.4 ? [[X, a[1], 0], [X2, a[1], 0], [X2, a[1], 7], [X, a[1], 7]] : [[X, a[1], 3.4], [X2, a[1], 3.4], [X2, a[1], 7], [X, a[1], 7]], '#8fa0a6'); } });
    });
    const o = 1.4, R: [V[], [number, number]][] = [[[[x - o, y - o, z - 0.6], [x + w + o, y - o, z - 0.6], [x + w + o, y + d / 2, top], [x - o, y + d / 2, top]], [0, -1]], [[[x - o, y + d + o, z - 0.6], [x + w + o, y + d + o, z - 0.6], [x + w + o, y + d / 2, top], [x - o, y + d / 2, top]], [0, 1]]];
    R.sort((a, b) => a[1][1] * viewDir[1] - b[1][1] * viewDir[1]).forEach(([f, n], i) => add(f, c => poly(c, f, tone('#6f7a80', lit(n) + 0.12)), 6 + i));
  }

  // fence
  const mid = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
  const PW = (spec.kind === 'vinyl' ? 5 : spec.kind === 'splitrail' ? 5 : spec.kind === 'chainlink' ? 2 : spec.kind === 'aluminum' ? 2 : 3.5) / 12;
  const boards = (c: CanvasRenderingContext2D, a: Pt, b: Pt, z0: number, z1: number, col: string, k0: number, seed: number, back: boolean, n: [number, number]) => {
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, at = (d: number, z: number, o = 0): V => [a.x + ((b.x - a.x) * d) / L + n[0] * o, a.y + ((b.y - a.y) * d) / L + n[1] * o, z];
    const rails = (zs: number[], w: number, color: string, o: number) => zs.forEach(z => poly(c, [at(0, z - w / 2, o), at(L, z - w / 2, o), at(L, z + w / 2, o), at(0, z + w / 2, o)], color));
    const zR = spec.rails <= 2 ? [z0 + 0.75, z1 - 0.75] : Array.from({ length: spec.rails }, (_, i) => z0 + 0.7 + ((z1 - z0 - 1.4) * i) / (spec.rails - 1));
    if (spec.kind === 'wood' || spec.kind === 'woodpanel') {
      const gap = spec.kind === 'wood' && spec.woodStyle === 'spaced' ? spec.picketGapIn / 12 : 0, w = spec.kind === 'wood' ? spec.picketWidthIn / 12 : 5.5 / 12, bob = spec.kind === 'wood' && spec.woodStyle === 'board-on-board', step = bob ? w * 0.74 : w + gap, dog = spec.kind === 'woodpanel' || gap > 0;
      if (gap && !back) rails(zR, 0.3, tone(look.post, k0 * 0.86), 0);
      if (px * step < 1.1 && !gap) { poly(c, [at(0, z0), at(L, z0), at(L, z1), at(0, z1)], tone(col, k0)); }
      else for (let d = 0, i = 0; d < L - 0.02; d += step, i++) { const e = Math.min(L, d + w), v = k0 * (0.94 + 0.11 * rnd(seed + i)), t = 0.13, shade = tone(col, v * (bob && i % 2 ? 0.88 : 1)); poly(c, dog && e - d > 0.25 ? [at(d, z0), at(e, z0), at(e, z1 - t), at(e - t * 0.8, z1), at(d + t * 0.8, z1), at(d, z1 - t)] : [at(d, z0), at(e, z0), at(e, z1), at(d, z1)], shade); if (px > 5) seg(c, at(d, z0), at(d, z1 - (dog ? t : 0)), tone(col, k0 * 0.68, 0.75), 0.02, 0.5); }
      if (back) rails(zR, 0.3, tone(look.post, k0 * 1.04), 0.02);
      if (spec.kind === 'wood' && spec.capTrim) rails([z1 + 0.05], 0.2, tone(look.post, k0 * 1.12), 0);
    } else if (spec.kind === 'vinyl') {
      poly(c, [at(0, z0), at(L, z0), at(L, z1), at(0, z1)], tone(col, k0 * 0.97)); if (px > 3) for (let d = 0.94; d < L; d += 0.94) seg(c, at(d, z0 + 0.5), at(d, z1 - 0.5), tone(col, k0 * 0.86), 0.03, 0.4);
      rails([z0 + 0.3, z1 - 0.3], 0.58, tone(col, Math.min(1.5, k0 * 1.03)), 0.01); seg(c, at(0, z1 - 0.6), at(L, z1 - 0.6), tone(col, k0 * 0.78), 0.03, 0.5); seg(c, at(0, z0 + 0.6), at(L, z0 + 0.6), tone(col, k0 * 0.8), 0.03, 0.5);
    } else if (spec.kind === 'aluminum') {
      const step = 0.375 * Math.max(1, Math.ceil(2.6 / (px * 0.375))); for (let d = step; d < L - 0.05; d += step) seg(c, at(d, z0 + 0.1), at(d, z1 - 0.06), tone(col, 0.9 + (k0 - 0.8)), 0.055, 0.7);
      rails([z0 + 0.35, z1 - 0.65, z1 - 0.08], 0.12, tone(col, 1.04 + (k0 - 0.8) * 0.4), 0.01);
    } else if (spec.kind === 'chainlink') {
      poly(c, [at(0, z0), at(L, z0), at(L, z1), at(0, z1)], tone(col, k0, 0.16)); const H1 = z1 - z0, s = 0.55 * Math.max(1, Math.ceil(5 / (px * 0.55)));
      c.save(); path(c, [at(0, z0), at(L, z0), at(L, z1), at(0, z1)]); c.clip(); for (let d = -H1; d < L; d += s) { seg(c, at(d, z0), at(d + H1, z1), tone(col, 0.95, 0.75), 0.018, 0.55); seg(c, at(d + H1, z0), at(d, z1), tone(col, 0.95, 0.75), 0.018, 0.55); } c.restore();
      seg(c, at(0, z1), at(L, z1), tone(look.post, 1.05), 0.13, 1.2);
    } else { const n = spec.rails; for (let i = 0; i < n; i++) { const z = 0.75 + ((z1 - 1.05) * i) / Math.max(1, n - 1); poly(c, [at(-0.1, z - 0.17 + 0.05 * rnd(seed + i)), at(L + 0.1, z - 0.16), at(L + 0.1, z + 0.16), at(-0.1, z + 0.17)], tone(col, k0 * (0.95 + 0.12 * rnd(seed + i * 3)))); seg(c, at(0, z + 0.05), at(L, z + 0.03), tone(col, k0 * 0.75, 0.6), 0.02, 0.4); } }
  };
  layout.stretches.forEach((s, si) => {
    const a = layout.posts[s.startPost]!, b = layout.posts[s.endPost]!, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, tot = s.bays.reduce((x, y) => x + y, 0) || 1; let u = 0;
    let n: [number, number] = [(b.y - a.y) / L, -(b.x - a.x) / L]; const out = n[0] * ((a.x + b.x) / 2 - mid.x) + n[1] * ((a.y + b.y) / 2 - mid.y); if (out < 0 || (out === 0 && n[1] > 0)) n = [-n[0], -n[1]];
    const back = n[0] * viewDir[0] + n[1] * viewDir[1] < 0, face: [number, number] = back ? [-n[0], -n[1]] : n, k0 = lit(face);
    s.bays.forEach((bay, i) => { const p = { x: a.x + ((b.x - a.x) * u) / tot, y: a.y + ((b.y - a.y) * u) / tot }; u += bay; const q = { x: a.x + ((b.x - a.x) * u) / tot, y: a.y + ((b.y - a.y) * u) / tot }; add([[p.x, p.y, h / 2], [q.x, q.y, h / 2]], c => boards(c, p, q, spec.kind === 'splitrail' ? 0 : 0.15, h, look.face, k0, si * 97 + i * 13, back, face)); });
  });
  layout.gates.forEach((g, gi) => {
    const a = g.a, b = g.b, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = PW / 2; let n: [number, number] = [(b.y - a.y) / L, -(b.x - a.x) / L]; if (n[0] * ((a.x + b.x) / 2 - mid.x) + n[1] * ((a.y + b.y) / 2 - mid.y) < 0) n = [-n[0], -n[1]];
    const leaf = (hinge: Pt, dx: number, dy: number, len: number) => { const t = 0.42, x = dx * Math.cos(t) - n[0] * Math.sin(t), y = dy * Math.cos(t) - n[1] * Math.sin(t), s0 = { x: hinge.x + dx * w, y: hinge.y + dy * w }, e = { x: s0.x + x * len, y: s0.y + y * len }; let fn: [number, number] = [y, -x]; const bk = fn[0] * n[0] + fn[1] * n[1] > 0 ? fn[0] * viewDir[0] + fn[1] * viewDir[1] < 0 : fn[0] * viewDir[0] + fn[1] * viewDir[1] > 0; if (fn[0] * viewDir[0] + fn[1] * viewDir[1] < 0) fn = [-fn[0], -fn[1]]; const k0 = lit(fn);
      if (!sc.bare) { path(ctx, [[s0.x, s0.y, 0], [e.x, e.y, 0], sh(e, h), sh(s0, h)]); ctx.fillStyle = `rgba(30,45,20,${see})`; ctx.fill(); }
      add([[s0.x, s0.y, h / 2], [e.x, e.y, h / 2]], c => { boards(c, s0, e, 0.3, h - 0.05, look.face, k0, 900 + gi, bk, fn); const col = tone(spec.kind === 'vinyl' ? '#9aa3a6' : spec.kind === 'wood' || spec.kind === 'woodpanel' ? '#3a3f41' : look.post, 1); if (spec.kind !== 'splitrail') { seg(c, [e.x - x * 0.35, e.y - y * 0.35, h * 0.56], [e.x - x * 0.08, e.y - y * 0.08, h * 0.56], '#22282a', 0.16, 1.5); for (const z of [0.22, 0.8]) seg(c, [s0.x, s0.y, h * z], [s0.x + x * 0.55, s0.y + y * 0.55, h * z], col, 0.1, 1); } }, 0.15); };
    const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, len = (L - PW * 1.6) / g.leaves; leaf(a, ux, uy, len); if (g.leaves === 2) leaf(b, -ux, -uy, len);
  });
  layout.posts.forEach(p => {
    const gate = p.type === 'gate' && (spec.kind === 'wood' || spec.kind === 'woodpanel'), w = (gate ? 5.5 / 12 : PW) / 2 * (spec.kind === 'chainlink' && p.type !== 'line' ? 1.3 : 1), z = h + (spec.kind === 'vinyl' ? 0.34 : spec.kind === 'aluminum' ? 0.18 : spec.kind === 'chainlink' ? 0.12 : spec.kind === 'splitrail' ? 0.35 : gate ? 0.45 : spec.kind === 'wood' ? (spec.capTrim ? 0.02 : -0.12) : 0.25);
    add([[p.x, p.y, h / 2]], c => { const q: V[] = [[p.x - w, p.y - w, 0], [p.x + w, p.y - w, 0], [p.x + w, p.y + w, 0], [p.x - w, p.y + w, 0]], up = (v: V): V => [v[0], v[1], z]; ([[0, 1, [0, -1]], [1, 2, [1, 0]], [2, 3, [0, 1]], [3, 0, [-1, 0]]] as [number, number, [number, number]][]).forEach(([i, j, n]) => { if (n[0] * viewDir[0] + n[1] * viewDir[1] > 0) poly(c, [q[i]!, q[j]!, up(q[j]!), up(q[i]!)], tone(look.post, lit(n))); }); poly(c, q.map(up), tone(look.post, 1.12)); if (spec.kind === 'vinyl') { const o = 0.06, r = q.map((v, i) => [v[0] + ([-o, o, o, -o][i]!), v[1] + ([-o, -o, o, o][i]!), z] as V); poly(c, r, tone(look.post, 0.93)); } }, 0.32);
  });
  faces.sort((a, b) => a.d - b.d).forEach(f => f.draw(ctx));

  // side lengths, written on the lawn's edge
  for (const l of sc.labels ?? []) { const q = P([l.at.x, l.at.y, 0]); ctx.font = `700 ${Math.max(12, Math.min(16, W / 46))}px "Public Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(l.text).width + 14; ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(q[0] - w / 2, q[1] - 12, w, 24, 4); ctx.fill(); ctx.fillStyle = '#1c2326'; ctx.fillText(l.text, q[0], q[1] + 0.5); }
}
