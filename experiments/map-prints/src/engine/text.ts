import * as opentype from 'opentype.js';
import { Path, type PathNode } from './scene';

type Font = any;
const parseFont: (b: ArrayBuffer) => any = (opentype as any).parse ?? (opentype as any).default?.parse;
export type FontKey = 'league' | 'barlow' | 'barlowBold' | 'oldstandard' | 'oldstandardItalic' | 'oldstandardBold' | 'syne' | 'martian' | 'archivo' | 'familjen' | 'familjenBold' | 'slab'
  | 'jostLight' | 'jost' | 'jostBold' | 'cormorant' | 'cormorantItalic' | 'cormorantBold' | 'pinyon' | 'bodoni' | 'bodoniItalic' | 'fell' | 'fellItalic' | 'fellSC' | 'instrument' | 'instrumentItalic' | 'instrumentSans' | 'instrumentSansBold' | 'shoulders';
const store = new Map<FontKey, Font[]>();
export function registerFont(key: FontKey, files: ArrayBuffer[]) { store.set(key, files.map(b => parseFont(b))); }
export const fontReady = (k: FontKey) => store.has(k);

/** near-identical letterforms, for marks few typefaces carry: the Hawaiian ʻokina, Māori and Turkish variants, typographic hyphens */
const ALIKE: Record<string, string> = { 'ʻ': '‘', 'ʼ': '’', 'ʾ': '’', 'ʿ': '‘', '‐': '-', '‑': '-', '−': '–', '′': "'", '″': '"' };
const pick = (key: FontKey, ch: string): { f: Font; g: any } | null => find(key, ch) ?? (ALIKE[ch] ? find(key, ALIKE[ch]) : null);
const find = (key: FontKey, ch: string): { f: Font; g: any } | null => {
  for (const f of store.get(key) ?? []) { const i = f.charToGlyphIndex(ch); if (i > 0) return { f, g: f.glyphs.get(i) }; }
  return null;
};
/** characters this typeface cannot draw */
export function missingGlyphs(key: FontKey, s: string) { return [...new Set([...s].filter(c => c.trim() && !pick(key, c)))]; }

export interface TextOpts { font: FontKey; size: number; x: number; y: number; align?: 'left' | 'center' | 'right'; track?: number; rotate?: number; sx?: number }
export interface Outlined { path: Path; width: number; missing: string[] }

/** size = em in mm; track = extra spacing in em; (x,y) = baseline anchor. Everything becomes outlines. */
export function outline(s: string, o: TextOpts): Outlined {
  const fonts = store.get(o.font); if (!fonts?.length) throw new Error(`Typeface ${o.font} is not loaded`);
  const track = o.track ?? 0, sx = o.sx ?? 1, glyphs: { f: Font; g: any; x: number }[] = [], missing: string[] = [];
  let pen = 0, prev: { f: Font; g: any } | null = null, first = true;
  for (const ch of s.normalize('NFC')) {
    let r = pick(o.font, ch);
    if (!r) { if (ch.trim()) missing.push(ch); r = pick(o.font, ch.trim() ? '?' : ' '); if (!r) continue; }
    const em = r.f.unitsPerEm;
    if (!first) pen += track * o.size;
    if (prev && prev.f === r.f) pen += (r.f.getKerningValue(prev.g, r.g) / em) * o.size * sx;
    glyphs.push({ ...r, x: pen }); pen += ((r.g.advanceWidth ?? 0) / em) * o.size * sx; prev = r; first = false;
  }
  const off = o.align === 'center' ? -pen / 2 : o.align === 'right' ? -pen : 0;
  const c = Math.cos(((o.rotate ?? 0) * Math.PI) / 180), n = Math.sin(((o.rotate ?? 0) * Math.PI) / 180);
  const T = (x: number, y: number): [number, number] => [o.x + x * c - y * n, o.y + x * n + y * c];
  const path = new Path();
  for (const { f, g, x } of glyphs) {
    const k = o.size / f.unitsPerEm; let cx = 0, cy = 0; const P = (a: number, b: number) => T(off + x + a * k * sx, -b * k);
    for (const cmd of g.path.commands) {
      if (cmd.type === 'M') { path.moveTo(...P(cmd.x, cmd.y)); cx = cmd.x; cy = cmd.y; }
      else if (cmd.type === 'L') { path.lineTo(...P(cmd.x, cmd.y)); cx = cmd.x; cy = cmd.y; }
      else if (cmd.type === 'Q') {
        path.curveTo(...P(cx + (2 / 3) * (cmd.x1 - cx), cy + (2 / 3) * (cmd.y1 - cy)), ...P(cmd.x + (2 / 3) * (cmd.x1 - cmd.x), cmd.y + (2 / 3) * (cmd.y1 - cmd.y)), ...P(cmd.x, cmd.y)); cx = cmd.x; cy = cmd.y;
      } else if (cmd.type === 'C') { path.curveTo(...P(cmd.x1, cmd.y1), ...P(cmd.x2, cmd.y2), ...P(cmd.x, cmd.y)); cx = cmd.x; cy = cmd.y; }
      else if (cmd.type === 'Z') path.close();
    }
  }
  return { path, width: pen, missing };
}
export const measure = (s: string, font: FontKey, size = 1, track = 0) => outline(s, { font, size, x: 0, y: 0, track }).width;
const inkCache = new Map<string, { up: number; down: number; left: number; right: number }>();
/** How far the ink of a line really reaches from its baseline and its advance box, per em. Used to align by eye rather than by metrics. */
export function inkBox(s: string, font: FontKey, track = 0) {
  const k = `${font}|${track}|${s}`, hit = inkCache.get(k); if (hit) return hit; const o = outline(s, { font, size: 1, x: 0, y: 0, track }), b = o.path.empty ? { x0: 0, y0: 0, x1: 0, y1: 0 } : o.path.bounds(), r = { up: -b.y0, down: b.y1, left: b.x0, right: o.width - b.x1 };
  if (inkCache.size > 4000) inkCache.clear(); inkCache.set(k, r); return r;
}
export function capRatio(key: FontKey) { const f = store.get(key)![0]; return (f.tables.os2?.sCapHeight || f.unitsPerEm * 0.7) / f.unitsPerEm; }
/** largest em size (≤ max) at which s fits width */
export const fitSize = (s: string, font: FontKey, width: number, max: number, track = 0) => Math.min(max, width / Math.max(1e-6, measure(s || ' ', font, 1, track)));

export function textNode(s: string, color: string, o: TextOpts, role: PathNode['role'] = 'text'): PathNode {
  const r = outline(s, o); return { k: 'path', path: r.path, fill: color, text: s, sizeMm: o.size, capMm: o.size * capRatio(o.font), role };
}
/** greedy wrap by measured width */
export function wrap(s: string, font: FontKey, size: number, width: number, track = 0) {
  const lines: string[] = []; let cur = '';
  for (const w of s.split(/\s+/).filter(Boolean)) { const t = cur ? `${cur} ${w}` : w; if (cur && measure(t, font, size, track) > width) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
