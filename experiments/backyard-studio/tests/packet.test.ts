import fs from 'fs';
import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { buildPacket, pickScale, textWidth, wrap } from '../src/pdf/packet';
import { renderPdf } from '../src/pdf/render';
import { woffToSfnt } from '../src/pdf/woff';
import { sampleBids, sampleProject } from '../src/engine/sample';
import { scopeLines } from '../src/engine/bids';
import { costOf } from '../src/engine/costs';
import { runChecks } from '../src/engine/checks';
import { makeItem } from '../src/engine/defaults';

const text = (pages: ReturnType<typeof buildPacket>) => pages.flatMap((p) => p.prims).filter((x) => x.t === 'text').map((x) => (x as { s: string }).s).join('\n');
const font = (f: string) => woffToSfnt(new Uint8Array(fs.readFileSync(`node_modules/@fontsource/${f}`)));
const fonts = { sans: font('national-park/files/national-park-latin-400-normal.woff'), bold: font('national-park/files/national-park-latin-700-normal.woff'), mono: font('share-tech-mono/files/share-tech-mono-latin-400-normal.woff') };

describe('packet', () => {
  const p = sampleProject(), scope = scopeLines(costOf(p.alternatives[0].items, p).lines);
  p.bids = sampleBids(scope);
  it('sample yard has nothing that fails to fit', () => { for (const a of p.alternatives) expect(runChecks(a.items, p.site, p.guidance).checks.filter((c) => c.level !== 'ok' && c.rule !== 'access').map((c) => c.title + c.detail)).toEqual([]); });
  it('contractor copy never shows money or the budget', () => {
    const t = text(buildPacket(p, { copy: 'contractor', date: '24 Dec 2026' }));
    expect(t).not.toMatch(/\$|budget/i); expect(t).toMatch(/Bid form/); expect(t).toMatch(/Materials take-off/);
  });
  it('owner copy adds costs and the comparison sheet', () => {
    const pages = buildPacket(p, { copy: 'owner', date: '24 Dec 2026' });
    expect(text(pages)).toMatch(/Your cost ranges/); expect(text(pages)).toMatch(/Budget \$24,000/);
    expect(pages.flatMap((x) => x.fields).filter((f) => f.name.startsWith('cmp.1.') && f.value).length).toBeGreaterThan(5);
  });
  it('every scope line is on the bid form, with one unit and one total field', () => {
    const f = buildPacket(p, { copy: 'contractor', date: '' }).flatMap((x) => x.fields).map((x) => x.name);
    for (const l of scope) { expect(f).toContain(`unit.${l.key}`); expect(f).toContain(`total.${l.key}`); }
    expect(new Set(f).size).toBe(f.length);
  });
  it('keeps text and fields on the page, even with 60 items', () => {
    const big = structuredClone(p);
    for (let i = 0; i < 50; i++) big.alternatives[0].items.push(makeItem('patio', 5 + (i % 10) * 4, 5 + Math.floor(i / 10) * 6, { w: 3, h: 3 }));
    for (const pg of buildPacket(big, { copy: 'owner', date: 'x' })) {
      for (const f of pg.fields) { expect(f.x).toBeGreaterThan(0); expect(f.x + f.w).toBeLessThanOrEqual(pg.w - 30); expect(f.y + f.h).toBeLessThanOrEqual(pg.h - 36); }
      for (const t of pg.prims) if (t.t === 'text') { expect(t.y).toBeLessThan(pg.h - 10); if (t.anchor === 'start') expect(t.x + textWidth(t.s, t.size, t.font)).toBeLessThanOrEqual(pg.w - 20); }
    }
  }, 30_000);
  it('picks a standard scale that fits', () => {
    expect(pickScale(61, 49, 572, 560).label).toBe(`1/8" = 1'-0"`); expect(pickScale(30, 30, 572, 560).k).toBe(18); expect(pickScale(200, 100, 572, 560).k).toBe(2.4);
  });
  it('wraps long words', () => expect(wrap('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa b', 40, 10, 'mono').every((l) => textWidth(l, 10, 'mono') <= 40)).toBe(true));
  it('writes a real PDF with fillable fields', async () => {
    const pages = buildPacket(p, { copy: 'owner', date: '24 Dec 2026' }), bytes = await renderPdf(pages, fonts, { title: 'Sample yard' });
    if (process.env.PDF_OUT) fs.writeFileSync(process.env.PDF_OUT, bytes);
    const d = await PDFDocument.load(bytes);
    expect(d.getPageCount()).toBe(pages.length); expect(d.getForm().getFields().length).toBe(pages.flatMap((x) => x.fields).length);
    expect(d.getPage(0).getSize()).toEqual({ width: 792, height: 612 });
  }, 30_000);
});
