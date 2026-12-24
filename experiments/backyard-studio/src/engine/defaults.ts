import type { Guidance, Item, Kind, Preferences, Project, Range, Site, Specs } from './types';

export interface CostEntry extends Range {
  key: string;
  label: string;
  unit: 'sq ft' | 'each' | 'lin ft' | 'per seat';
  /** 'searched' = range seen in published cost guides (search results, 24 Dec 2026). 'assumption' = our placeholder. */
  basis: 'searched' | 'assumption';
  source: string;
}

/** Installed prices, US, before local adjustment. Every one is editable. "Likely" is our pick inside the published range. */
export const COST_BOOK: CostEntry[] = [
  { key: 'surface.pavers', label: 'Concrete pavers, installed with base', unit: 'sq ft', low: 10, likely: 17, high: 25, basis: 'searched', source: 'Published guides cluster at $10-$25 per sq ft for concrete pavers. Likely figure is our pick.' },
  { key: 'surface.flagstone', label: 'Flagstone, installed', unit: 'sq ft', low: 15, likely: 21, high: 27, basis: 'searched', source: 'Published guides: $15-$27 per sq ft, premium stone reported up to $50. Likely figure is our pick.' },
  { key: 'surface.concrete', label: 'Poured concrete, plain broom finish', unit: 'sq ft', low: 4, likely: 8, high: 12, basis: 'searched', source: 'Published guides disagree: $4-$10 and $6-$12 per sq ft. Likely figure is our pick.' },
  { key: 'surface.gravel', label: 'Compacted gravel, installed', unit: 'sq ft', low: 6, likely: 10, high: 16, basis: 'searched', source: 'One guide averages $6-$16 per sq ft installed. Likely figure is our pick.' },
  { key: 'fire.gas', label: 'Built-in gas fire pit with gas line', unit: 'each', low: 1800, likely: 4000, high: 8000, basis: 'searched', source: 'One 2026 guide: $1,800 / $4,000 / $8,000. Another gives $1,500-$5,000.' },
  { key: 'fire.wood', label: 'Built-in wood-burning fire pit', unit: 'each', low: 800, likely: 2000, high: 4500, basis: 'searched', source: 'One 2026 guide: $800 / $2,000 / $4,500. Another gives $1,500-$5,000.' },
  { key: 'fire.portable', label: 'Portable fire pit (purchase)', unit: 'each', low: 150, likely: 400, high: 1200, basis: 'assumption', source: 'Placeholder. Replace with the price of the one you want.' },
  { key: 'bed', label: 'Planting bed: soil, plants, mulch', unit: 'sq ft', low: 8, likely: 15, high: 28, basis: 'assumption', source: 'Placeholder. Plant size moves this a lot.' },
  { key: 'bed.edging', label: 'Bed edging', unit: 'lin ft', low: 3, likely: 7, high: 14, basis: 'assumption', source: 'Placeholder.' },
  { key: 'lawn', label: 'New sod with soil prep', unit: 'sq ft', low: 1, likely: 2, high: 3.5, basis: 'assumption', source: 'Placeholder.' },
  { key: 'tree', label: 'New tree, planted', unit: 'each', low: 250, likely: 600, high: 1500, basis: 'assumption', source: 'Placeholder. Depends on container size.' },
  { key: 'pergola', label: 'Pergola, installed', unit: 'sq ft', low: 30, likely: 50, high: 85, basis: 'assumption', source: 'Placeholder.' },
  { key: 'dining', label: 'Dining set (you buy it)', unit: 'per seat', low: 120, likely: 275, high: 700, basis: 'assumption', source: 'Placeholder. Table and chairs, divided by seats.' },
  { key: 'seat.chair', label: 'Lounge chair (you buy it)', unit: 'each', low: 120, likely: 300, high: 900, basis: 'assumption', source: 'Placeholder.' },
  { key: 'seat.sofa', label: 'Outdoor sofa (you buy it)', unit: 'each', low: 500, likely: 1300, high: 3500, basis: 'assumption', source: 'Placeholder.' },
  { key: 'seat.bench', label: 'Garden bench (you buy it)', unit: 'each', low: 150, likely: 400, high: 1100, basis: 'assumption', source: 'Placeholder.' },
];

export const DEFAULT_GUIDANCE: Guidance = {
  walkway: 3,
  chairPull: 3,
  fire: {
    wood: { structure: 25, fence: 25, overhead: 10, seat: 6 },
    portable: { structure: 15, fence: 15, overhead: 10, seat: 6 },
    gas: { structure: 10, fence: 10, overhead: 10, seat: 3 },
  },
};

export const GUIDANCE_NOTES = {
  walkway: '36 in. is the common furniture-layout figure in retailer guides; 48 in. is more comfortable.',
  chairPull: 'Guides give 30 to 36 in. from the table edge for a pulled-out chair.',
  wood: 'Model International Fire Code 307.4.2: 25 ft from a structure or combustible material for an open recreational fire. Local amendments differ (we saw 10, 12 and 15 ft). Check your local code.',
  portable: 'Model International Fire Code: 15 ft from a structure or combustible material for a portable outdoor fireplace. Check your local code and the maker\'s manual.',
  gas: 'No single code figure found. 10 ft is a cautious starting point used by some cities for contained fires. The burner maker\'s manual and your local code decide.',
  overhead: 'We found no published figure for overhead clearance. 10 ft measured sideways from any canopy or pergola is our own cautious assumption.',
  seat: 'Comfort, not code: guides give 36 to 60 in. for gas and 6 to 7 ft for wood.',
};

export const DEFAULT_SPECS: Specs = {
  baseIn: 4, sandIn: 1, paverIn: 2.375, concreteIn: 4, gravelTopIn: 2, mulchIn: 3,
  wastePct: 10, flagWastePct: 15, compaction: 1.25, sqftPerPlant: 4,
};

export const EMPTY_FACTS = { gateWidthIn: null, existingSurface: '', slope: '', drainage: '', utilities: '', hoa: '', notes: '' };

export const DEFAULT_SITE: Site = {
  width: 50, depth: 38,
  house: { side: 'top', start: 6, length: 34, projection: 0, door: 15 },
  fences: { top: false, right: true, bottom: true, left: true },
  northDeg: 0,
  facts: { ...EMPTY_FACTS },
};

export const DEFAULT_PREFS: Preferences = { budget: 15000, diners: 6, fire: 'gas', loungeSeats: 4, surface: 'pavers', planting: 'medium' };

let seq = 0;
export const newId = (p = 'i') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

export const KIND_LABEL: Record<Kind, string> = {
  patio: 'Patio', path: 'Path', lawn: 'New lawn', bed: 'Planting bed', tree: 'Tree', firepit: 'Fire pit',
  dining: 'Dining set', seating: 'Seating', pergola: 'Pergola',
};

export function describe(it: Item): string {
  if (it.kind === 'seating') return { chair: 'Lounge chair', sofa: 'Sofa', bench: 'Bench' }[it.seat ?? 'chair'];
  if (it.kind === 'firepit') return { gas: 'Gas fire pit', portable: 'Portable fire pit', wood: 'Wood fire pit' }[it.fire ?? 'gas'];
  if (it.kind === 'dining') return `Dining set for ${it.seats ?? 4}`;
  if (it.kind === 'tree') return it.existing ? 'Existing tree' : 'New tree';
  return (it.existing ? 'Existing ' + KIND_LABEL[it.kind].toLowerCase() : KIND_LABEL[it.kind]);
}

export function makeItem(kind: Kind, x: number, y: number, over: Partial<Item> = {}): Item {
  const base: Record<Kind, Partial<Item>> = {
    patio: { w: 14, h: 12, material: 'pavers' },
    path: { w: 12, h: 4, material: 'gravel' },
    lawn: { w: 16, h: 12 },
    bed: { w: 12, h: 4 },
    tree: { w: 12, h: 12, shape: 'ellipse' },
    firepit: { w: 3, h: 3, shape: 'ellipse', fire: 'gas' },
    dining: { w: 6, h: 3, seats: 6 },
    seating: { w: 2.6, h: 2.8, seat: 'chair' },
    pergola: { w: 12, h: 10 },
  };
  return { id: newId(), kind, x, y, w: 4, h: 4, rot: 0, shape: 'rect', ...base[kind], ...over };
}

export function newProject(name = 'My backyard'): Project {
  const id = newId('a');
  return {
    version: 1, name, site: structuredClone(DEFAULT_SITE), prefs: { ...DEFAULT_PREFS },
    guidance: structuredClone(DEFAULT_GUIDANCE), specs: { ...DEFAULT_SPECS }, costs: {}, allowances: [],
    contingencyPct: 10, includeFurniture: true,
    alternatives: [{ id, name: 'Option A', items: [], notes: [] }], activeId: id, bids: [],
  };
}
