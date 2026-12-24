import { describe, expect, it } from 'vitest';
import { checkLine, checkProject, claimSheet, risks, suggestFacts } from '../src/engine/claims';
import { compare, dimensions, quantities } from '../src/engine/units';
import type { Fact, Line, Project } from '../src/engine/types';

const F = (id: string, kind: Fact['kind'], label: string, value: string, o: Partial<Fact> = {}): Fact => ({ id, kind, label, value, ...o });
const P = (facts: Fact[]): Project => ({ version: 1, id: 't', product: { brand: 'Ostrel', name: 'Flask 750', description: '' }, facts, photos: [], brand: { ground: '#000000', ink: '#ffffff', accent: '#ff0000', font: 'sofia' }, style: 'poster', scenes: [] });
const FACTS = [F('cold', 'measure', 'Keeps drinks cold', '24 hours', { condition: 'Filled at 4 °C, room at 21 °C' }), F('vol', 'measure', 'Holds', '750 ml'), F('mass', 'measure', 'Weighs', '365 g'), F('dims', 'dimension', 'Size', '275 × 78 mm'), F('cols', 'variants', 'Colours', 'Rust, Pine, Chalk'), F('price', 'price', 'Price', '$38'), F('was', 'price', 'Was', '$48'), F('ret', 'offer', 'Returns', 'Free returns for 60 days'), F('run', 'measure', 'Battery', 'up to 10 hours'), F('clin', 'feature', 'Study', 'Clinically proven grip'), F('clin2', 'feature', 'Study', 'Clinically tested lid', { source: 'Lab report 12' })];
const check = (text: string, ids: string[] = [], extra: Partial<Line> = {}) => checkLine({ id: 'l', slot: 'title', text, factIds: ids, ...extra }, 's', P(FACTS));

describe('reading quantities', () => {
  it.each([['750 ml', 'volume', 750], ['0.75 L', 'volume', 750], ['24 hours', 'time', 86400], ['24h', 'time', 86400], ['365 g', 'mass', 365], ['12.9 oz', 'mass', 365.7], ['$1,299.50', 'money', 1299.5], ['40 °F', 'tempC', 4.44], ['50%', 'percent', 50], ['900 lumens', 'light', 900], ['27.5 cm', 'length', 275], ['420D', 'denier', 420], ['three', 'count', 3], ['two hours', 'time', 7200]])('%s', (t, dim, v) => { const q = quantities(t); expect(q).toHaveLength(1); expect(q[0]!.dim).toBe(dim); expect(q[0]!.value).toBeCloseTo(v, 1); });
  it('shares units across ranges and dimensions', () => { expect(quantities('2700–5000 K').map((q) => q.dim)).toEqual(['kelvin', 'kelvin']); expect(dimensions('275 x 78 mm')).toEqual([275, 78]); expect(dimensions('45 × 29 × 17 cm')).toEqual([450, 290, 170]); });
  it('finds number words anywhere, not just at the start', () => expect(quantities('In the box: Two spare gaskets').map((q) => q.value)).toEqual([2]));
  it('does not read units into ordinary words', () => { expect(quantities('2 great lids')[0]!.dim).toBe('count'); expect(quantities('someone lost it')).toEqual([]); });
  it('compares across units and rejects lookalikes', () => { const c = (a: string, b: string) => compare(quantities(a)[0]!, quantities(b)[0]!); expect(c('0.75 L', '750 ml')).toBe('exact'); expect(c('24 oz', '24 hours')).toBe('unit'); expect(c('370 g', '365 g')).toBe('rounded'); expect(c('$39', '$38')).toBe('differs'); expect(c('£38', '$38')).toBe('unit'); });
});

describe('numbers', () => {
  it('traces a number to its fact', () => { expect(check('24 hours cold', ['cold']).status).toBe('traced'); expect(check('0.75 L', ['vol']).status).toBe('traced'); expect(check('27.5 cm tall', ['dims']).status).toBe('traced'); });
  it('blocks a number nobody supplied', () => { const c = check('Cold for 36 hours', ['cold']); expect(c.status).toBe('blocked'); expect(c.issues[0]!.message).toContain('24 hours'); });
  it('blocks an unlinked number but points to the right fact', () => { const c = check('750 ml'); expect(c.status).toBe('blocked'); expect(c.issues[0]!.suggest).toBe('vol'); });
  it('blocks the right number with the wrong unit', () => { const c = check('Holds 750 g', ['vol']); expect(c.status).toBe('blocked'); expect(c.issues[0]!.message).toMatch(/different unit/); });
  it('blocks "over" when the fact only says the figure', () => expect(check('Cold for over 24 hours', ['cold']).status).toBe('blocked'));
  it('will not drop an "up to"', () => { expect(check('10 hours of battery', ['run']).status).toBe('blocked'); expect(check('Up to 10 hours of battery', ['run']).status).toBe('traced'); });
  it('checks every number in a line', () => expect(check('750 ml, 300 g', ['vol', 'mass']).status).toBe('blocked'));
  it('notes rounding', () => { const c = check('370 g', ['mass']); expect(c.status).toBe('traced'); expect(c.notes.join()).toMatch(/rounded/); });
  it('counts listed items', () => { expect(check('Three colours', ['cols']).status).toBe('traced'); expect(check('Four colours', ['cols']).status).toBe('blocked'); });
  it('works out a discount from two prices', () => { expect(check('Save 20%', ['price', 'was']).status).toBe('traced'); const c = check('Save 40%', ['price', 'was']); expect(c.status).toBe('blocked'); expect(c.issues[0]!.message).toContain('20.8%'); });
  it('does not treat the product name as a claim', () => expect(check('Ostrel Flask 750', ['name']).status).toBe('traced'));
  it('reminds about a missing condition', () => expect(check('24 hours', ['cold']).notes.join()).toContain('4 °C'));
});

describe('risky words', () => {
  it.each([['The best flask', 'superlative'], ['The lightest flask', 'superlative'], ['#1 flask', 'superlative'], ["World's toughest", 'superlative'], ['Clinically proven', 'science'], ['Doctor recommended', 'science'], ['BPA-free', 'science'], ['Eco-friendly steel', 'environment'], ['Leakproof', 'absolute'], ['100% waterproof', 'absolute'], ['Guaranteed cold', 'absolute'], ['Lighter than steel', 'comparative'], ['Best-selling flask', 'popularity'], ['Only 5 left', 'urgency'], ['Today only', 'urgency'], ['Free brush', 'free'], ['Made in Italy', 'origin']])('blocks "%s"', (t, k) => { const c = check(t, ['vol']); expect(c.status).toBe('blocked'); expect(c.issues.map((i) => i.kind)).toContain(k); });
  it('leaves innocent -est and similar words alone', () => { for (const t of ['Take a rest', 'Honest steel', 'Forest walks', 'Free-standing base', 'Never mind'.replace('Never', 'Do not')]) expect(risks(t)).toEqual([]); });
  it('passes "free" when an offer says so', () => expect(check('Free returns for 60 days', ['ret']).status).toBe('traced'));
  it('"clinically proven" needs a fact AND a source', () => { const c = check('Clinically proven grip', ['clin']); expect(c.status).toBe('blocked'); expect(c.issues[0]!.message).toMatch(/source/); expect(check('Clinically tested lid', ['clin2']).status).toBe('traced'); });
});

describe('plain lines, confirmation and readiness', () => {
  it('calls to action are not claims', () => { expect(check('Shop now').status).toBe('copy'); expect(check('In the box').status).toBe('copy'); });
  it('a harmless line still needs a link', () => { expect(check('Goes where you go').status).toBe('unlinked'); });
  it('a link must have something to do with the line', () => expect(check('Goes where you go', ['vol']).status).toBe('unlinked'));
  it('confirmation needs a reason and dies when the wording changes', () => { const t = 'The best flask'; expect(check(t, [], { confirmed: { wording: t, note: 'ok' } }).status).toBe('blocked'); expect(check(t, [], { confirmed: { wording: t, note: 'Won the 2026 group test' } }).status).toBe('confirmed'); const c = check('The very best flask', [], { confirmed: { wording: t, note: 'Won the 2026 group test' } }); expect(c.status).toBe('blocked'); expect(c.notes.join()).toMatch(/no longer counts/); });
  it('editing a fact re-opens the line that used it', () => { const p = P(FACTS); p.scenes = [{ id: 's', type: 'number', layout: 'a', duration: 2, transition: 'cut', photoIds: [], crop: { x: 0, y: 0, zoom: 1 }, lines: [{ id: 'a', slot: 'figure', text: '24 hours', factIds: ['cold'] }] }]; expect(checkProject(p).ready).toBe(true); p.facts = p.facts.map((f) => (f.id === 'cold' ? { ...f, value: '18 hours' } : f)); expect(checkProject(p)).toMatchObject({ ready: false, open: 1 }); p.facts = p.facts.filter((f) => f.id !== 'cold'); expect(checkProject(p).ready).toBe(false); });
  it('an empty project is not ready', () => expect(checkProject(P([])).ready).toBe(false));
  it('suggests the matching fact first', () => expect(suggestFacts('Holds 0.75 L', P(FACTS))[0]).toBe('vol'));
  it('the claim sheet lists each line and cannot inject a formula', () => { const p = P(FACTS); p.scenes = [{ id: 's', type: 'number', layout: 'a', duration: 2, transition: 'cut', photoIds: [], crop: { x: 0, y: 0, zoom: 1 }, lines: [{ id: 'a', slot: 'figure', text: '=1+1', factIds: [] }, { id: 'b', slot: 'note', text: '24 hours', factIds: ['cold'] }] }]; const r = claimSheet(p).split('\r\n'); expect(r).toHaveLength(3); expect(r[1]).toContain(`"'=1+1"`); expect(r[2]).toContain('"traced"'); });
});
