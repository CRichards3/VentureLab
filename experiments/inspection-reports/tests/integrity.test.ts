import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { canonicalJson, sha256, sha256Sync } from '../src/core/hash';
import { checkIntegrity, lockInspection, placeOf } from '../src/core/seal';
import { BackupError, backupParts, fromBase64, parseBackup, planMerge, toBase64 } from '../src/core/backup';
import { redactText, WITHHELD } from '../src/core/redact';
import { exifDateTime } from '../src/core/exif';
import { fmtDate, fmtStamp } from '../src/core/format';
import { fitWithin } from '../src/media/photo';
import { insp, item, sample } from './helpers';

const node = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

describe('hashing', () => {
  it('plain and WebCrypto versions agree with node at every padding boundary', async () => {
    for (const n of [0, 1, 3, 55, 56, 57, 63, 64, 65, 119, 120, 1000, 70001]) { const b = Uint8Array.from({ length: n }, (_, i) => (i * 31 + 7) & 255); expect(sha256Sync(b)).toBe(node(b)); expect(await sha256(b)).toBe(node(b)); }
    expect(sha256Sync(new TextEncoder().encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('canonical JSON ignores key order and undefined, keeps array order', () => { expect(canonicalJson({ b: 1, a: [2, { d: undefined, c: null }] })).toBe('{"a":[2,{"c":null}],"b":1}'); expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1])); });
});

describe('locking', () => {
  const place = { address: '1 Road', unit: '2' }, at = { utc: '2026-03-03T19:00:00.000Z', offsetMin: -480 };
  it('verifies the sample and notices any edit', async () => {
    const d = await sample(), i = d.inspections[1], blobs = new Map(d.photos.map((p) => [p.id, p]));
    expect(await checkIntegrity(i, blobs)).toMatchObject({ ok: true, checked: 17 });
    for (const change of [(x: any) => { x.rooms[0].items[2].condition = 'good'; }, (x: any) => { x.rooms[1].items[1].note += '.'; }, (x: any) => { x.date = '2026-02-27'; }, (x: any) => { x.tenants.pop(); }, (x: any) => { x.rooms[0].items[0].photos[0].added.utc = '2026-02-27T00:00:00.000Z'; }, (x: any) => { x.locked.address = 'Elsewhere'; }]) { const c = structuredClone(i); change(c); expect((await checkIntegrity(c, blobs)).recordOk).toBe(false); }
  });
  it('names a changed photo and a lost photo', async () => {
    const d = await sample(), i = d.inspections[0], blobs = new Map(d.photos.map((p) => [p.id, { ...p, data: p.data.slice() }]));
    blobs.get('sample-living-floor-a')!.data[5000] ^= 1; blobs.delete('sample-bath-tile-a');
    expect(await checkIntegrity(i, blobs)).toMatchObject({ ok: false, recordOk: true, badPhotos: ['sample-living-floor-a'], missingPhotos: ['sample-bath-tile-a'] });
  });
  it('addenda do not disturb the lock, and a record locks only once', async () => {
    const l = await lockInspection(insp('a', '2026-03-03', [item('A', 'good')]), place, at); l.addenda.push({ id: 'x', by: 'tenant', at, text: 'later' });
    expect((await checkIntegrity(l, new Map())).ok).toBe(true); await expect(lockInspection(l, place, at)).rejects.toThrow(/already locked/);
  });
  it('a later address edit does not touch a locked record', async () => { const l = await lockInspection(insp('a', '2026-03-03', [item('A', 'good')]), place, at); expect(placeOf(l, { address: 'New', unit: '' })).toEqual(place); });
});

describe('backup', () => {
  const text = async () => [...backupParts(await sample(), '2026-12-24T00:00:00.000Z')].join('');
  it('round-trips every byte', async () => { const d = await sample(), r = await parseBackup(await text()); expect(r.badPhotos + r.missingPhotos).toBe(0); expect(r.dataset.properties).toEqual(d.properties); expect(r.dataset.inspections).toEqual(d.inspections); expect(r.dataset.photos.length).toBe(34); r.dataset.photos.forEach((p, k) => expect(node(p.data)).toBe(node(d.photos[k].data))); });
  it('restored records still pass their integrity check', async () => { const { dataset: d } = await parseBackup(await text()); for (const i of d.inspections) expect((await checkIntegrity(i, new Map(d.photos.map((p) => [p.id, p])))).ok).toBe(true); });
  it('base64 survives all byte values and large inputs', () => { const b = Uint8Array.from({ length: 100_003 }, (_, i) => i & 255); expect(node(fromBase64(toBase64(b)))).toBe(node(b)); });
  it('reports altered and absent photos', async () => { const j = JSON.parse(await text()); const b = fromBase64(j.photos[0].data); b[9000] ^= 1; j.photos[0].data = toBase64(b); j.photos.pop(); expect(await parseBackup(JSON.stringify(j))).toMatchObject({ badPhotos: 1, missingPhotos: 1 }); });
  it('rejects wrong, truncated or malformed files with a readable reason', async () => {
    const t = await text(), j = JSON.parse(t), mod = (f: (x: any) => void) => { const c = structuredClone({ ...j, photos: j.photos.slice(0, 1) }); f(c); return JSON.stringify(c); };
    for (const [bad, re] of [['{', /not a readable/], [t.slice(0, 5000), /not a readable/], ['{"a":1}', /not an Asfound/], [mod((x) => { x.version = 9; }), /version 9/], [mod((x) => { x.inspections[0].rooms[0].items[0].condition = 'awful'; }), /invalid/], [mod((x) => { x.properties = []; }), /no property/], [mod((x) => { x.photos[0].data = btoa('<svg onload=alert(1)>'); }), /not a JPEG/], [mod((x) => { x.inspections[0].rooms = 5; }), /not a list/]] as [string, RegExp][]) { const e = await parseBackup(bad).catch((x) => x); expect(e).toBeInstanceOf(BackupError); expect(e.message).toMatch(re); }
  });
  it('merging adds, updates drafts, and never replaces a locked record', async () => {
    const d = await sample(), none = { properties: [], inspections: [], photoIds: new Set<string>() }; expect(planMerge(none, d)).toMatchObject({ added: 2, updated: 0, kept: 0 });
    const tampered = structuredClone(d.inspections[0]); tampered.updatedAt = '2099-01-01'; tampered.rooms[0].items[2].condition = 'damaged';
    const p = planMerge({ properties: d.properties, inspections: d.inspections, photoIds: new Set(d.photos.map((x) => x.id)) }, { ...d, inspections: [tampered] }); expect(p).toMatchObject({ added: 0, updated: 0, kept: 1 }); expect(p.write.inspections).toEqual([]);
    const old = insp('dr', '2026-01-01', [item('A', 'good')]), newer = { ...old, updatedAt: '2027-01-01' }, loc = (i: any) => ({ properties: [], inspections: [i], photoIds: new Set<string>() }), inc = (i: any) => ({ properties: [], inspections: [i], photos: [] });
    expect(planMerge(loc(old), inc(newer)).updated).toBe(1); expect(planMerge(loc(newer), inc(old)).kept).toBe(1);
  });
  it('restores photos this device has lost for a record it keeps', async () => { const d = await sample(); expect(planMerge({ properties: d.properties, inspections: d.inspections, photoIds: new Set() }, d).write.photos).toHaveLength(34); });
});

describe('redaction', () => {
  it('removes full names in any case and single parts as capitalised words', () => { expect(redactText('JORDAN EXAMPLE said Jordan\u2019s key fits. Example room.', ['Jordan Example'])).toBe(`${WITHHELD} said ${WITHHELD}\u2019s key fits. ${WITHHELD} room.`); });
  it('leaves ordinary words that look like names', () => { expect(redactText('The door will not close. May Smithson called.', ['Will May'])).toBe(`The door will not close. ${WITHHELD} Smithson called.`); });
  it('copes with accents and symbols', () => { expect(redactText('Zoë+ and O\u2019Neil (Zoë)', ['Zoë O\u2019Neil'])).toBe(`${WITHHELD}+ and ${WITHHELD} (${WITHHELD})`); expect(redactText('a', ['', ' '])).toBe('a'); });
});

describe('photo handling', () => {
  const exif = (le: boolean, sub: boolean) => {
    const t = new Uint8Array(200), dv = new DataView(t.buffer), s = (o: number, x: string) => [...x].forEach((c, i) => { t[o + i] = c.charCodeAt(0); });
    dv.setUint16(0, 0xffd8); dv.setUint16(2, 0xffe1); dv.setUint16(4, 180); s(6, 'Exif'); const B = 12, w16 = (o: number, v: number) => dv.setUint16(B + o, v, le), w32 = (o: number, v: number) => dv.setUint32(B + o, v, le);
    s(B, le ? 'II' : 'MM'); w16(2, 42); w32(4, 8); w16(8, 1); w16(10, sub ? 0x8769 : 0x0132); w16(12, sub ? 4 : 2); w32(14, sub ? 1 : 20); w32(18, sub ? 40 : 80);
    if (sub) { w16(40, 1); w16(42, 0x9003); w16(44, 2); w32(46, 20); w32(50, 80); } s(B + 80, '2025:03:03 10:14:09'); return t;
  };
  it('reads the camera date in both byte orders and from either tag', () => { for (const le of [true, false]) for (const sub of [true, false]) expect(exifDateTime(exif(le, sub))).toBe('2025-03-03T10:14:09'); });
  it('treats absent or broken metadata as absent', () => { expect(exifDateTime(new Uint8Array([1, 2, 3]))).toBeUndefined(); expect(exifDateTime(exif(true, true).slice(0, 60))).toBeUndefined(); });
  it('downscales to 1600 on the long edge and never enlarges', () => { expect(fitWithin(4032, 3024)).toEqual([1600, 1200]); expect(fitWithin(3024, 4032)).toEqual([1200, 1600]); expect(fitWithin(800, 600)).toEqual([800, 600]); expect(fitWithin(9000, 2)).toEqual([1600, 1]); });
  it('prints times in the zone they were recorded in', () => { expect(fmtStamp({ utc: '2026-03-01T02:30:00.000Z', offsetMin: -480 })).toBe('28 Feb 2026, 18:30 UTC\u22128'); expect(fmtStamp({ utc: '2026-03-01T02:30:00.000Z', offsetMin: 330 })).toBe('1 Mar 2026, 08:00 UTC+5:30'); expect(fmtDate('2026-03-03')).toBe('3 Mar 2026'); });
});
