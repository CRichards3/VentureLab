import { describe, expect, it } from 'vitest';
import { renderFrame, STYLES } from '../src/engine/render';
import type { Assets, Ctx, Rec } from '../src/engine/render/stage';
import { buildStoryboard, makeScene, number } from '../src/engine/storyboard';
import { wording } from '../src/engine/claims';
import { caps } from '../src/engine/fonts';
import { inside, overlaps, SAFE } from '../src/engine/safe';
import { totalDuration } from '../src/engine/timeline';
import type { FontId, LayoutId, Project, SceneType, StyleId } from '../src/engine/types';
import { fx } from './fx';

/** Records nothing itself; the renderer's own `rec` list is what gets checked. Width model is a wide-ish sans so real fonts fit too. */
function fakeCtx(): Ctx { let font = ''; const grad = { addColorStop() {} }; const t: Record<string, unknown> = { measureText: (s: string) => { const size = +(/([\d.]+)px/.exec(font)?.[1] ?? 10); return { width: s.length * size * (/Extra Condensed/.test(font) ? 0.42 : 0.53) }; }, createLinearGradient: () => grad, createRadialGradient: () => grad, getTransform: () => ({ a: 1 }), globalAlpha: 1, letterSpacing: '0px' }; return new Proxy(t, { get: (o, k: string) => (k in o ? o[k] : k === 'font' ? font : () => {}), set: (o, k: string, v) => { if (k === 'font') font = v; else o[k] = v; return true; } }) as unknown as Ctx; }
const SIZE: Record<string, [number, number]> = { rust: [392, 1400], pine: [392, 1400], ochre: [900, 1390], moss: [900, 1390], ink: [900, 1390], chalk: [1100, 1130], on: [1100, 1130] };
function fakeAssets(p: Project): Assets { const cv = {} as CanvasImageSource; return Object.fromEntries(p.photos.map((x) => { const [w, h] = (p.id.startsWith('ostrel') && x.id === 'chalk' ? [392, 1400] : SIZE[x.id]) ?? [700, 900]; return [x.id, { id: x.id, img: cv, w, h, cutout: x.cutout, trim: { x: 4, y: 4, w: w - 8, h: h - 8 }, foot: { x0: w * 0.2, x1: w * 0.8 }, avg: '#885522', focal: x.focal, pins: x.pins ?? {}, tint: () => cv, reflection: () => cv }]; })); }
const at = (p: Project, t: number) => { const rec: Rec[] = []; renderFrame(fakeCtx(), p, fakeAssets(p), t, rec); return rec; };
const show = (r: Rec) => `${r.lineId}/${r.part} "${r.text}" @${Math.round(r.box.x)},${Math.round(r.box.y)} ${Math.round(r.box.w)}x${Math.round(r.box.h)} ${Math.round(r.size)}px`;

const TYPES: SceneType[] = ['reveal', 'number', 'callouts', 'scale', 'macro', 'variants', 'box', 'offer'];
const FX = ['ostrel-flask', 'pellam-lamp', 'karsk-pack'];
/** Each scene type as its own project, settled and mid-entrance. */
function each(n: string, style: StyleId, type: SceneType, layout: LayoutId, font: FontId) { const p = fx(n); const s = makeScene(type, p); if (!s) return null; p.style = style; p.brand = { ...p.brand, font }; p.scenes = number([{ ...s, layout, duration: 3.2 }]); return p; }

describe.each(FX)('%s', (n) => {
  for (const style of Object.keys(STYLES) as StyleId[]) for (const type of TYPES) it(`${style}/${type}: words stay in the safe area, fit, read clearly and never collide`, () => {
    for (const layout of ['a', 'b'] as const) for (const font of [STYLES[style].font, 'zilla'] as FontId[]) { const p = each(n, style, type, layout, font); if (!p) return; const allowed = p.scenes[0]!.lines.flatMap((l) => [l.text, l.sub ?? '', wording(l)]).flatMap((s) => [s, caps(s)]);
      for (let t = 0; t < 3.2; t += 0.2) { const rec = at(p, t); for (const r of rec) { expect(inside(r.box, SAFE), `${layout} ${t.toFixed(1)}s outside: ${show(r)}`).toBe(true); expect(r.fits, `${layout} overflow: ${show(r)}`).toBe(true); expect(r.size, show(r)).toBeGreaterThanOrEqual(38); expect(r.contrast, `${show(r)} ${r.color} on ${r.on}`).toBeGreaterThanOrEqual(r.size >= 60 ? 3 : 4.5); expect(allowed.some((a) => a.includes(r.text)), `not a line: ${show(r)}`).toBe(true); }
        const v = rec.filter((r) => r.shown > 0.5); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) expect(overlaps(v[i]!.box, v[j]!.box, 6), `${layout} ${t.toFixed(1)}s collide: ${show(v[i]!)} | ${show(v[j]!)}`).toBe(false); }
      const seen = new Set<string>(); for (let t = 0; t < 3.2; t += 0.1) for (const r of at(p, t)) if (r.shown > 0.9) seen.add(r.lineId); for (const l of p.scenes[0]!.lines) expect(seen.has(l.id), `${layout} line never shown: ${l.text}`).toBe(true); }
  });
  it('the shipped cut shows only its own lines, in the safe area', () => { const p = fx(n); const ok = p.scenes.flatMap((s) => s.lines.flatMap((l) => [l.text, l.sub ?? ''])).flatMap((s) => [s, caps(s)]); for (let t = 0; t < totalDuration(p.scenes); t += 0.15) for (const r of at(p, t)) { expect(inside(r.box)).toBe(true); expect(ok.some((a) => a.includes(r.text)), show(r)).toBe(true); } });
  it('drawing is a pure function of time', () => { const p = fx(n); const a = JSON.stringify(at(p, 6.3)); at(p, 1); at(p, 12); expect(JSON.stringify(at(p, 6.3))).toBe(a); });
});
it('awkward sellers: long names, long prices and one framed photo still fit', () => {
  for (const style of Object.keys(STYLES) as StyleId[]) { const p = fx('karsk-pack'); p.style = style; p.product = { brand: 'Northmoor Outfitting', name: 'Expedition Rucksack 65', description: '' }; p.facts = p.facts.map((f) => (f.id === 'price' ? { ...f, value: '$1,299.00' } : f.id === 'mass' ? { ...f, value: '1,845 g with lid' } : f)); p.photos = [{ ...p.photos[0]!, cutout: false }]; p.scenes = buildStoryboard(p, 15); for (let t = 0; t < totalDuration(p.scenes); t += 0.25) for (const r of at(p, t)) { expect(inside(r.box), `${style} ${t}: ${show(r)}`).toBe(true); expect(r.fits, `${style} ${t}: ${show(r)}`).toBe(true); } }
});
