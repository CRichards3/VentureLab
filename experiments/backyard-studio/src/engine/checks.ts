import type { Fire, Guidance, Item, Pt, Site } from './types';
import { bbox, edgeSeg, footprint, gap, housePoly, inPoly, nearestOnSeg, overlapDepth, pullZone, trunkPoly } from './geometry';
import { GUIDANCE_NOTES, describe } from './defaults';
import { clear } from './format';
import { isHard } from './surfaces';
import { tags } from './quantities';
import { clearanceField, routeTo, type Route } from './route';

export type Level = 'stop' | 'warn' | 'ok';
export interface Check {
  id: string;
  level: Level;
  rule: 'bounds' | 'overlap' | 'walkway' | 'chairs' | 'fire' | 'seat' | 'surface' | 'access';
  title: string;
  detail: string;
  itemIds: string[];
  /** dimension line to draw */
  line?: [Pt, Pt];
  measured?: number;
  required?: number;
  source?: string;
}
export interface CheckResult { checks: Check[]; routes: { id: string; route: Route }[]; stops: number; warns: number }

const solid = (it: Item) => it.kind === 'dining' || it.kind === 'seating' || it.kind === 'firepit';
const OVER = 1 / 12 + 0.02; // ignore overlaps under an inch
const EPS = 0.02;

export function runChecks(items: Item[], site: Site, g: Guidance): CheckResult {
  const checks: Check[] = [];
  const routes: CheckResult['routes'] = [];
  const t = tags(items);
  const short = (it: Item) => (it.kind === 'dining' ? 'Dining set' : describe(it));
  const nm = (it: Item) => `${short(it)} ${t.get(it.id)}`;
  const low = (it: Item) => `${short(it).toLowerCase()} ${t.get(it.id)}`;
  const house = housePoly(site);

  /* inside the yard, outside the house */
  for (const it of items) {
    const b = bbox(it.kind === 'tree' ? trunkPoly(it) : footprint(it));
    const out = Math.max(-b.x0, -b.y0, b.x1 - site.width, b.y1 - site.depth);
    if (out > OVER) checks.push({ id: `bounds-${it.id}`, level: 'stop', rule: 'bounds', title: `${nm(it)} crosses the yard line`, detail: `It runs ${clear(out)} past the edge of the yard you entered.`, itemIds: [it.id], measured: out });
    const inHouse = overlapDepth(it.kind === 'tree' ? trunkPoly(it) : footprint(it), house);
    if (inHouse > OVER) checks.push({ id: `house-${it.id}`, level: 'stop', rule: 'bounds', title: `${nm(it)} runs into the house`, detail: `It overlaps the house wall by ${clear(inHouse)}.`, itemIds: [it.id], measured: inHouse });
  }

  /* solid things on top of each other */
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    const pair = (k: (x: Item) => boolean, l: (x: Item) => boolean) => (k(a) && l(b)) || (k(b) && l(a));
    const isTree = (x: Item) => x.kind === 'tree', isBed = (x: Item) => x.kind === 'bed';
    if (!pair(solid, (x) => solid(x) || isBed(x) || isTree(x)) && !pair(isTree, isTree)) continue;
    const pa = isTree(a) ? trunkPoly(a) : footprint(a), pb = isTree(b) ? trunkPoly(b) : footprint(b);
    const d = overlapDepth(pa, pb);
    if (d > OVER) checks.push({ id: `overlap-${a.id}-${b.id}`, level: 'stop', rule: 'overlap', title: `${nm(a)} and ${nm(b)} overlap`, detail: `They share the same ground by ${clear(d)}.${solid(a) && a.kind === 'dining' || b.kind === 'dining' ? ' Dining sets include their pushed-in chairs.' : ''}`, itemIds: [a.id, b.id], measured: d });
  }

  /* trees standing in paving */
  for (const tr of items.filter((i) => i.kind === 'tree')) {
    const p = items.find((h) => isHard(h) && overlapDepth(trunkPoly(tr), footprint(h)) > 0);
    if (p) checks.push({ id: `trunk-${tr.id}`, level: 'warn', rule: 'surface', title: `${nm(tr)} stands in ${low(p)}`, detail: 'Digging for a base cuts roots. Move the paving, or ask bidders how they would protect the tree.', itemIds: [tr.id, p.id] });
  }

  /* chairs */
  const hardPolys = items.filter(isHard).map((h) => footprint(h));
  for (const d of items.filter((i) => i.kind === 'dining')) {
    const zone = pullZone(d, g.chairPull);
    const table = footprint({ ...d, kind: 'patio' });
    let worst: { d: number; from: Pt; to: Pt; what: string; id?: string } | null = null;
    const consider = (poly: Pt[], what: string, id?: string) => {
      if (overlapDepth(zone, poly) <= EPS) return;
      const m = gap(table, poly);
      if (!worst || m.d < worst.d) worst = { ...m, what, id };
    };
    consider(house, 'the house wall');
    for (const o of items) if (o.id !== d.id && (solid(o) || o.kind === 'bed')) consider(footprint(o), low(o), o.id);
    for (const o of items) if (o.kind === 'tree') consider(trunkPoly(o), low(o), o.id);
    for (const s of ['top', 'bottom', 'left', 'right'] as const) {
      const [a, b] = edgeSeg(site, s);
      const zb = bbox(zone);
      const past = s === 'top' ? -zb.y0 : s === 'bottom' ? zb.y1 - site.depth : s === 'left' ? -zb.x0 : zb.x1 - site.width;
      if (past > EPS) {
        const m = table.map((p) => ({ p, q: nearestOnSeg(p, a, b) })).map((e) => ({ d: Math.hypot(e.p.x - e.q.x, e.p.y - e.q.y), from: e.p, to: e.q })).sort((x, y) => x.d - y.d)[0];
        if (!worst || m.d < (worst as { d: number }).d) worst = { ...m, what: site.fences[s] ? 'the fence' : 'the yard line' };
      }
    }
    const w = worst as { d: number; from: Pt; to: Pt; what: string; id?: string } | null;
    if (w && w.d < g.chairPull - EPS) checks.push({ id: `chairs-${d.id}`, level: 'warn', rule: 'chairs', title: `Chairs at ${low(d)} cannot pull out`, detail: `${clear(w.d)} from the table edge to ${w.what}. Allow ${clear(g.chairPull)}.`, itemIds: w.id ? [d.id, w.id] : [d.id], line: [w.from, w.to], measured: w.d, required: g.chairPull, source: GUIDANCE_NOTES.chairPull });
    else checks.push({ id: `chairs-${d.id}`, level: 'ok', rule: 'chairs', title: `Chairs at ${low(d)} pull out freely`, detail: `At least ${clear(g.chairPull)} clear from the table edge on every seated side.`, itemIds: [d.id], required: g.chairPull, source: GUIDANCE_NOTES.chairPull });

    if (hardPolys.length) {
      const onAny = hardPolys.some((h) => overlapDepth(footprint(d), h) > 0);
      const off = maxOff(zone, hardPolys);
      if (onAny && off > 0.15) checks.push({ id: `edge-${d.id}`, level: 'warn', rule: 'surface', title: `Chairs at ${low(d)} roll off the paving`, detail: `A pulled-out chair would sit up to ${clear(off)} past the paved edge. Widen the surface or move the table.`, itemIds: [d.id], measured: off });
    }
  }

  /* furniture half on, half off */
  for (const s of items.filter((i) => i.kind === 'seating')) {
    if (!hardPolys.length) break;
    const f = footprint(s);
    if (!hardPolys.some((h) => overlapDepth(f, h) > 0.1)) continue;
    const off = maxOff(f, hardPolys);
    if (off > 0.25) checks.push({ id: `edge-${s.id}`, level: 'warn', rule: 'surface', title: `${nm(s)} hangs off the paving`, detail: `Part of it sits ${clear(off)} past the paved edge and will rock.`, itemIds: [s.id], measured: off });
  }

  /* fire */
  for (const f of items.filter((i) => i.kind === 'firepit')) {
    const kind: Fire = f.fire ?? 'gas';
    const r = g.fire[kind], fp = footprint(f), src = GUIDANCE_NOTES[kind];
    const fireCheck = (key: string, what: string, m: { d: number; from: Pt; to: Pt }, need: number, source: string, ids: string[] = []) => {
      const bad = m.d < need - EPS;
      checks.push({
        id: `fire-${key}-${f.id}`, level: bad ? 'warn' : 'ok', rule: 'fire', measured: m.d, required: need, source, itemIds: [f.id, ...ids], line: [m.from, m.to],
        title: bad ? `${nm(f)} is ${clear(m.d)} from ${what}` : `${nm(f)} clears ${what}`,
        detail: `${clear(m.d)} measured, guidance set to ${clear(need)}. Check your local code.`,
      });
    };
    fireCheck('house', 'the house', gap(fp, house), r.structure, src);
    let fence: { d: number; from: Pt; to: Pt } | null = null;
    for (const s of ['top', 'bottom', 'left', 'right'] as const) {
      if (!site.fences[s]) continue;
      const [a, b] = edgeSeg(site, s);
      for (const p of fp) { const q = nearestOnSeg(p, a, b), d = Math.hypot(p.x - q.x, p.y - q.y); if (!fence || d < fence.d) fence = { d, from: p, to: q }; }
    }
    if (fence) fireCheck('fence', 'the fence', fence, r.fence, src);
    let over: { d: number; from: Pt; to: Pt } | null = null, overItem: Item | null = null;
    for (const o of items) if (o.kind === 'tree' || o.kind === 'pergola') { const m = gap(fp, footprint(o)); if (!over || m.d < over.d) { over = m; overItem = o; } }
    if (over && overItem && (over as { d: number }).d < r.overhead - EPS) {
      const m = over as { d: number; from: Pt; to: Pt }, o = overItem as Item;
      if (m.d <= 0) checks.push({ id: `fire-over-${f.id}`, level: 'stop', rule: 'fire', title: `${nm(f)} is under ${low(o)}`, detail: 'Move the fire out from under anything overhead.', itemIds: [f.id, o.id], measured: 0, required: r.overhead, source: GUIDANCE_NOTES.overhead });
      else fireCheck('over', `${low(o)} overhead`, m, r.overhead, GUIDANCE_NOTES.overhead, [o.id]);
    } else if (over) fireCheck('over', 'trees and pergolas overhead', over, r.overhead, GUIDANCE_NOTES.overhead);
    const near = items.filter((i) => i.kind === 'seating').map((s) => ({ s, m: gap(fp, footprint(s)) })).filter((e) => e.m.d < 10).sort((a, b) => a.m.d - b.m.d)[0];
    if (near) {
      const bad = near.m.d < r.seat - EPS && near.m.d > 0;
      if (near.m.d > 0) checks.push({ id: `seat-${f.id}`, level: bad ? 'warn' : 'ok', rule: 'seat', title: bad ? `${nm(near.s)} is too close to the fire` : `Seats sit clear of ${low(f)}`, detail: `Nearest seat ${clear(near.m.d)} from the pit. Allow ${clear(r.seat)}.`, itemIds: [near.s.id, f.id], line: [near.m.from, near.m.to], measured: near.m.d, required: r.seat, source: GUIDANCE_NOTES.seat });
    }
  }

  /* can you actually walk there */
  const targets = items.filter((i) => i.kind === 'dining' || i.kind === 'firepit' || (i.kind === 'seating' && i.seat === 'sofa'));
  if (targets.length) {
    const field = clearanceField(items, site);
    for (const it of targets) {
      const ring = it.kind === 'firepit' ? items.filter((s) => s.kind === 'seating' && gap(footprint(it), footprint(s)).d < 9) : [];
      const found = routeTo(field, [it, ...ring].map((x) => footprint(x)), g.walkway);
      if (!found) { checks.push({ id: `walk-${it.id}`, level: 'stop', rule: 'walkway', title: `No way through to ${low(it)}`, detail: 'Every way there from the back door is blocked or under 6" wide.', itemIds: [it.id], required: g.walkway, source: GUIDANCE_NOTES.walkway }); continue; }
      routes.push({ id: it.id, route: found });
      const bad = found.width < g.walkway - EPS;
      checks.push({
        id: `walk-${it.id}`, level: bad ? 'warn' : 'ok', rule: 'walkway', itemIds: [it.id], required: g.walkway, source: GUIDANCE_NOTES.walkway,
        measured: Number.isFinite(found.width) ? found.width : undefined, line: bad && found.pinch ? found.pinch : undefined,
        title: bad ? `Tight squeeze on the way to ${low(it)}` : `Clear walk from the door to ${low(it)}`,
        detail: bad ? `The best route narrows to ${clear(found.width)}. Allow ${clear(g.walkway)}.` : `At least ${clear(g.walkway)} wide all the way.`,
      });
    }
  }

  /* can machinery get in: the most common reason two bids are far apart */
  const gate = site.facts.gateWidthIn;
  if (gate !== null && gate < 48) checks.push({ id: 'access', level: 'warn', rule: 'access', title: `A ${gate}" gate limits machinery`, detail: 'Many compact loaders need about 4 ft or more. Ask bidders how they will move soil and gravel, and whether hand-carrying is in the price. (Our rule of thumb.)', itemIds: [], measured: gate / 12, required: 4 });

  const rank = { stop: 0, warn: 1, ok: 2 };
  checks.sort((a, b) => rank[a.level] - rank[b.level]);
  return { checks, routes, stops: checks.filter((c) => c.level === 'stop').length, warns: checks.filter((c) => c.level === 'warn').length };
}

/** Furthest point of `poly` from the union of `covers`, sampled along its outline. */
function maxOff(poly: Pt[], covers: Pt[][]): number {
  let worst = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.5));
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n };
      let d = Infinity;
      for (const c of covers) { if (inPoly(p, c, 0.01)) { d = 0; break; } d = Math.min(d, distTo(p, c)); }
      worst = Math.max(worst, d);
    }
  }
  return worst;
}
function distTo(p: Pt, poly: Pt[]) {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) { const q = nearestOnSeg(p, poly[i], poly[(i + 1) % poly.length]); d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y)); }
  return d;
}
