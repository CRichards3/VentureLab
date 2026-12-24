import type { Fire, Item, Material, Preferences, Project, Pt, Site } from './types';
import { makeItem } from './defaults';
import { bbox, dist, edgeSeg, footprint, gap, houseToYard, housePoly, inPoly, nearestOnPoly, nearestOnSeg, overlapDepth, sideDepth, sideLength, trunkPoly, yardToHouse } from './geometry';
import { runChecks } from './checks';
import { costOf } from './costs';
import { moneyRound } from './format';

export interface Layout { name: string; blurb: string; items: Item[]; notes: string[] }
type Style = 'terrace' | 'back' | 'lean';
interface Opts { dining: Material; fire: Material; planting: 'none' | 'light' | 'medium' | 'full' }
type Ctx = Pick<Project, 'site' | 'guidance' | 'costs' | 'allowances' | 'contingencyPct' | 'includeFurniture'>;

const TABLE: Record<4 | 6 | 8, [number, number]> = { 4: [4, 3], 6: [6, 3.25], 8: [8, 3.5] };
const PIT: Record<Fire, number> = { gas: 3, portable: 2.5, wood: 3.5 };
const FIRE_NAME: Record<Fire, string> = { gas: 'gas fire pit', portable: 'portable fire pit', wood: 'open wood fire pit' };
const snap = (n: number, s = 0.5) => Math.round(n / s) * s;

/** Three starting layouts. Same inputs always give the same drawings. */
export function generateLayouts(ctx: Ctx, prefs: Preferences, existing: Item[] = []): Layout[] {
  return (['terrace', 'back', 'lean'] as Style[]).map((s) => layout(s, ctx, prefs, existing.filter((i) => i.existing)));
}

function layout(style: Style, ctx: Ctx, prefs: Preferences, existing: Item[]): Layout {
  const meta: Record<Style, [string, string]> = {
    terrace: ['One terrace', 'Table and fire as close together as the clearances allow.'],
    back: ['Fire at the back', 'Eat by the house, walk out to the fire.'],
    lean: ['Smallest that works', 'Least paving that still leaves room to pull out a chair.'],
  };
  const lean = style === 'lean';
  const start: Opts = lean
    ? { dining: cheaper(prefs.surface), fire: 'gravel', planting: 'light' }
    : { dining: prefs.surface, fire: style === 'terrace' ? prefs.surface : 'gravel', planting: prefs.planting };
  const ladder: { o: Opts; say: string }[] = [{ o: start, say: '' }];
  const step = (change: Partial<Opts>, say: string) => {
    const last = ladder[ladder.length - 1].o, next = { ...last, ...change };
    if (JSON.stringify(next) !== JSON.stringify(last)) ladder.push({ o: next, say });
  };
  step({ fire: 'gravel' }, 'gravel instead of paving around the fire');
  step({ planting: 'light' }, 'planting cut back to one bed');
  step({ dining: 'concrete' }, 'poured concrete under the table');
  step({ planting: 'none' }, 'no new planting');

  let chosen = build(style, ctx, prefs, ladder[0].o, existing), used = 0;
  while (used < ladder.length - 1 && costOf(chosen.items, ctx).total.likely > prefs.budget) {
    used++; chosen = build(style, ctx, prefs, ladder[used].o, existing);
  }
  const notes = [...chosen.notes];
  const total = costOf(chosen.items, ctx).total.likely;
  if (used > 0) notes.push(`To move toward ${moneyRound(prefs.budget)} this layout uses ${ladder.slice(1, used + 1).map((l) => l.say).join(', ')}.`);
  if (total > prefs.budget) notes.push(`Still ${moneyRound(total - prefs.budget)} over budget at the likely figure.`);
  return { name: meta[style][0], blurb: meta[style][1], items: chosen.items, notes };
}
const cheaper = (m: Material): Material => (m === 'flagstone' ? 'pavers' : m === 'pavers' ? 'concrete' : m);

function build(style: Style, ctx: Ctx, prefs: Preferences, o: Opts, existing: Item[]): { items: Item[]; notes: string[] } {
  const { site, guidance: g } = ctx, lean = style === 'lean';
  const notes: string[] = [];
  let n = 0;
  const id = () => `${style[0]}${++n}`;
  const L = sideLength(site, site.house.side), D = sideDepth(site, site.house.side), v0 = site.house.projection;
  const sideways = site.house.side === 'left' || site.house.side === 'right';
  /** rectangle given along the wall x away from the wall */
  const strip = (kind: 'patio' | 'path' | 'bed', u: number, v: number, along: number, out: number, over: Partial<Item> = {}): Item => {
    const c = houseToYard(site, u, v);
    return makeItem(kind, c.x, c.y, { id: id(), w: sideways ? out : along, h: sideways ? along : out, ...over });
  };
  const items: Item[] = existing.map((i) => ({ ...i }));
  const blocked = existing.filter((i) => i.kind !== 'lawn').map((i) => (i.kind === 'tree' ? trunkPoly(i) : footprint(i)));
  const door = site.house.start + site.house.door;

  /* 1. table by the door */
  let patio: Item | null = null, table: Item | null = null;
  const pull = g.chairPull, wants = [prefs.diners, 6, 4].filter((d, i, a) => d > 0 && d <= prefs.diners && a.indexOf(d) === i) as (4 | 6 | 8)[];
  for (const seats of wants) {
    const [tw, th] = TABLE[seats];
    const zoneU = tw + (seats >= 6 ? 2 * pull : 1), zoneV = th + 2 * pull;
    const landing = style === 'lean' ? 3.5 : 5;
    const out = Math.ceil((zoneV + 0.5) * 2) / 2;
    const along = Math.ceil((zoneU + 0.5 + landing) * 2) / 2;
    if (v0 + out > D - 1 || along > L - 1) continue;
    const dirs = L - door >= door ? [1, -1] : [-1, 1];
    for (const dir of dirs) {
      let a = dir === 1 ? door - 2 : door + 2 - along;
      a = snap(Math.min(Math.max(0.5, a), L - along - 0.5));
      const p = strip('patio', a + along / 2, v0 + out / 2, along, out, { material: o.dining, group: 'table' });
      if (blocked.some((b) => overlapDepth(footprint(p), b) > 0)) continue;
      const tu = dir === 1 ? a + along - 0.25 - zoneU / 2 : a + 0.25 + zoneU / 2;
      const tc = houseToYard(site, tu, v0 + out / 2);
      patio = p; table = makeItem('dining', tc.x, tc.y, { id: id(), w: tw, h: th, seats, rot: sideways ? 90 : 0, group: 'table' });
      break;
    }
    if (patio) { if (seats !== prefs.diners) notes.push(`A table for ${prefs.diners} does not fit beside the door with room to pull chairs out. Drawn for ${seats}.`); break; }
  }
  if (prefs.diners > 0 && !patio) notes.push('No dining table fits between the back door and the yard line with chair clearance.');
  if (patio && table) items.push(patio, table);

  /* 2. fire and its ring of chairs, only where every distance works */
  const seats = Math.min(8, prefs.loungeSeats);
  const fire = prefs.fire === 'none' ? null : prefs.fire;
  const bedB = { none: 0, light: 3, medium: 3.5, full: 4 }[o.planting], bedS = { none: 0, light: 0, medium: 3, full: 3 }[o.planting];
  let ring: Item | null = null, pit: Item | null = null;
  if (fire || seats > 0) {
    const pr = fire ? PIT[fire] / 2 : 0;
    let chairR = seats > 0 ? pr + (fire ? g.fire[fire].seat : 2.4) + 1.5 : 0;
    // neighbouring chairs meet at their inner corners, so that is where the spacing is set
    const pitch = () => 2 * Math.atan(1.45 / (chairR - 1.45));
    while (seats > 1 && pitch() * (seats - 1) > Math.PI * 2 - 1.6) chairR += 0.25;
    const R = Math.ceil((seats > 0 ? chairR + 1.95 : pr + 2) * 2) / 2;
    const spot = place(style, ctx, fire, pr, R, patio, blocked, existing, bedB, bedS) ?? place(style, ctx, fire, pr, R, patio, blocked, existing, 0, 0);
    if (!spot) {
      if (fire) {
        const r = g.fire[fire];
        const others = (['gas', 'portable', 'wood'] as Fire[]).filter((f) => f !== fire && place(style, ctx, f, PIT[f] / 2, PIT[f] / 2 + g.fire[f].seat + 3.5, patio, blocked, existing, 0, 0));
        notes.push(`No spot keeps ${fire === 'wood' ? 'an' : 'a'} ${FIRE_NAME[fire]} ${r.structure} ft from the house, ${r.fence} ft from fences and clear of canopies, so none is drawn.`
          + (others.length ? ` A ${FIRE_NAME[others[0]]} would fit under the current guidance.` : ' None of the three fire types fits under the current guidance.'));
      } else notes.push('No room left for a separate seating area.');
    } else {
      const mat = o.fire;
      const pad = lean && fire ? pr + 2 : R; // lean: paving only around the fire, chairs stand on the grass
      ring = makeItem('patio', spot.x, spot.y, { id: id(), shape: 'ellipse', w: pad * 2, h: pad * 2, material: mat, group: 'fire' });
      items.push(ring);
      if (fire) { pit = makeItem('firepit', spot.x, spot.y, { id: id(), w: pr * 2, h: pr * 2, fire, group: 'fire' }); items.push(pit); }
      // chairs open toward the house so people walk in, not around
      const from = patio ?? { ...houseToYard(site, door, v0) };
      const open = Math.atan2(from.y - spot.y, from.x - spot.x);
      const spread = Math.max(pitch() * (seats - 1), Math.min(Math.PI * 1.25, 0.88 * (seats - 1)));
      for (let i = 0; i < seats; i++) {
        const t = open + Math.PI + (seats === 1 ? 0 : -spread / 2 + (spread * i) / (seats - 1));
        items.push(makeItem('seating', spot.x + Math.cos(t) * chairR, spot.y + Math.sin(t) * chairR, { id: id(), seat: 'chair', rot: Math.round((t * 180) / Math.PI + 90), group: 'fire' }));
      }
    }
  }

  /* 3. path between them */
  if (ring) {
    const from = patio ? exitPoint(site, patio, ring) : houseToYard(site, door, v0 + 0.2);
    const to = ring, len = dist(from, to) - ring.w / 2;
    const apart = patio ? gap(footprint(patio), footprint(ring)).d : len;
    if (apart > 0.2 && len > 0.5) {
      const L2 = len + 1.4, ux = (to.x - from.x) / dist(from, to), uy = (to.y - from.y) / dist(from, to);
      const mid = { x: from.x + ux * (L2 / 2 - 0.7), y: from.y + uy * (L2 / 2 - 0.7) };
      items.push(makeItem('path', mid.x, mid.y, { id: id(), w: +L2.toFixed(2), h: style === 'lean' ? 3 : 4, rot: +((Math.atan2(uy, ux) * 180) / Math.PI).toFixed(1), material: style === 'terrace' ? o.dining : 'gravel' }));
    }
  }

  /* 4. planting along the boundary, keeping clear of everything above */
  const keep = () => items.filter((i) => i.kind !== 'lawn' && i.kind !== 'tree').map((i) => footprint(i)).concat(existing.filter((i) => i.kind === 'tree').map(trunkPoly));
  const addSide = (u: number, v: number, along: number, out: number) => { if (out >= 5) addBed(u, v, along, out); };
  const addBed = (u: number, v: number, along: number, out: number) => {
    if (Math.max(along, out) < 4 || Math.min(along, out) < 1.5) return;
    const b = strip('bed', u, v, along, out);
    if (!keep().some((k) => overlapDepth(footprint(b), k) > 0.05)) items.push(b);
  };
  if (bedB) addBed(L / 2, D - bedB / 2, L, bedB);
  if (bedS) {
    const top = v0 + (patio ? sideDepthOf(patio, sideways) : 8) + 3;
    const len = D - bedB - top;
    const near = ring ? yardToHouse(site, ring).u : door;
    const first = near > L / 2 ? 0 : 1;
    for (const s of o.planting === 'full' ? [first, 1 - first] : [first]) addSide(s === 0 ? bedS / 2 : L - bedS / 2, top + len / 2, bedS, len);
    if (o.planting === 'full') {
      const pb = patio ? bbox(footprint(patio).map((p) => { const q = yardToHouse(site, p); return { x: q.u, y: q.v }; })) : { x0: door - 3, x1: door + 3 };
      const h0 = site.house.start, h1 = h0 + site.house.length;
      const right = h1 - Math.max(pb.x1, door + 3), left = Math.min(pb.x0, door - 3) - h0;
      if (right > left) addBed(h1 - right / 2, v0 + 1.25, right, 2.5); else addBed(h0 + left / 2, v0 + 1.25, left, 2.5);
    }
  }

  /* 5. trees, where the canopy stays clear of the fire */
  const wantTrees = { none: 0, light: 0, medium: 1, full: 2 }[o.planting];
  let planted = 0;
  for (const [u, v] of [[5, D - 5], [L - 5, D - 5], [L / 2, D - 5], [5, D / 2], [L - 5, D / 2]]) {
    if (planted >= wantTrees) break;
    const c = houseToYard(site, u, v), t = makeItem('tree', c.x, c.y, { id: id(), w: 10, h: 10 });
    const need = fire ? g.fire[fire].overhead : 0;
    if (pit && gap(footprint(pit), footprint(t)).d < need) continue;
    if (items.some((i) => (i.kind === 'tree' ? dist(i, t) < (i.w + t.w) / 2 - 1 : i.kind !== 'bed' && i.kind !== 'lawn' && overlapDepth(trunkPoly(t), footprint(i)) > 0))) continue;
    if (gap(footprint(t), housePoly(site)).d < 3) continue;
    items.push(t); planted++;
  }
  return { items, notes };
}
const sideDepthOf = (p: Item, sideways: boolean) => (sideways ? p.w : p.h);

/** Where the path leaves the patio: on the outer edge, as close to the fire as it can be without falling off a corner. */
function exitPoint(site: Site, patio: Item, ring: Item): Pt {
  const b = bbox(footprint(patio).map((p) => { const q = yardToHouse(site, p); return { x: q.u, y: q.v }; }));
  const r = yardToHouse(site, ring);
  if (r.v - ring.w / 2 < b.y1 - 2 && (r.u < b.x0 || r.u > b.x1)) return houseToYard(site, r.u < b.x0 ? b.x0 : b.x1, Math.min(b.y1 - 2.2, Math.max(b.y0 + 2.2, r.v)));
  return houseToYard(site, Math.min(b.x1 - 2.2, Math.max(b.x0 + 2.2, r.u)), b.y1);
}

function place(style: Style, ctx: Ctx, fire: Fire | null, pr: number, R: number, patio: Item | null, blocked: Pt[][], existing: Item[], bedB: number, bedS: number): Pt | null {
  const { site, guidance: g } = ctx;
  const L = sideLength(site, site.house.side), D = sideDepth(site, site.house.side);
  const house = housePoly(site), rule = fire ? g.fire[fire] : { structure: 0, fence: 0, overhead: 0 };
  const pp = patio ? footprint(patio) : null, anchor = patio ? yardToHouse(site, patio) : { u: site.house.start + site.house.door, v: site.house.projection };
  const sepMin = pp ? (style === 'back' ? 3 : 0) : 0;
  let best: Pt | null = null, bestScore = -Infinity;
  for (let v = R + 0.5; v <= D - R - bedB; v += 0.5) for (let u = R + 0.5 + bedS; u <= L - R - 0.5 - bedS; u += 0.5) {
    const c = houseToYard(site, u, v);
    const n = (poly: Pt[]) => (inPoly(c, poly) ? 0 : nearestOnPoly(c, poly).d);
    const dh = n(house);
    if (dh < rule.structure + pr || dh < R) continue;
    let ok = true;
    for (const s of ['top', 'bottom', 'left', 'right'] as const) {
      if (!site.fences[s]) continue;
      const [a, b] = edgeSeg(site, s);
      if (dist(c, nearestOnSeg(c, a, b)) < rule.fence + pr) { ok = false; break; }
    }
    if (!ok) continue;
    if (existing.some((i) => (i.kind === 'tree' || i.kind === 'pergola') && n(footprint(i)) < rule.overhead + pr)) continue;
    if (blocked.some((b) => n(b) < R + 0.2)) continue;
    const sep = pp ? n(pp) - R : 0;
    if (sep < sepMin) continue;
    const du = Math.abs(u - anchor.u), dv = v - anchor.v;
    const score = style === 'back' ? v * 2 - Math.abs(u - (anchor.u > L / 2 ? L * 0.36 : L * 0.64)) * 0.5 : -Math.hypot(du, dv) - sep * 2;
    if (score > bestScore + 1e-9) { bestScore = score; best = c; }
  }
  return best;
}

export const summarise = (l: Layout, ctx: Ctx) => {
  const c = costOf(l.items, ctx), k = runChecks(l.items, ctx.site, ctx.guidance);
  return { total: c.total, stops: k.stops, warns: k.warns };
};
