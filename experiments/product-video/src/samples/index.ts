import type { Project } from '../engine/types';
import karsk from '../../fixtures/karsk-pack.json';
import ostrel from '../../fixtures/ostrel-flask.json';
import pellam from '../../fixtures/pellam-lamp.json';

const files = import.meta.glob('../assets/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;
/** Fixtures name their pictures by path so the command line can read them; here the same names resolve to inlined data. */
const inline = (p: unknown): Project => { const q = structuredClone(p) as Project; for (const ph of q.photos) { const n = ph.src.split('/').pop()!; ph.src = files[`../assets/${n}`] ?? ''; } return q; };
export const SAMPLES: { key: string; what: string; make: () => Project }[] = [
  { key: 'ostrel', what: 'Insulated flask', make: () => inline(ostrel) },
  { key: 'pellam', what: 'Desk lamp', make: () => inline(pellam) },
  { key: 'karsk', what: 'Trail pack', make: () => inline(karsk) },
];
