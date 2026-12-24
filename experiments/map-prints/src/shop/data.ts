import { compose } from '../compositions';
import type { Design } from '../compositions/design';
import { addData } from '../data/add';
import { fromDataUri } from '../data/bin';
import { NeedsData, refId, type DataRef } from '../data/need';
import type { Scene } from '../engine/scene';
import { loadFonts } from '../fonts/load';
/** Map pieces for the twelve sample prints, packed into the page so that the previews work offline. Made by scripts/shop-data.mjs. */
const files = import.meta.glob('./data/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const held = Object.keys(files).map(k => { const [kind, lat, lon, radius] = k.slice(7, -4).split('_'); return { k, kind, lat: +lat, lon: +lon, radius: +radius }; });
/** The piece itself, or another of the same ground that still covers the sheet: requests ask for 15% more than a drawing needs. */
const uriFor = (r: DataRef) => files[`./data/${refId(r.kind, r).replace(/[:,]/g, '_')}.bin`] ?? files[held.find(h => h.kind === r.kind && Math.hypot((h.lat - r.lat) * 111000, (h.lon - r.lon) * 85000) + r.radius <= h.radius * 1.12)?.k ?? ''];
const cache = new Map<string, Scene>();
export class NotHere extends Error {}
export function draw(d: Design): Scene {
  loadFonts(); const k = JSON.stringify(d), hit = cache.get(k); if (hit) return hit; let last = '';
  for (let i = 0; i < 12; i++) {
    try { const s = compose(d, null); cache.set(k, s); if (cache.size > 24) cache.delete(cache.keys().next().value!); return s; } catch (e) {
      if (!(e instanceof NeedsData)) throw e; const id = refId(e.ref.kind, e.ref), u = uriFor(e.ref); if (!u || id === last) throw new NotHere(`That place is not part of this practice shop. (${id})`); last = id; addData(fromDataUri(u));
    }
  }
  throw new NotHere('That place is not part of this practice shop.');
}
/** Drawing is heavy, so jobs run one at a time and stale ones are dropped. */
let chain: Promise<unknown> = Promise.resolve();
export function queue<T>(job: () => T, stale: () => boolean): Promise<T | null> { const p = chain.then(() => new Promise(r => setTimeout(r, 16))).then(() => (stale() ? null : job())); chain = p.catch(() => {}); return p; }
