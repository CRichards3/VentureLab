import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb, type RGB } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { Condition } from '../core/types';

export const INK = rgb(0.055, 0.106, 0.18), YELLOW = rgb(1, 0.78, 0), GREY = rgb(0.29, 0.34, 0.41), LINE = rgb(0.76, 0.79, 0.83), WASH = rgb(0.945, 0.953, 0.965), WHITE = rgb(1, 1, 1);
export type Face = 'regular' | 'bold' | 'mono';
export interface FontBytes { regular: Uint8Array[]; bold: Uint8Array[]; mono: Uint8Array[] }
export type Paper = 'letter' | 'a4';
const SIZES: Record<Paper, [number, number]> = { letter: [612, 792], a4: [595.28, 841.89] };
const M = 44, FOOT = 46;

interface FaceSet { fonts: PDFFont[]; sets: Set<number>[] }
export interface Style { size?: number; face?: Face; color?: RGB; lead?: number }

/** A small flowing-page writer: y runs downward from the top margin. */
export class Doc {
  page!: PDFPage; y = 0; readonly w: number; readonly h: number; readonly m = M;
  private faces!: Record<Face, FaceSet>;
  private rasters = new Map<string, Promise<PDFImage>>();
  private queue: Promise<void>[] = [];
  private constructor(readonly pdf: PDFDocument, paper: Paper) { [this.w, this.h] = SIZES[paper]; }

  static async create(fonts: FontBytes, paper: Paper) {
    const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit);
    const d = new Doc(pdf, paper), load = async (list: Uint8Array[]): Promise<FaceSet> => {
      const f = await Promise.all(list.map((b) => pdf.embedFont(b, { subset: true, features: { liga: false, clig: false, calt: false } })));
      return { fonts: f, sets: f.map((x) => new Set(x.getCharacterSet())) };
    };
    d.faces = { regular: await load(fonts.regular), bold: await load(fonts.bold), mono: await load(fonts.mono) };
    return d;
  }
  get cw() { return this.w - 2 * M; }
  get bottom() { return this.h - FOOT - 12; }
  newPage() { this.page = this.pdf.addPage([this.w, this.h]); this.y = M; return this.pdf.getPageCount(); }
  get pageNo() { return this.pdf.getPageCount(); }
  room(h: number) { return this.y + h <= this.bottom; }
  need(h: number) { if (!this.room(h)) { this.newPage(); return true; } return false; }

  // ---- text ----
  /** Splits text by the font that covers it. `null` marks characters no embedded font has. */
  private runs(t: string, f: FaceSet): { font: PDFFont | null; text: string }[] {
    const out: { font: PDFFont | null; text: string }[] = [], chars = [...t], pick = (c?: string) => (c === undefined ? undefined : f.fonts[f.sets.findIndex((s) => s.has(c.codePointAt(0)!))] ?? null);
    chars.forEach((ch, i) => {
      const last = out[out.length - 1];
      // a space or joiner between two uncovered characters stays with them, so words in other scripts are not broken up
      const font = last && last.font === null && /[\s\u200c\u200d\ufe0f]/.test(ch) && pick(chars[i + 1]) === null ? null : pick(ch)!;
      if (last && last.font === font) last.text += ch; else out.push({ font, text: ch });
    });
    return out;
  }
  private canvasFont(face: Face, size: number) { return `${face === 'bold' ? '700 ' : ''}${size}px system-ui, sans-serif`; }
  private runWidth(r: { font: PDFFont | null; text: string }, size: number, face: Face) {
    if (r.font) return r.font.widthOfTextAtSize(r.text, size);
    if (typeof document === 'undefined') return [...r.text].length * size;
    const g = document.createElement('canvas').getContext('2d')!; g.font = this.canvasFont(face, size); return g.measureText(r.text).width + 1;
  }
  private widths = new Map<string, number>();
  width(t: string, size = 9.5, face: Face = 'regular'): number {
    const key = `${face}|${size}|${t}`, hit = this.widths.get(key); if (hit !== undefined) return hit;
    const w = this.measure(t, size, face); this.widths.set(key, w); return w;
  }
  private measure(t: string, size: number, face: Face): number { return this.runs(t, this.faces[face]).reduce((n, r) => n + this.runWidth(r, size, face), 0); }
  wrap(t: string, width: number, size = 9.5, face: Face = 'regular'): string[] {
    const lines: string[] = [];
    for (const para of t.replace(/\r/g, '').replace(/\t/g, ' ').split('\n')) {
      // Words are measured once and added up, so a very long note stays quick to lay out.
      const space = this.width(' ', size, face); let line = '', lw = 0;
      for (let word of para.split(/ +/)) {
        if (this.width(word, size, face) > width) {
          if (line) { lines.push(line); line = ''; lw = 0; }
          let part = '', pw = 0;
          for (const ch of word) { const c = this.width(ch, size, face); if (part && pw + c > width) { lines.push(part); part = ''; pw = 0; } part += ch; pw += c; }
          word = part;
        }
        const ww = this.width(word, size, face);
        if (line && lw + space + ww > width) { lines.push(line); line = word; lw = ww; } else { lw += (line ? space : 0) + ww; line = line ? `${line} ${word}` : word; }
      }
      lines.push(line);
    }
    return lines;
  }
  /**
   * One line; `y` is the top of the line box. Characters the embedded fonts lack (other scripts, symbols)
   * are drawn by the browser and placed as a picture, so nothing a person wrote is dropped.
   */
  put(t: string, x: number, y: number, s: Style = {}, page = this.page) {
    const { size = 9.5, face = 'regular', color = INK } = s, base = this.h - y - size * 0.98;
    for (const r of this.runs(t, this.faces[face])) {
      const w = this.runWidth(r, size, face);
      if (r.font) page.drawText(r.text, { x, y: base, size, font: r.font, color });
      else if (typeof document !== 'undefined') {
        const px = x, hh = size * 1.5, key = `${face}|${size}|${color.red}|${r.text}`;
        if (!this.rasters.has(key)) {
          const c = document.createElement('canvas'), k = 5; c.width = Math.ceil((w + 2) * k); c.height = Math.ceil(hh * k);
          const g = c.getContext('2d')!; g.scale(k, k); g.font = this.canvasFont(face, size); g.fillStyle = `rgb(${[color.red, color.green, color.blue].map((v) => Math.round(v * 255)).join(',')})`; g.fillText(r.text, 0, size * 1.08);
          this.rasters.set(key, this.pdf.embedPng(c.toDataURL('image/png')));
        }
        this.queue.push(this.rasters.get(key)!.then((img) => page.drawImage(img, { x: px, y: base + size * 1.08 - hh, width: w + 2, height: hh })));
      }
      x += w;
    }
  }
  /** Wrapped paragraph at the cursor, flowing over pages. */
  text(t: string, s: Style & { x?: number; width?: number; gap?: number } = {}) {
    const { size = 9.5, face = 'regular', x = M, width = this.cw, gap = 0 } = s, lead = s.lead ?? size * 1.38;
    for (const l of this.wrap(t, width, size, face)) { this.need(lead); this.put(l, x, this.y, s); this.y += lead; }
    this.y += gap;
  }
  textHeight(t: string, width: number, size = 9.5, face: Face = 'regular', lead = size * 1.38) { return this.wrap(t, width, size, face).length * lead; }
  /** Wrapped text at a fixed place; returns its height. */
  block(t: string, x: number, y: number, width: number, s: Style = {}) {
    const { size = 9.5, face = 'regular' } = s, lead = s.lead ?? size * 1.38, ls = this.wrap(t, width, size, face);
    ls.forEach((l, i) => this.put(l, x, y + i * lead, s)); return ls.length * lead;
  }

  // ---- shapes ----
  rect(x: number, y: number, w: number, h: number, o: { fill?: RGB; stroke?: RGB; sw?: number; dash?: number[] } = {}) {
    this.page.drawRectangle({ x, y: this.h - y - h, width: w, height: h, color: o.fill, borderColor: o.stroke, borderWidth: o.stroke ? o.sw ?? 0.75 : 0, borderDashArray: o.dash });
  }
  line(x1: number, y1: number, x2: number, y2: number, color = LINE, t = 0.75) { this.page.drawLine({ start: { x: x1, y: this.h - y1 }, end: { x: x2, y: this.h - y2 }, thickness: t, color }); }
  /** Same five marks as the app: shape carries the meaning, never colour alone. */
  mark(c: Condition, x: number, y: number, s = 9) {
    if (c === 'damaged') return this.rect(x, y, s, s, { fill: INK, stroke: INK, sw: 1.1 });
    if (c === 'not_checked') return this.rect(x, y, s, s, { stroke: GREY, sw: 0.9, dash: [1.6, 1.6] });
    if (c === 'marked') this.page.drawSvgPath(`M0 ${s} L${s} ${s} L${s} 0 Z`, { x, y: this.h - y, color: INK });
    this.rect(x, y, s, s, { stroke: INK, sw: 1.1 });
    if (c === 'missing') { this.line(x, y, x + s, y + s, INK, 1.1); this.line(x + s, y, x, y + s, INK, 1.1); }
  }
  /** Fits the picture inside the box without cropping it. */
  image(img: PDFImage, x: number, y: number, w: number, h: number) {
    const k = Math.min(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
    this.rect(x, y, w, h, { fill: WASH });
    this.page.drawImage(img, { x: x + (w - iw) / 2, y: this.h - y - h + (h - ih) / 2, width: iw, height: ih });
  }
  heading(t: string, keep = 60) {
    this.need(34 + keep); this.y += this.y > M ? 10 : 0;
    this.put(t, M, this.y, { size: 15, face: 'bold' }); this.y += 21; this.line(M, this.y, this.w - M, this.y, INK, 1.5); this.y += 9;
  }
  async finish(footer: (page: number, total: number) => [string, string], meta: { title: string }) {
    await Promise.all(this.queue);
    const pages = this.pdf.getPages();
    pages.forEach((p, i) => {
      const [l, r] = footer(i + 1, pages.length), y = this.h - FOOT; this.page = p;
      this.line(M, y, this.w - M, y); const rw = this.width(r, 8, 'bold');
      let left = l; while (this.width(left, 8) > this.cw - rw - 14 && left.length > 4) left = left.slice(0, -2).trimEnd() + '\u2026';
      this.put(left, M, y + 7, { size: 8, color: GREY }, p); this.put(r, this.w - M - rw, y + 7, { size: 8, face: 'bold' }, p);
    });
    await Promise.all(this.queue);
    this.pdf.setTitle(meta.title); this.pdf.setCreator('Asfound'); this.pdf.setProducer('Asfound (pdf-lib)'); this.pdf.setLanguage('en');
    return this.pdf.save();
  }
}
