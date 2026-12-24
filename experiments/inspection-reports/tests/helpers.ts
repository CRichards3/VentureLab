import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Condition, Inspection, Item, PhotoMeta } from '../src/core/types';
import { buildSample } from '../src/demo/build';
import type { FontBytes } from '../src/pdf/layout';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const jpg = (n: string) => new Uint8Array(readFileSync(`${root}/fixtures/photos/${n}.jpg`));
export const sample = () => buildSample(jpg, { width: 960, height: 720 });
const f = (p: string) => new Uint8Array(readFileSync(`${root}/node_modules/@fontsource/${p}.woff`));
const N = 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next', MO = 'atkinson-hyperlegible-mono/files/atkinson-hyperlegible-mono';
export const fonts = (): FontBytes => ({ regular: [f(`${N}-latin-400-normal`), f(`${N}-latin-ext-400-normal`)], bold: [f(`${N}-latin-700-normal`), f(`${N}-latin-ext-700-normal`)], mono: [f(`${MO}-latin-400-normal`)] });

export const photo = (id: string, matches?: string): PhotoMeta => ({ id, sha256: '0'.repeat(64), mime: 'image/jpeg', width: 4, height: 3, bytes: 10, added: { utc: '2026-03-03T18:14:00.000Z', offsetMin: -480 }, ...(matches ? { matches } : {}) });
export const item = (name: string, condition: Condition, o: Partial<Item> = {}): Item => ({ id: `${name}-${Math.random()}`, key: name.toLowerCase(), name, condition, note: '', photos: [], ...o });
export const insp = (id: string, date: string, items: Item[], o: Partial<Inspection> = {}): Inspection => ({
  id, propertyId: 'p', type: 'move_in', date, inspector: '', tenants: [], tenantRemarks: '', updatedAt: `${date}T00:00:00.000Z`, addenda: [], rooms: [{ id: `${id}-r`, key: 'living-room', name: 'Living room', template: 'living', items }], ...o,
});
