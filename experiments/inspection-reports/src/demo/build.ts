import type { Inspection, PhotoBlob, PhotoMeta, Property, Stamp } from '../core/types';
import type { Dataset } from '../core/backup';
import { sha256 } from '../core/hash';
import { OVERALL, slug } from '../core/templates';
import { lockInspection } from '../core/seal';
import { SAMPLE_ROOMS } from './sampleData';

export const SAMPLE_PROPERTY = 'sample-property';
export const SAMPLE_BEFORE = 'sample-move-in', SAMPLE_AFTER = 'sample-move-out';
const at = (day: string, min: number): Stamp => ({ utc: new Date(Date.parse(`${day}T18:02:00Z`) + min * 60000).toISOString(), offsetMin: -480 });

/** Builds the sample unit from the drawn pictures. Fixed ids and times, so it always produces the same record codes. */
export async function buildSample(picture: (name: string) => Uint8Array<ArrayBuffer>, size: { width: number; height: number }): Promise<Dataset> {
  const property: Property = { id: SAMPLE_PROPERTY, address: '18 Sample Street, Exampleton, CA', unit: 'Unit 3', createdAt: at('2025-03-03', -20).utc, updatedAt: at('2025-03-03', -20).utc, sample: true };
  const photos: PhotoBlob[] = [], out: Inspection[] = [];
  for (const [k, side] of (['a', 'b'] as const).entries()) {
    const day = k ? '2026-02-28' : '2025-03-03'; let min = 0;
    const rooms = [];
    for (const r of SAMPLE_ROOMS) {
      const items = [];
      for (const it of r.items) {
        const list: PhotoMeta[] = []; min += 1;
        for (const v of it[3]) {
          const data = picture(`${v}-${side}`), id = `sample-${v}-${side}`; min += 1;
          photos.push({ id, mime: 'image/jpeg', data });
          list.push({ id, sha256: await sha256(data), mime: 'image/jpeg', ...size, bytes: data.length, added: at(day, min), ...(k ? { matches: `sample-${v}-a` } : {}) });
        }
        const [condition, note] = it[k ? 2 : 1];
        items.push({ id: `${side}-${slug(r.name)}-${slug(it[0])}`, key: slug(it[0]), name: it[0], ...(it[0] === OVERALL ? { view: true as const } : {}), condition, note, photos: list });
      }
      rooms.push({ id: `${side}-${slug(r.name)}`, key: slug(r.name), name: r.name, template: r.template, items });
    }
    const draft: Inspection = {
      id: k ? SAMPLE_AFTER : SAMPLE_BEFORE, propertyId: property.id, type: k ? 'move_out' : 'move_in', date: day, inspector: 'Pat Placeholder', tenants: ['Jordan Example', 'Sam Specimen'],
      tenantRemarks: k ? 'Jordan says the blind was already hard to raise in summer 2025 and that a message was sent about it at the time.' : '', rooms, updatedAt: at(day, min).utc, addenda: [], sample: true, ...(k ? { baselineId: SAMPLE_BEFORE } : {}),
    };
    const locked = await lockInspection(draft, property, at(day, min + 6));
    if (k) locked.addenda = [{ id: 'sample-addendum', by: 'landlord', at: at('2026-03-02', 41), text: 'Radiator tested on 2 Mar 2026 with the heating back on. Warm.' }];
    out.push(locked);
  }
  return { properties: [property], inspections: out, photos };
}
