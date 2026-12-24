import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sampleJobs } from '../../src/engine/jobs';
import { priceOption } from '../../src/engine/pricing';
import { money } from '../../src/engine/units';
import { makeCrew, makeProposal } from '../../src/pdf';
import { freshDefaults } from './helpers';
let has = true; try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch { has = false; }
const text = (d: ReturnType<typeof makeProposal>) => { const t = mkdtempSync(join(tmpdir(), 'pl-')), f = join(t, 'a.pdf'); writeFileSync(f, Buffer.from(d.output('arraybuffer'))); const s = execFileSync('pdftotext', ['-layout', f, '-']).toString(); rmSync(t, { recursive: true }); return s; };
describe.skipIf(!has)('words that really end up in the PDFs (needs pdftotext)', () => {
  it.each(sampleJobs(freshDefaults()).map(j => [j.name, j] as const))('%s', (_, j) => {
    const t = text(makeProposal(j)), c = text(makeCrew(j));
    for (const o of j.options) { const p = priceOption(j, o); expect(t).toContain(money(p.total, true)); for (const k of [p.cost, p.direct, p.materials, p.labor, p.overhead, p.profit]) expect(t).not.toContain(money(k)); }
    expect(t).not.toMatch(/margin|markup|overhead|profit|labor rate|NaN|undefined/i); expect(t).not.toContain(j.customer.notes); expect(t).toMatch(/Signature/); expect(t).toMatch(/811/); expect(t).toMatch(/Scale: 1 in = \d+ ft/);
    expect(c).not.toMatch(/\$|NaN|undefined|margin|markup/i); expect(c).toContain('Materials order');
  });
  it('proposals fit two pages', () => sampleJobs(freshDefaults()).forEach(j => expect(makeProposal(j).getNumberOfPages()).toBe(2)));
});
