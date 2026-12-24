import { describe, expect, it } from 'vitest';
import { marginToMarkup, markupToMargin, priceOption, sellPrice, splitDeposit } from '../../src/engine/pricing';
import { buildProposal, documentBlocks, draftEmail, draftText } from '../../src/engine/proposal';
import { exportJob, importJob, sampleJobs } from '../../src/engine/jobs';
import { freshDefaults, job, runFrom, site } from './helpers';

describe('margin is not markup', () => {
  it('30% margin needs 42.86% markup; 30% markup is a 23.08% margin', () => { expect(marginToMarkup(30)).toBeCloseTo(42.857, 2); expect(markupToMargin(30)).toBeCloseTo(23.077, 2); });
  it('$1,000 cost', () => { expect(sellPrice(100000, 'margin', 20)).toBeCloseTo(125000); expect(sellPrice(100000, 'markup', 20)).toBeCloseTo(120000); });
});
describe('price build-up', () => {
  const j = job({ site: site([runFrom([{ len: 96 }])]) });
  it('adds up line by line', () => { const p = priceOption(j, j.options[0]!); expect(p.takeoff.lines.reduce((a, l) => a + l.cents, 0)).toBe(p.materials + p.labor + p.haul); expect(p.direct).toBe(p.materials + p.materialsTax + p.labor + p.haul + p.extras); expect(p.cost).toBe(p.direct + p.overhead); expect(p.cost + p.profit).toBe(p.price); expect(p.price % 500).toBe(0); expect(p.marginPct).toBeGreaterThanOrEqual(20); expect(p.marginPct).toBeLessThan(20.2); });
  it('minimum charge lifts small jobs and reports the real margin', () => { const s = job({ site: site([runFrom([{ len: 8 }])]) }); s.rates.minimumCents = 250000; const p = priceOption(s, s.options[0]!); expect(p.minimumApplied).toBe(true); expect(p.price).toBe(250000); expect(p.marginPct).toBeCloseTo(((250000 - p.cost) / 250000) * 100); });
  it('no fence, no price', () => { const e = job(); const p = priceOption(e, e.options[0]!); expect(p.price).toBe(0); expect(p.total).toBe(0); });
  it('customer tax sits on top of the price', () => { const t = job({ site: j.site }); t.rates.customerTaxPct = 6; const p = priceOption(t, t.options[0]!); expect(p.total).toBe(p.price + Math.round(p.price * 0.06)); });
  it('deposit steps always add up to the total', () => { expect(splitDeposit(100001, [33.33, 33.33, 33.34]).reduce((a, b) => a + b)).toBe(100001); });
});
describe('customer proposal', () => {
  const jobs = sampleJobs(freshDefaults());
  it('samples are clean and priced good < better < best', () => jobs.forEach(j => { expect(documentBlocks(j)).toEqual([]); const v = buildProposal(j).options.map(o => o.priceCents); expect(v).toEqual([...v].sort((a, b) => a - b)); expect(new Set(v).size).toBe(3); }));
  it('blocks a bad payment schedule, no options, and an empty drawing', () => { const a = structuredClone(jobs[0]!); a.proposal.deposit[0]!.pct = 20; expect(documentBlocks(a)[0]).toContain('110%'); const b = structuredClone(jobs[0]!); b.options.forEach(o => (o.enabled = false)); expect(documentBlocks(b)[0]).toContain('at least one'); expect(documentBlocks(job())[0]).toContain('No fence line'); });
  it('valid-until crosses months', () => { const a = structuredClone(jobs[0]!); a.proposal.date = '2026-12-24'; expect(buildProposal(a).validUntil).toBe('2027-01-23'); });
  it('mentions 811, private lines, property line', () => { const t = buildProposal(jobs[0]!).beforeWeDig.join(' '); expect(t).toMatch(/811/); expect(t).toMatch(/private lines/); expect(t).toMatch(/property line/); });
  it('drafts carry totals and no internals', () => { const v = buildProposal(jobs[2]!), t = draftEmail(v).body + draftText(v); expect(t).toContain('Good'); expect(t).not.toMatch(/margin|markup|overhead|labor rate|cost/i); });
});
describe('job files', () => {
  it('round trips a job without changing a cent', () => sampleJobs(freshDefaults()).forEach(j => { const r = importJob(exportJob(j), freshDefaults()); expect(r.ok).toBe(true); if (r.ok) { expect(r.job.site).toEqual(j.site); expect(r.job.options.map(o => priceOption(r.job, o).total)).toEqual(j.options.map(o => priceOption(j, o).total)); expect(buildProposal(r.job)).toEqual(buildProposal(j)); } }));
  it('refuses junk with a plain message', () => { expect(importJob('{', freshDefaults())).toMatchObject({ ok: false }); expect(importJob('[]', freshDefaults())).toMatchObject({ ok: false }); expect(importJob('{"schema":9,"site":{},"options":[]}', freshDefaults())).toMatchObject({ ok: false }); });
  it('repairs broken fields and drops script URLs', () => { const j = JSON.parse(exportJob(sampleJobs(freshDefaults())[1]!)); j.job.site.background = { dataUrl: 'javascript:alert(1)' }; j.job.rates.overheadPct = 'lots'; j.job.options[0].spec.maxSpacingFt = 0; j.job.site.runs[0].segments = []; const r = importJob(JSON.stringify(j), freshDefaults()); expect(r.ok).toBe(true); if (r.ok) { expect(r.job.site.background).toBeNull(); expect(r.job.rates.overheadPct).toBe(15); expect(r.job.options[0]!.spec.maxSpacingFt).toBe(10); expect(r.job.site.runs[0]!.segments).toHaveLength(2); } });
});
