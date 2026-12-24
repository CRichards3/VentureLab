import { mkdirSync, writeFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { comparisonPdf, inspectionPdf } from '../src/pdf/reports';
import { fonts, insp, item, root, sample } from './helpers';

const now = { utc: '2026-12-24T09:00:00.000Z', offsetMin: 0 }, out = `${root}/fixtures/pdf`; mkdirSync(out, { recursive: true });
const pages = async (b: Uint8Array) => (await PDFDocument.load(b)).getPageCount();

describe('PDF reports', () => {
  it('builds the sample reports, with and without names, on both papers', async () => {
    const d = await sample(), blobs = new Map(d.photos.map((p) => [p.id, p])), [a, b] = d.inspections, p = d.properties[0];
    for (const [n, make] of [['sample-move-in', () => inspectionPdf(p, a, blobs, fonts(), { paper: 'letter', redactNames: false, now })], ['sample-move-out', () => inspectionPdf(p, b, blobs, fonts(), { paper: 'letter', redactNames: false, now })], ['sample-comparison', () => comparisonPdf(p, b, a, blobs, fonts(), { paper: 'letter', redactNames: false, now })], ['sample-comparison-no-names-a4', () => comparisonPdf(p, a, b, blobs, fonts(), { paper: 'a4', redactNames: true, now })]] as [string, () => Promise<Uint8Array>][]) {
      const bytes = await make(); writeFileSync(`${out}/${n}.pdf`, bytes); expect(await pages(bytes)).toBeGreaterThan(5);
    }
  });
  it('survives awkward input: long words, empty records, lost photos', async () => {
    const p = { id: 'p', address: 'X'.repeat(300), unit: '', createdAt: '', updatedAt: '' }, d = await sample();
    const nasty = insp('n', '2026-01-01', [item('Long '.repeat(60), 'damaged', { note: `${'W'.repeat(500)}\n\nsecond line\t\u0142\u00f3d\u017a ${'word '.repeat(900)}`, photos: d.inspections[0].rooms[0].items[0].photos })]);
    const bytes = await inspectionPdf(p, nasty, new Map(), fonts(), { paper: 'a4', redactNames: true, now }); expect(await pages(bytes)).toBeGreaterThan(4);
    expect(await pages(await inspectionPdf(p, insp('e', '2026-01-01', []), new Map(), fonts(), { paper: 'letter', redactNames: false, now }))).toBe(4);
    writeFileSync(`${process.env.TMPDIR ?? '/tmp'}/asfound-awkward.pdf`, bytes);
  });
});
