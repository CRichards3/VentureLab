import type { Item, Material, Project, Site, Specs } from './types';
import { edgingLengths, isHard, netAreas } from './surfaces';
import { doorPoint, footprint, gap, housePoly, yardToHouse } from './geometry';

export const cubicYards = (sqft: number, inches: number) => (sqft * (inches / 12)) / 27;

const TAG: Record<Item['kind'], string> = { patio: 'P', path: 'W', lawn: 'L', bed: 'B', tree: 'T', firepit: 'F', dining: 'D', seating: 'S', pergola: 'O' };
const TAG_ORDER: Item['kind'][] = ['patio', 'path', 'firepit', 'pergola', 'bed', 'tree', 'lawn', 'dining', 'seating'];

/** Stable drawing tags: P1, P2, W1, F1 ... shared by the plan, the schedule, the bid form and the bid comparison. */
export function tags(items: Item[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const k of TAG_ORDER) items.filter((i) => i.kind === k).forEach((it, n) => out.set(it.id, `${TAG[k]}${n + 1}`));
  return out;
}

export interface MaterialRow { label: string; qty: number; unit: 'sq ft' | 'cu yd' | 'lin ft' | 'each'; note: string }

export interface ItemQty { item: Item; tag: string; area: number; edging: number }

export function itemQuantities(items: Item[], site: Site): ItemQty[] {
  const areas = netAreas(items, site), edges = edgingLengths(items, site), t = tags(items);
  return items.map((item) => ({
    item, tag: t.get(item.id)!, edging: edges.get(item.id) ?? 0,
    area: areas.get(item.id) ?? (item.kind === 'pergola' ? item.w * item.h : 0),
  })).sort((a, b) => TAG_ORDER.indexOf(a.item.kind) - TAG_ORDER.indexOf(b.item.kind) || a.tag.localeCompare(b.tag, 'en', { numeric: true }));
}

/** What a contractor would order or dig. New work only. */
export function takeoff(items: Item[], site: Site, specs: Specs): MaterialRow[] {
  const q = itemQuantities(items, site).filter((e) => !e.item.existing);
  const rows: MaterialRow[] = [];
  const by = (m: Material) => q.filter((e) => isHard(e.item) && (e.item.material ?? 'pavers') === m);
  const sum = (l: ItemQty[], k: 'area' | 'edging') => l.reduce((s, e) => s + e[k], 0);
  const waste = 1 + specs.wastePct / 100;
  const pav = sum(by('pavers'), 'area'), flag = sum(by('flagstone'), 'area'), con = sum(by('concrete'), 'area'), gra = sum(by('gravel'), 'area');

  if (pav > 0) rows.push({ label: 'Concrete pavers to order', qty: pav * waste, unit: 'sq ft', note: `${Math.round(pav)} sq ft laid + ${specs.wastePct}% cuts and breakage` });
  if (flag > 0) rows.push({ label: 'Flagstone to order', qty: flag * (1 + specs.flagWastePct / 100), unit: 'sq ft', note: `${Math.round(flag)} sq ft laid + ${specs.flagWastePct}% cuts` });
  if (con > 0) rows.push({ label: 'Concrete', qty: cubicYards(con, specs.concreteIn) * waste, unit: 'cu yd', note: `${specs.concreteIn}" slab over ${Math.round(con)} sq ft + ${specs.wastePct}%` });
  if (gra > 0) rows.push({ label: 'Surface gravel', qty: cubicYards(gra, specs.gravelTopIn) * waste, unit: 'cu yd', note: `${specs.gravelTopIn}" over ${Math.round(gra)} sq ft + ${specs.wastePct}%` });
  const hard = pav + flag + con + gra;
  if (hard > 0) {
    const cy = cubicYards(hard, specs.baseIn);
    rows.push({ label: 'Base gravel, delivered loose', qty: cy * specs.compaction, unit: 'cu yd', note: `${specs.baseIn}" compacted under ${Math.round(hard)} sq ft = ${cy.toFixed(1)} cu yd in place, x ${specs.compaction} for compaction` });
  }
  if (pav + flag > 0) rows.push({ label: 'Bedding sand', qty: cubicYards(pav + flag, specs.sandIn) * waste, unit: 'cu yd', note: `${specs.sandIn}" under pavers and flagstone + ${specs.wastePct}%` });
  if (hard > 0) {
    const dig = cubicYards(pav + flag, specs.baseIn + specs.sandIn + specs.paverIn) + cubicYards(con, specs.baseIn + specs.concreteIn) + cubicYards(gra, specs.baseIn + specs.gravelTopIn);
    rows.push({ label: 'Excavation, in ground', qty: dig, unit: 'cu yd', note: 'Finished surface level with existing ground. Loose soil to haul away is bulkier.' });
    rows.push({ label: 'Hard surface edging', qty: q.filter((e) => isHard(e.item)).reduce((s, e) => s + e.edging, 0), unit: 'lin ft', note: 'Exposed edges only; not along the house or where two surfaces meet' });
  }
  const beds = q.filter((e) => e.item.kind === 'bed'), bedA = sum(beds, 'area');
  if (bedA > 0) {
    rows.push({ label: 'Mulch', qty: cubicYards(bedA, specs.mulchIn), unit: 'cu yd', note: `${specs.mulchIn}" over ${Math.round(bedA)} sq ft of beds` });
    rows.push({ label: 'Bed edging', qty: sum(beds, 'edging'), unit: 'lin ft', note: 'Exposed edges only' });
    rows.push({ label: 'Shrubs and perennials', qty: Math.round(bedA / specs.sqftPerPlant), unit: 'each', note: `About one per ${specs.sqftPerPlant} sq ft. Allowance, not a planting list.` });
  }
  const lawn = sum(q.filter((e) => e.item.kind === 'lawn'), 'area');
  if (lawn > 0) rows.push({ label: 'Sod', qty: lawn * 1.05, unit: 'sq ft', note: `${Math.round(lawn)} sq ft + 5%` });
  const trees = q.filter((e) => e.item.kind === 'tree').length;
  if (trees > 0) rows.push({ label: 'New trees', qty: trees, unit: 'each', note: 'Species and size to be agreed' });
  for (const e of q.filter((x) => x.item.kind === 'firepit' && x.item.fire === 'gas')) {
    const d = gap(footprint(e.item), housePoly(site)).d;
    rows.push({ label: `Gas run to ${e.tag}, straight line`, qty: d, unit: 'lin ft', note: 'House wall to pit. The real route will be longer. Licensed trade.' });
  }
  return rows;
}

/** Position a contractor can tape out: distances from the house wall line and from the start of the house wall. */
export function location(it: Item, site: Site): { fromWall: number; along: number } {
  const c = yardToHouse(site, it);
  return { fromWall: c.v - site.house.projection, along: c.u - site.house.start };
}
export function nearestToHouse(it: Item, site: Site): number { return gap(footprint(it), housePoly(site)).d; }
export { doorPoint };

export const activeItems = (p: Project) => (p.alternatives.find((a) => a.id === p.activeId) ?? p.alternatives[0]).items;
