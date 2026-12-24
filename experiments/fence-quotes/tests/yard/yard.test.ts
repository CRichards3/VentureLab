import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cell, catalogCsv, importCatalog, parseCsv, toCsv, leadsCsv } from '../../src/yard/csv';
import { cleanDesign, packDesign, unpackDesign } from '../../src/yard/share';
import { addGate, addSide, patchGate, removeSide, setSide, sides } from '../../src/yard/edit';
import { cleanCustomer, leadEmail, makeLead, publicSupplier } from '../../src/yard/leads';
import { estimate, priceText } from '../../src/yard/estimate';
import { demoLeads, demoSuppliers, freshDesign, shape } from '../../src/yard/suppliers';
import { checkCustomer } from '../../src/yard/model';
import { contrast, onColor, readable } from '../../src/yard/color';
import { money } from '../../src/engine/units';
const [tamsin, salt, wells] = demoSuppliers() as [ReturnType<typeof demoSuppliers>[0], ReturnType<typeof demoSuppliers>[0], ReturnType<typeof demoSuppliers>[0]];
const who = { name: 'Pat Test', email: 'pat@example.com' };

describe('spreadsheets', () => {
  it('reads quotes, doubled quotes, commas, line breaks, tabs, CRLF and a byte-order mark', () => { expect(parseCsv('\uFEFFsku,name\r\n1,"Post, 8 ft ""heavy"""\r\n2,"two\nlines"\r\n')).toEqual([['sku', 'name'], ['1', 'Post, 8 ft "heavy"'], ['2', 'two\nlines']]); expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]); });
  it('never writes a cell a spreadsheet would run', () => { for (const s of ['=1+1', '+1', '-2+3', '@SUM(A1)', '\t=1']) expect(cell(s).replace(/^"/, '')[0]).toBe("'"); expect(cell('-4.50')).toBe('-4.50'); expect(cell(-3)).toBe('-3'); });
  it('anything written reads back the same', () => fc.assert(fc.property(fc.array(fc.array(fc.string().filter(s => !/^[=+\-@\t\r]/.test(s) && s.trim() !== ''), { minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 6 }), rows => { expect(parseCsv(toCsv(rows))).toEqual(rows); })));
  it('a downloaded price list uploads back with nothing changed', () => { for (const s of [tamsin, salt, wells]) { const r = importCatalog(s.catalog, catalogCsv(s.catalog)); expect([r.changed, r.added, r.problems]).toEqual([0, 0, []]); } });
  it('a two-column file from another system updates prices by SKU', () => { const c = tamsin.catalog[0]!, r = importCatalog(tamsin.catalog, `Item Number,Retail\n${c.sku},"$1,234.50"\nNOPE-1,5\n${tamsin.catalog[1]!.sku},call us`); expect(r.changed).toBe(1); expect(r.items[0]!.cents).toBe(123450); expect(r.problems.length).toBe(2); expect(r.problems[0]).toContain('NOPE-1'); });
  it('rejects a file without the right headings', () => expect(importCatalog(tamsin.catalog, 'a,b\n1,2').problems[0]).toContain('"sku"'));
  it('the request export carries customer text safely', () => { const l = demoLeads([tamsin])[0]!; expect(leadsCsv([{ ...l, customer: { ...l.customer, name: '=HYPERLINK("http://x")' } }])).toContain("'=HYPERLINK"); });
});
describe('links', () => {
  it('a plan survives a trip through a link', () => { for (const sh of ['back', 'around', 'corner', 'straight'] as const) { const d = { ...freshDesign(salt), ...shape(sh), pool: true, wall: true, leaveOut: ['gravel'] }, back = unpackDesign(packDesign(d))!; expect([back.pool, back.windy, back.wall, back.leaveOut]).toEqual([true, false, true, ['gravel']]); const a = estimate(salt, d), b = estimate(salt, back); expect(b.lines.map(l => [l.sku, l.qty])).toEqual(a.lines.map(l => [l.sku, l.qty])); } });
  it('stays short enough to text', () => expect(packDesign(freshDesign(salt)).length).toBeLessThan(400));
  it('rubbish is refused, not trusted', () => { for (const s of ['', 'abc', '%%%', packDesign(freshDesign(salt)).slice(0, 40), 'A'.repeat(30000)]) expect(unpackDesign(s)).toBeNull(); expect(cleanDesign({ v: 1, heightFt: Infinity, site: { runs: [], gates: [] } })).toBeNull(); const d = freshDesign(salt); expect(cleanDesign({ ...d, site: { ...d.site, runs: Array.from({ length: 50 }, () => d.site.runs[0]) } })).toBeNull(); });
});
describe('editing', () => {
  const d = () => ({ ...freshDesign(tamsin), ...shape('back') });
  it('typing a length changes that side and keeps the corners square', () => { const x = d(), n = setSide(x, x.site.runs[0]!.id, 2, 80), len = sides(n).map(s => Math.round(s.len * 100) / 100); expect(len[2]).toBe(80); expect([len[1], len[3]]).toEqual([45, 45]); });
  it('a box stays a box', () => { const x = { ...freshDesign(tamsin), ...shape('around') }, len = sides(setSide(x, x.site.runs[0]!.id, 0, 100)).map(s => Math.round(s.len)); expect(len[0]).toBe(100); expect(len[2]).toBe(100); expect(len[1]).toBe(len[3]); });
  it('separate sections and gates add up', () => { const x = addSide(d(), 30, 0, true); expect(x.site.runs.length).toBe(2); const y = addGate(x, 'd10'); expect(y.site.gates.length).toBe(2); const e = estimate(tamsin, y); expect(e.blocked).toBe(false); expect(e.layout.gates.length).toBe(2); const z = patchGate(y, y.site.gates[1]!.id, { opening: 12 }); expect(estimate(tamsin, z).layout.gates.some(g => g.opening === 12)).toBe(true); });
  it('removing every side leaves nothing to price, not a crash', () => { let x = d(); for (let i = 0; i < 12 && x.site.runs.length; i++) x = removeSide(x, x.site.runs[0]!.id, 0); const e = estimate(tamsin, x); expect(e.lines).toEqual([]); expect(e.blocked).toBe(true); });
});
describe('estimates', () => {
  const e = (p: object, s = tamsin) => estimate(s, { ...freshDesign(s), ...p }), codes = (x: ReturnType<typeof e>, level: string) => x.notes.filter(n => n.level === level).map(n => n.code);
  it('a pool plan under 4 ft, or in split rail, is stopped', () => { expect(codes(e({ styleId: 'split-rail', heightFt: 3, pool: true }), 'stop')).toContain('pool-type'); expect(codes(e({ styleId: 'pine-privacy', heightFt: 6, pool: true }), 'stop')).toEqual([]); });
  it('a pool plan orders self-closing hinges and a pool latch instead of the usual ones', () => { for (const [s, id] of [[tamsin, 'pine-privacy'], [salt, 'cl-black'], [salt, 'alum-black']] as const) { const r = e({ styleId: id, pool: true }, s).lines.map(l => l.role); expect(r).toContain('gate-hinges-self'); expect(r).toContain('gate-latch-pool'); expect(r).not.toContain('gate-latch'); expect(r).not.toContain('gate-hinges'); } });
  it('wind and retaining walls are passed on', () => expect(codes(e({ windy: true, wall: true }), 'check')).toEqual(expect.arrayContaining(['wind', 'wall'])));
  it('every plan says to call 811 and check the line', () => expect(codes(e({}), 'tip')).toEqual(['811', 'line']));
  it('leaving a line out takes its cost out and nothing else', () => { const a = e({}), l = a.lines[0]!, b = e({ leaveOut: [l.role] }); expect(b.subtotal).toBe(a.subtotal - l.total!); expect(b.lines.length).toBe(a.lines.length); });
  it('longer fences never cost less', () => fc.assert(fc.property(fc.integer({ min: 20, max: 120 }), fc.integer({ min: 1, max: 60 }), fc.constantFrom(...tamsin.styles.map(s => s.id)), (len, more, styleId) => { const d = { ...freshDesign(tamsin), ...shape('straight'), styleId }, run = d.site.runs[0]!.id; expect(estimate(tamsin, setSide(d, run, 0, len + more)).subtotal).toBeGreaterThanOrEqual(estimate(tamsin, setSide(d, run, 0, len)).subtotal); }), { numRuns: 60 }));
  it('prices show the way the yard chose', () => { expect(priceText(tamsin, 123400, money)).toBe('$1,234'); expect(priceText(salt, 100000, money)).toBe('$920 to $1,080'); expect(priceText(wells, 100000, money)).toBe('Price on request'); });
});
describe('requests', () => {
  it('needs a name and one way to reach the person', () => { expect(Object.keys(checkCustomer({}))).toEqual(['name', 'email']); expect(checkCustomer({ name: 'A', phone: '555-010-0100' })).toEqual({}); expect(checkCustomer({ name: 'A', email: 'a@b' }).email).toBeTruthy(); expect(checkCustomer({ name: 'A', phone: '123' }).phone).toBeTruthy(); });
  it('works the list out again and ignores figures the page sent', () => { const r = makeLead(tamsin, { ...freshDesign(tamsin), lines: [{ sku: 'x', qty: 1 }], subtotal: 1 }, { ...who, status: 'won', admin: true }, []); if (!r.ok) throw new Error(r.error); expect(r.lead.subtotalCents).toBe(estimate(tamsin, freshDesign(tamsin)).subtotal); expect(r.lead.status).toBe('new'); expect(JSON.stringify(r.lead)).not.toContain('admin'); });
  it('strips control characters and long text', () => { const c = cleanCustomer({ name: 'A\u0000B', email: 'a@b.co\r\nBcc: x@y.z', notes: 'x'.repeat(9000), role: 'king' }); expect(c.name).toBe('AB'); expect(c.email).not.toMatch(/[\r\n]/); expect(c.notes.length).toBe(2000); expect(c.role).toBe('homeowner'); });
  it('a yard that hides prices does not send them to the browser', () => { expect(publicSupplier(wells).catalog.every(c => c.cents === 0)).toBe(true); expect(publicSupplier(salt).settings.notifyEmail).toBe(''); });
  it('the email draft has what the counter needs', () => { const l = demoLeads([tamsin])[0]!, m = leadEmail(tamsin, l); expect(m.body).toContain(l.customer.phone); expect(m.body).toContain(l.lines[0]!.sku); expect(m.subject).toContain(l.ref); });
});
describe('yard colors', () => { it('text on any brand color stays readable', () => fc.assert(fc.property(fc.integer({ min: 0, max: 0xffffff }), n => { const h = '#' + n.toString(16).padStart(6, '0'); expect(contrast(h, onColor(h))).toBeGreaterThan(4.2); expect(contrast(readable(h), '#ffffff')).toBeGreaterThan(4.5); }))); });
