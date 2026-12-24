import type { Item, Project } from './types';
import { makeItem, newProject } from './defaults';

/** The landing page plan: a fixed small yard where only the fire circle moves and the path follows it. */
export function heroProject(): Project {
  const p = newProject('Landing page yard');
  p.site = { ...p.site, width: 46, depth: 34, northDeg: 160, house: { side: 'top', start: 4, length: 34, projection: 0, door: 9 } };
  p.prefs.budget = 20000;
  return p;
}
export const HERO_START = { x: 15.5, y: 22 };
const PATIO = { x: 19.5, y: 5.5, w: 19, h: 11 };

export function heroItems(c: { x: number; y: number }): Item[] {
  const items: Item[] = [
    makeItem('bed', 23, 32.25, { id: 'b1', w: 46, h: 3.5 }), makeItem('bed', 44.25, 21, { id: 'b2', w: 3.5, h: 19 }), makeItem('bed', 33.5, 1.5, { id: 'b3', w: 9, h: 3 }),
    makeItem('patio', PATIO.x, PATIO.y, { id: 'p1', w: PATIO.w, h: PATIO.h, material: 'pavers' }),
    makeItem('dining', 22.6, 5.5, { id: 'd1', w: 6, h: 3.25, seats: 6 }),
    makeItem('patio', c.x, c.y, { id: 'p2', shape: 'ellipse', w: 15.5, h: 15.5, material: 'gravel' }),
    makeItem('firepit', c.x, c.y, { id: 'pit', w: 3, h: 3, fire: 'gas' }),
    makeItem('tree', 40, 10, { id: 't1', w: 11, h: 11, existing: true }), makeItem('tree', 40.5, 28.5, { id: 't2', w: 9.5, h: 9.5 }),
  ];
  // the path leaves the patio at the nearest sensible point and is only as long as it needs to be
  const from = { x: Math.min(PATIO.x + PATIO.w / 2 - 2.2, Math.max(PATIO.x - PATIO.w / 2 + 2.2, c.x)), y: PATIO.y + PATIO.h / 2 };
  const d = Math.hypot(c.x - from.x, c.y - from.y), len = d - 7.75;
  if (len > 0.3) {
    const ux = (c.x - from.x) / d, uy = (c.y - from.y) / d, L = len + 1.4;
    items.push(makeItem('path', from.x + ux * (L / 2 - 0.7), from.y + uy * (L / 2 - 0.7), { id: 'w1', w: L, h: 4, rot: (Math.atan2(uy, ux) * 180) / Math.PI, material: 'gravel' }));
  }
  const open = Math.atan2(from.y - c.y, from.x - c.x);
  for (let i = 0; i < 4; i++) { const t = open + Math.PI + (i - 1.5) * 0.92; items.push(makeItem('seating', c.x + Math.cos(t) * 6.05, c.y + Math.sin(t) * 6.05, { id: `s${i}`, rot: (t * 180) / Math.PI + 90, group: 'ring' })); }
  return items;
}
export const clampHero = (c: { x: number; y: number }) => ({ x: Math.min(35, Math.max(7.9, c.x)), y: Math.min(25.6, Math.max(8, c.y)) });
