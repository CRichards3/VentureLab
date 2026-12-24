import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { mix, readable } from '../engine/color';
import { network, pushLine, type Seg } from '../engine/graph';
import type { Design } from './design';
import { clampView, fill, flat, fmtDate, Kit, Path, polygons, stroke, type Box } from './kit';

/** Every way home. From one crossing, the shortest walk to every other corner; a street is as thick as the number of walks that use it, and dims with distance. */
export function homeward(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, N = p.night, place = loadPlace(d.placeId), dark = d.variant !== 'paper', bg = dark ? N.ground : p.paper, hi = dark ? N.lights[0] : p.ink, low = dark ? mix(N.ground, N.lights[1], 0.55) : mix(p.paper, p.ink, 0.34); k.background = bg;
  const tall = H > W * 1.15, footY = H - S * 0.235, cy0 = tall ? footY * 0.5 : H * 0.42, spot = localFrame(place).fwd(d.markers[0] ?? d.spot), F = flat(clampView({ ...d.view, cx: spot[0] + (d.view.cx - spot[0]), cy: spot[1] + (d.view.cy - spot[1]) }, place, W, H, cy0 / H), S, W / 2, cy0), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), q = 4;
  const [sx, sy] = F.f(...spot), segs: Seg[] = [], far = Math.max(W, H) * 0.62; place.streets.forEach((ls, c) => ls.forEach(l => { const r = l[0]; let on = false; for (let i = 0; i < r.length; i += 2) if (r[i] > world.x0 && r[i] < world.x1 && r[i + 1] > world.y0 && r[i + 1] < world.y1) { on = true; break; } if (on) pushLine(segs, Array.from(r, v => v * q), c); }));
  const n = network(segs), V = n.x.length, dist = new Float64Array(V).fill(Infinity), via = new Int32Array(V).fill(-1); let s0 = 0, sd = Infinity; for (let i = 0; i < V; i++) { if (n.out[i].length < 3) continue; const a = Math.hypot(n.x[i] / q - spot[0], n.y[i] / q - spot[1]); if (a < sd) { sd = a; s0 = i; } }
  // Dijkstra with a binary heap; quieter streets cost a touch more, so walks gather on the main ones as they do in life
  const heap: [number, number][] = [[0, s0]], order: number[] = [], done = new Uint8Array(V), cost = [1.25, 0.94, 0.94, 0.97, 1, 1.02]; dist[s0] = 0;
  const pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return t; }, put = (x: [number, number]) => { let i = heap.length; heap.push(x); while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= x[0]) break; heap[i] = heap[u]; i = u; } heap[i] = x; };
  while (heap.length) { const [c, v] = pop(); if (done[v]) continue; done[v] = 1; order.push(v); for (const e of n.out[v]) { const u = n.to[e], w = c + Math.hypot(n.x[u] - n.x[v], n.y[u] - n.y[v]) * cost[n.c[e]]; if (w < dist[u]) { dist[u] = w; via[u] = e; put([w, u]); } } }
  const flow = new Float64Array(V); for (let i = order.length - 1; i >= 0; i--) { const v = order[i]; flow[v] += 1; const e = via[v]; if (e >= 0) flow[n.from[e]] += flow[v]; }
  const wet = polygons(place.water, F.f, world); k.push(fill(wet, dark ? N.water : mix(p.paper, p.ink, 0.06), { evenodd: true }));
  const WB = 9, DB = 12, bins = Array.from({ length: WB * DB }, () => new Path()), rest = Array.from({ length: DB }, () => new Path()), tone = (r: number) => Math.min(DB - 1, Math.floor((r / far) ** 0.82 * DB)), maxF = Math.max(...n.out[s0].map(e => (via[n.to[e]] === e ? flow[n.to[e]] : 0)), 1), onTree = new Uint8Array(n.from.length);
  for (let v = 0; v < V; v++) { const e = via[v]; if (e < 0) continue; onTree[e] = onTree[e ^ 1] = 1; const a = F.f(n.x[n.from[e]] / q, n.y[n.from[e]] / q), b = F.f(n.x[v] / q, n.y[v] / q), r = Math.hypot((a[0] + b[0]) / 2 - sx, (a[1] + b[1]) / 2 - sy); if (r > far * 1.05) continue; const w = Math.min(WB - 1, Math.floor((flow[v] / maxF) ** 0.42 * WB)); bins[tone(r) * WB + w].moveTo(...a).lineTo(...b); }
  for (let e = 0; e < n.from.length; e += 2) if (!onTree[e]) { const a = F.f(n.x[n.from[e]] / q, n.y[n.from[e]] / q), b = F.f(n.x[n.to[e]] / q, n.y[n.to[e]] / q), r = Math.hypot((a[0] + b[0]) / 2 - sx, (a[1] + b[1]) / 2 - sy); if (r < far) rest[tone(r)].moveTo(...a).lineTo(...b); }
  // brightness falls to nothing before the edge of the sheet and before the words
  const colour = (i: number) => { const t = (i + 0.5) / DB, warm = mix(dark ? N.lights[2] : p.accent, hi, Math.min(1, t * 2.2)); return mix(t < 0.45 ? warm : mix(warm, low, Math.min(1, (t - 0.45) / 0.3)), bg, t < 0.5 ? 0 : Math.min(0.94, ((t - 0.5) / 0.5) ** 1.1)); };
  for (let i = DB - 1; i >= 0; i--) { if (!rest[i].empty) k.push(stroke(rest[i], mix(colour(i), bg, 0.45), k.lw(0.26))); for (let w = 0; w < WB; w++) if (!bins[i * WB + w].empty) k.push(stroke(bins[i * WB + w], colour(i), k.lw(0.34 + (w / (WB - 1)) ** 1.35 * 4.6))); }
  const r0 = k.lw(2.5); k.push(fill(new Path().ellipse(sx, sy, r0 * 1.75), bg), fill(new Path().ellipse(sx, sy, r0 * 1.2), dark ? N.lights[2] : p.accent), fill(new Path().ellipse(sx, sy, r0 * 0.5), bg));
  // a soft floor under the words: the far streets are cut in steps, not blurred
  const ink = readable(bg, dark ? N.lights[0] : p.ink, '#ffffff', '#111111'), soft = readable(bg, mix(ink, bg, 0.3), ink); k.push(fill(new Path().rect(-8, footY, W + 16, H - footY + 8), bg));
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows: [k.words(d.subtitle, d.inscription), k.words(fmtDate(d.date), k.coords(d.spot))], ink, soft, credits: ['osm'], h: H - footY - m * 1.5 - k.bs(4.4) * 2.6, max: S * 0.12, maxLines: 2, mm: 4.4, align: 'center' });
  k.notes.push(`${V.toLocaleString('en-US')} corners, each joined to the spot by its shortest walk`); return k.scene('Every way home', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance });
}
