import type { Bid, Project } from './types';
import { makeItem, newProject } from './defaults';
import { generateLayouts } from './generate';

/** Invented yard and invented bids, for trying the tool. Labelled as a sample wherever it appears. */
export function sampleProject(): Project {
  const p = newProject('Sample yard');
  p.site = {
    ...p.site, width: 52, depth: 40,
    house: { side: 'top', start: 6, length: 36, projection: 0, door: 14 },
    northDeg: 160,
    facts: { gateWidthIn: 42, existingSurface: 'Thin lawn, old 8 x 8 ft concrete step by the door', slope: 'Falls about 6 in. from the house to the back fence', drainage: 'Puddle near the left fence after heavy rain', utilities: '', hoa: '', notes: 'Keep the maple at the back right.' },
  };
  p.prefs = { budget: 24000, diners: 6, fire: 'gas', loungeSeats: 4, surface: 'pavers', planting: 'medium' };
  const maple = makeItem('tree', 44, 31, { id: 'maple', w: 14, h: 14, existing: true });
  const ls = generateLayouts(p, p.prefs, [maple]);
  p.alternatives = [1, 0, 2].map((k, i) => ({ id: `opt${i}`, name: ls[k].name, items: ls[k].items.map((it) => ({ ...it, id: `${i}-${it.id}` })), notes: ls[k].notes }));
  p.activeId = 'opt0';
  return p;
}

/** Three made-up bids against the sample yard. The lowest headline price leaves lines blank. */
export function sampleBids(keys: { key: string; likely: number | null }[]): Bid[] {
  const mk = (id: string, name: string, k: number, skip: string[], general: [number | null, number | null, number | null], answers: Bid['answers']): Bid => {
    const prices: Bid['prices'] = {};
    let g = 0;
    for (const l of keys) prices[l.key] = l.likely === null ? general[g++] ?? null : skip.some((s) => l.key.startsWith(s)) ? null : Math.round((l.likely * k) / 10) * 10;
    return { id, name, prices, extras: 0, answers };
  };
  return [
    mk('s1', 'Sample bidder A', 1.05, ['F'], [null, null, null], { base: '3', warranty: '1' }),
    mk('s2', 'Sample bidder B', 1.02, [], [900, 650, 0], { base: '6', edge: 'Yes, aluminium', warranty: '5' }),
    mk('s3', 'Sample bidder C', 0.95, [], [0, 0, 450], { base: '4', edge: 'Yes, plastic', warranty: '2' }),
  ];
}
