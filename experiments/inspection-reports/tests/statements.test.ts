import { describe, expect, it } from 'vitest';
import { diffInspections } from '../src/core/diff';
import { BANNED, findBanned, itemStatements, noteHint, photoStatement, summaryStatements } from '../src/core/statements';
import { CONDITIONS, CONDITION_LABEL, CONDITION_MEANING, SCOPE_NOTE } from '../src/core/labels';
import { itemNudge } from '../src/core/completeness';
import { pairLabels } from '../src/core/format';
import { ROOM_TEMPLATES } from '../src/core/templates';
import { insp, item, photo, sample } from './helpers';

const say = (a: any, b: any) => { const d = diffInspections(insp('a', '2026-03-03', a ? [a] : []), insp('b', '2027-02-28', b ? [b] : [])), [la, lb] = pairLabels(d.before, d.after); return itemStatements(d.items[0], la, lb); };

describe('statement wording', () => {
  it('states a change exactly as specified', () => { expect(say(item('Floor', 'good'), item('Floor', 'damaged'))).toEqual(['Condition recorded: Good on 3 Mar 2026; Damaged on 28 Feb 2027.']); });
  it('states improvements the same way', () => { expect(say(item('Sill', 'marked'), item('Sill', 'good'))[0]).toBe('Condition recorded: Marked on 3 Mar 2026; Good on 28 Feb 2027.'); });
  it('covers unchecked and one-sided items', () => {
    expect(say(item('A', 'not_checked'), item('A', 'marked'))[0]).toBe('Not checked on 3 Mar 2026. Condition recorded on 28 Feb 2027: Marked.');
    expect(say(item('A', 'marked'), item('A', 'not_checked'))[0]).toBe('Condition recorded on 3 Mar 2026: Marked. Not checked on 28 Feb 2027.');
    expect(say(null, item('A', 'marked'))[0]).toBe('Recorded only on 28 Feb 2027: Marked. Not listed on 3 Mar 2026.');
    expect(say(item('A', 'good'), item('A', 'good'))[0]).toBe('Condition recorded: Good on both dates.');
  });
  it('quotes notes and attributes them to a date', () => { expect(say(item('A', 'good'), item('A', 'marked', { note: ' Ring,  20 cm ' }))[1]).toBe('Note on 28 Feb 2027: \u201cRing, 20 cm\u201d'); });
  it('tells records apart when both share a date', () => { expect(pairLabels(insp('a', '2026-01-01', []), insp('b', '2026-01-01', [], { type: 'move_out' }))).toEqual(['1 Jan 2026 (move-in)', '1 Jan 2026 (move-out)']); });

  it('never produces a banned word for any pair of conditions', () => {
    const states = [null, ...CONDITIONS]; let n = 0;
    for (const x of states) for (const y of states) {
      if (!x && !y) continue;
      const d = diffInspections(insp('a', '2026-03-03', x ? [item('Floor', x, { photos: [photo('1')] })] : []), insp('b', '2027-02-28', y ? [item('Floor', y)] : [])), [la, lb] = pairLabels(d.before, d.after);
      for (const s of [...itemStatements(d.items[0], la, lb), ...summaryStatements(d), photoStatement(d.items[0], la, lb)]) { expect(findBanned(s), s).toEqual([]); n++; }
    }
    expect(n).toBeGreaterThan(100);
  });
  it('fixed wording is clean too', () => {
    const nudgeTexts = CONDITIONS.flatMap((c) => [itemNudge(item('A', c))?.text ?? '', itemNudge(item('A', c, { photos: [photo('1')] }))?.text ?? '', itemNudge(item('A', c), item('A', 'good', { photos: [photo('1')] }))?.text ?? '']);
    for (const s of [SCOPE_NOTE, ...Object.values(CONDITION_LABEL), ...Object.values(CONDITION_MEANING), ...ROOM_TEMPLATES.flatMap((t) => [t.name, ...t.items]), ...nudgeTexts]) expect(findBanned(s), s).toEqual([]);
  });
  it('the sample comparison is clean, notes included', async () => {
    const [a, b] = (await sample()).inspections, d = diffInspections(a, b), [la, lb] = pairLabels(a, b);
    expect(d.counts).toEqual({ changed: 10, note_differs: 0, one_side: 1, view: 4, same: 10 });
    for (const i of d.items) for (const s of itemStatements(i, la, lb)) expect(findBanned(s), s).toEqual([]);
  });
});

describe('findBanned', () => {
  it('finds every listed term, in any case and common endings', () => { for (const w of BANNED) expect(findBanned(`It was ${w.toUpperCase()} here`), w).not.toEqual([]); expect(findBanned('Deductions, charges, blamed')).toHaveLength(3); });
  it('leaves ordinary words alone', () => { expect(findBanned('Default lamp setting. Charger left behind. Coster table. Power outlet.')).toEqual([]); });
  it('hints on conclusions in a typed note and stays quiet on descriptions', () => { expect(noteHint('Tenant is liable for this')).toMatch(/"liable" reads as a conclusion/); expect(noteHint('Scratch, 10 cm, left of the sink')).toBeNull(); });
});
