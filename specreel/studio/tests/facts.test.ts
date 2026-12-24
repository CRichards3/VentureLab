import { describe, expect, it } from 'vitest';
import { compose, emptyBrief, length, measure, spans, stillAt } from '../src/engine/compose';
import { claimSheet, review, risks } from '../src/engine/claims';
import { DIRS, ORDER } from '../src/engine/directions/meta';
import type { Brief, Look, Photo, Project } from '../src/engine/types';
import { extract } from '../src/ui/extract';
import { parse, repair } from '../src/ui/store';
const ph = (id: string, role: Photo['role'], cutout = true): Photo => ({ id, name: id, src: 'data:image/png;base64,', role, cutout, label: role === 'variant' || role === 'detail' ? 'L' + id : undefined });
const brief: Brief = { ...emptyBrief(), brand: 'Ostrel', name: 'Ostrel 750', price: '$38', points: [{ id: 'a', text: 'Loop lid', pin: { photoId: '0', x: 0.4, y: 0.1 } }, { id: 'b', text: 'Fits a cup holder' }, { id: 'c', text: 'Flat base', pin: { photoId: '1', x: 0.5, y: 0.9 } }], specs: [{ id: 's', label: 'Holds', value: '750 ml' }, { id: 't', label: 'Finish', value: 'Powder coat' }] };
const look: Look = { direction: 'atelier', format: '9:16', duration: 15, seed: 1, music: true }, photos = [ph('0', 'hero'), ph('1', 'angle'), ph('2', 'detail', false), ph('3', 'lifestyle', false)];
const project = (o: Partial<Project> = {}): Project => ({ version: 2, id: 'x', brief, photos, look, scenes: compose(brief, photos, look), ...o });
describe('measurements', () => {
  it('splits a number from its unit', () => { expect(measure('24 hours')).toEqual({ value: '24', unit: 'hours' }); expect(measure('1,249 g')).toEqual({ value: '1,249', unit: 'g' }); expect(measure('2 to 4 people')).toEqual({ value: '2–4', unit: 'people' }); expect(measure('15%')).toEqual({ value: '15', unit: '%' }); });
  it('refuses text that is not a measurement', () => { expect(measure('Powder coat')).toBeNull(); expect(measure('3 long words that say something else')).toBeNull(); });
});
describe('storyboard', () => {
  it('lands within a second of the length asked for, in every direction', () => { for (const d of ORDER) for (const duration of [6, 10, 15, 20, 30]) for (const seed of [1, 2, 9]) { const s = compose(brief, photos, { ...look, direction: d, duration, seed }); expect(Math.abs(length(s, DIRS[d].bpm) - duration)).toBeLessThanOrEqual(1); expect(s[0].type).toBe('hero'); expect(s.at(-1)!.type).toBe('offer'); } });
  it('puts nothing on screen that is not in the brief', () => { const src = JSON.stringify([brief, photos]).toLowerCase(); for (let seed = 1; seed < 12; seed++) for (const s of compose(brief, photos, { ...look, seed, duration: 30 })) for (const t of [...Object.values(s.text), ...s.items.map((i) => i.text)]) if (t) expect(src).toContain(t.toLowerCase().split(' ')[0]); });
  it('never shows a pin on a photo it was not placed on', () => { for (let seed = 1; seed < 12; seed++) for (const s of compose(brief, photos, { ...look, seed, duration: 30 })) for (const i of s.items) if (i.pin) expect(i.photoId).toBe(s.photoIds[0]); });
  it('works from one photo and a name', () => { const s = compose({ ...emptyBrief(), name: 'Lamp' }, [ph('0', 'hero')], look); expect(s.map((x) => x.type)).toEqual(['hero', 'offer']); });
  it('returns nothing without a photo', () => expect(compose(brief, [], look)).toEqual([]));
  it('gives different versions for different seeds, and the same one twice', () => { const f = (seed: number) => JSON.stringify(compose(brief, photos, { ...look, seed })); expect(f(3)).toBe(f(3)); expect(new Set([1, 2, 3, 4, 5].map(f)).size).toBeGreaterThan(2); });
  it('stills wait for the last feature to finish appearing', () => { for (const s of spans(project().scenes, 84)) { const t = stillAt(s) - s.start; expect(t).toBeLessThan(s.dur); if (s.scene.type === 'feature') expect(t).toBeGreaterThanOrEqual(s.dur - 0.21); } });
  it('scenes follow each other without gaps', () => { const s = spans(project().scenes, 84); s.forEach((x, i) => i && expect(x.start).toBeCloseTo(s[i - 1].start + s[i - 1].dur, 6)); });
});
describe('claim check', () => {
  it('flags wording that needs proof', () => { const k = (t: string) => risks(t).map((r) => r.kind); expect(k('The best bottle')).toContain('superlative'); expect(k('Clinically proven')).toContain('health'); expect(k('Lighter than steel')).toContain('comparative'); });
  it('leaves plain facts alone', () => { for (const t of ['Solid brass counterweight', 'Holds 750 ml', 'Harvest table', 'Chest pocket']) expect(risks(t)).toEqual([]); });
  it('finds a number the seller never entered', () => { const p = project(); p.scenes[1].text.title = 'Keeps cold 36 hours'; expect(review(p).filter((f) => f.kind === 'number').map((f) => f.phrase)).toEqual(['36']); });
  it('accepts numbers from the brief', () => expect(review(project()).filter((f) => f.kind === 'number')).toEqual([]));
  it('sign-off sheet cannot smuggle a spreadsheet formula', () => { const p = project(); p.scenes[0].text.title = '=HYPERLINK("http://x")'; expect(claimSheet(p)).toContain(`"'=HYPERLINK(""http://x"")"`); });
});
describe('pasted description', () => {
  it('copies bullets and labelled lines word for word', () => expect(extract('Great lamp for reading.\n• Solid brass counterweight.\n- USB-C powered\nWeight: 2.4 lb\nMaterial: Oak\nhttps://x.com/a')).toEqual({ points: ['Solid brass counterweight', 'USB-C powered'], specs: [{ label: 'Weight', value: '2.4 lb' }, { label: 'Material', value: 'Oak' }] }));
  it('finds nothing in plain prose', () => expect(extract('A lovely lamp. It is very bright and you will like it.')).toEqual({ points: [], specs: [] }));
});
describe('project files', () => {
  it('refuses files that are not projects', () => { for (const t of ['', '[]', '{"version":1}', '{"version":2,"brief":{},"photos":[{"src":"http://a/b.png"}]}']) expect(() => parse(t)).toThrow(); });
  it('refuses an unknown direction', () => expect(() => parse(JSON.stringify({ ...project(), look: { ...look, direction: 'nope' } }))).toThrow());
  it('opens what it saves', () => expect(parse(JSON.stringify(project())).scenes.length).toBe(project().scenes.length));
  it('repairs scenes whose photo was removed', () => { const p = repair(project({ photos: [ph('0', 'hero')] })); for (const s of p.scenes) expect(s.photoIds.filter((i) => i !== '@logo').every((i) => i === '0')).toBe(true); });
});
