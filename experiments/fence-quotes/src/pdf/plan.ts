import type { Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import { bounds, segEnds, segLength } from '../engine/geometry';
import { fmtFt } from '../engine/units';
import { INK, PINK, RULE, STEEL, Sheet, WHITE, ZINC } from './base';

const SCALES = [4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 80, 100, 150, 200, 300, 500, 1000, 5000];
/** Height the drawing can actually use at this width, so a straight run does not sit in an empty square. */
export function planHeight(site: Site, bw: number, max: number): number {
  const b = bounds(site), need = Math.max((b.w * 72) / (bw - 80), (b.h * 72) / (max - 92), 0.1), N = SCALES.find(v => v >= need) ?? Math.ceil(need);
  return Math.min(max, Math.max(230, (b.h * 72) / N + 150));
}
/** Draws the fence line to a true round scale (1 in = N ft) inside a box. Returns N. */
export function drawPlan(s: Sheet, site: Site, l: Layout, bx: number, by: number, bw: number, bh: number, opt: { numbers: boolean }): number {
  const d = s.doc, b = bounds(site), pad = 40;
  s.box(bx, by, bw, bh, ZINC);
  const need = Math.max((b.w * 72) / (bw - pad * 2), (b.h * 72) / (bh - pad * 2 - 12), 0.1), N = SCALES.find(v => v >= need) ?? Math.ceil(need);
  const k = 72 / N, ox = bx + bw / 2 - (b.x + b.w / 2) * k, oy = by + (bh - 12) / 2 - (b.y + b.h / 2) * k;
  const P = (p: { x: number; y: number }) => ({ x: ox + p.x * k, y: oy + p.y * k });
  const pts = site.runs.flatMap(r => r.points), c = { x: pts.reduce((a, p) => a + p.x, 0) / (pts.length || 1), y: pts.reduce((a, p) => a + p.y, 0) / (pts.length || 1) };
  const outward = (p: { x: number; y: number }, q: { x: number; y: number }) => { const L = Math.hypot(q.x - p.x, q.y - p.y) || 1; let n = { x: (q.y - p.y) / L, y: -(q.x - p.x) / L }; const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, dot = n.x * (m.x - c.x) + n.y * (m.y - c.y); if (dot < -0.01 || (Math.abs(dot) <= 0.01 && n.y > 0)) n = { x: -n.x, y: -n.y }; return n; };
  // Label placement: every label tries a few spots and takes the one that hits least of what is already drawn.
  type R = { x: number; y: number; w: number; h: number };
  const taken: R[] = [];
  const hit = (r: R) => { let a = 0; for (const q of taken) { const w = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x), h = Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y); if (w > 0 && h > 0) a += w * h; } if (r.x < bx + 3 || r.x + r.w > bx + bw - 3 || r.y < by + 3 || r.y + r.h > by + bh - 18) a += 500; return a; };
  const place = (t: string, f: 'head' | 'body' | 'bold', size: number, spots: { x: number; y: number }[], halo = true, c = INK) => {
    s.font(f, size); const w = s.width(t) + 4, h = size; let best = spots[0]!, bs = Infinity;
    for (const q of spots) { const v = hit({ x: q.x - w / 2, y: q.y - h / 2, w, h }); if (v < bs - 0.5) { bs = v; best = q; } }
    const r = { x: best.x - w / 2, y: best.y - h / 2, w, h }; if (halo) s.box(r.x, r.y, w, h, ZINC); s.font(f, size, c).text(t, best.x, best.y + size * 0.34, { align: 'center' }); taken.push(r);
  };
  for (const p of l.posts) { const q = P(p); taken.push({ x: q.x - 4, y: q.y - 4, w: 8, h: 8 }); }
  for (const o of site.obstacles) { const p = P(o); taken.push({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 }); }
  // obstacles underneath
  for (const o of site.obstacles) { const p = P(o); d.setLineWidth(1); d.setDrawColor(...STEEL); d.setFillColor(...WHITE); if (o.kind === 'tree') d.circle(p.x, p.y, 7, 'FD'); else if (o.kind === 'utility') d.triangle(p.x - 6, p.y + 5, p.x + 6, p.y + 5, p.x, p.y - 6, 'FD'); else d.rect(p.x - 5.5, p.y - 5.5, 11, 11, 'FD'); }
  // string line, tear-out, dimensions
  const TO = opt.numbers ? 17 : 9;
  const dims: { t: string; D1: { x: number; y: number }; D2: { x: number; y: number }; n: { x: number; y: number }; slope: string }[] = [];
  for (const r of site.runs) r.segments.forEach((g, i) => {
    const [a, q] = segEnds(r, i), A = P(a), Q = P(q), n = outward(a, q), L = Math.hypot(Q.x - A.x, Q.y - A.y);
    if (L < 1) return;
    if (g.tearOut !== 'none') { d.setDrawColor(...STEEL); d.setLineWidth(0.9); for (let t = 5; t < L - 2; t += 11) { const x = A.x + ((Q.x - A.x) * t) / L - n.x * TO, y = A.y + ((Q.y - A.y) * t) / L - n.y * TO; d.line(x - 2.4, y - 2.4, x + 2.4, y + 2.4); d.line(x - 2.4, y + 2.4, x + 2.4, y - 2.4); } }
    s.line(A.x, A.y, Q.x, Q.y, 2.2, PINK);
    const off = opt.numbers ? 25 : 17, D1 = { x: A.x + n.x * off, y: A.y + n.y * off }, D2 = { x: Q.x + n.x * off, y: Q.y + n.y * off };
    s.line(D1.x, D1.y, D2.x, D2.y, 0.6, INK);
    for (const [e, f] of [[A, D1], [Q, D2]] as const) s.line(e.x + n.x * 6, e.y + n.y * 6, f.x + n.x * 4, f.y + n.y * 4, 0.6, INK);
    s.font('head', 14);
    dims.push({ t: fmtFt(segLength(r, i)), D1, D2, n, slope: g.slopePct ? `${g.slopePct}% ${g.grade === 'step' ? 'slope, stepped' : 'slope'}` : '' });
  });
  // gates: opening in white, leaf swung inwards
  const gateLabels: { t: string; spots: { x: number; y: number }[] }[] = [];
  for (const g of l.gates) {
    const A = P(g.a), Q = P(g.b), n = outward(g.a, g.b), L = Math.hypot(Q.x - A.x, Q.y - A.y); s.line(A.x, A.y, Q.x, Q.y, 5, ZINC);
    const u = { x: (Q.x - A.x) / L, y: (Q.y - A.y) / L }, lw = L / g.leaves;
    const leaf = (h: { x: number; y: number }, dir: number) => { d.setDrawColor(...INK); d.setLineWidth(1.4); d.line(h.x, h.y, h.x - n.x * lw, h.y - n.y * lw); d.setLineWidth(0.6); let prev = { x: h.x - n.x * lw, y: h.y - n.y * lw }; for (let k = 1; k <= 10; k++) { const t = (k / 10) * (Math.PI / 2), q = { x: h.x - n.x * lw * Math.cos(t) + u.x * dir * lw * Math.sin(t), y: h.y - n.y * lw * Math.cos(t) + u.y * dir * lw * Math.sin(t) }; if (k % 2) d.line(prev.x, prev.y, q.x, q.y); prev = q; } };
    leaf(A, 1); if (g.leaves === 2) leaf(Q, -1);
    const mid = { x: (A.x + Q.x) / 2, y: (A.y + Q.y) / 2 }, t = `${fmtFt(g.opening)} ${g.leaves === 2 ? 'double gate' : 'gate'}`;
    s.font('bold', 9.5); const w = s.width(t), at = (k: number, along = 0) => ({ x: mid.x - n.x * (lw + k + Math.abs(n.x) * w / 2) + u.x * along, y: mid.y - n.y * (lw + k) + u.y * along });
    gateLabels.push({ t, spots: [at(9), at(9, 30), at(9, -30), at(20), at(20, 30), at(20, -30)] });
  }
  for (const p of l.posts) { const q = P(p), z = p.type === 'line' ? 3.6 : p.type === 'gate' ? 6.6 : 6; if (p.type === 'gate') s.box(q.x - z / 2, q.y - z / 2, z, z, WHITE, INK, 1.5); else s.box(q.x - z / 2, q.y - z / 2, z, z, INK); }
  if (opt.numbers) {
    const sides = site.runs.flatMap(r => r.segments.map((x, i) => ({ id: x.id, e: segEnds(r, i) }))), near = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y) < 0.01;
    let last = { x: -99, y: -99 };
    for (const p of l.posts) {
      const q = P(p), at = sides.filter(x => near(x.e[0], p) || near(x.e[1], p)), own = sides.find(x => x.id === p.segmentId)!;
      // ends and corners are numbered on the inside, clear of the dimension ticks; the rest between the string and the dimension line
      const v = at.length ? at.map(x => outward(...x.e)).reduce((m, n) => ({ x: m.x - n.x * 8, y: m.y - n.y * 8 }), { x: 0, y: 0 }) : (n => ({ x: n.x * 8.5, y: n.y * 8.5 }))(outward(...own.e));
      const c2 = { x: q.x + v.x, y: q.y + v.y };
      if (p.type === 'line' && Math.hypot(c2.x - last.x, c2.y - last.y) < 9) continue;
      s.font('bold', 7, INK).text(String(p.n), c2.x, c2.y + 2.4, { align: 'center' }); taken.push({ x: c2.x - 5, y: c2.y - 4, w: 10, h: 8 }); last = c2;
    }
  }
  for (const m of dims) {
    const on = (t: number) => ({ x: m.D1.x + (m.D2.x - m.D1.x) * t, y: m.D1.y + (m.D2.y - m.D1.y) * t });
    place(m.t, 'head', 14, [0.5, 0.38, 0.62, 0.28, 0.72].map(on));
    if (m.slope) { s.font('body', 8.5); const w = s.width(m.slope); place(m.slope, 'body', 8.5, [0.5, 0.35, 0.65, 0.25, 0.75].map(t => { const q = on(t); return { x: q.x + m.n.x * (w / 2 + 8), y: q.y + m.n.y * 12 + (Math.abs(m.n.x) > 0.5 ? 16 : 0) }; }), false, STEEL); }
  }
  gateLabels.forEach(g => place(g.t, 'bold', 9.5, g.spots, false));
  for (const o of site.obstacles) { const p = P(o), t = o.note || o.kind; s.font('body', 8.5); const w = s.width(t); place(t, 'body', 8.5, [{ x: p.x + w / 2 + 13, y: p.y }, { x: p.x - w / 2 - 13, y: p.y }, { x: p.x, y: p.y + 15 }, { x: p.x, y: p.y - 15 }, { x: p.x - w / 2 - 26, y: p.y }, { x: p.x + w / 2 + 34, y: p.y }, { x: p.x - w / 2 - 34, y: p.y + 12 }], true); }
  // scale bar
  const barFt = [5, 10, 20, 25, 50, 100, 200].find(v => v * k >= 60) ?? 500, x0 = bx + 12, y0 = by + bh - 12;
  s.box(x0, y0 - 4, (barFt * k) / 2, 4, INK); s.box(x0 + (barFt * k) / 2, y0 - 4, (barFt * k) / 2, 4, WHITE, INK, 0.6);
  s.font('body', 8, INK).text(`${barFt} ft`, x0 + barFt * k + 5, y0); s.text(`Scale: 1 in = ${N} ft`, bx + bw - 12, y0, { align: 'right' });
  s.line(bx, by + bh, bx + bw, by + bh, 0.6, RULE);
  return N;
}
