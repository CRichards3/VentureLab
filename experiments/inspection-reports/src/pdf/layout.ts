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
  private runs(t: string, f: FaceSet): { font: PDFFont; text: string }[] | null {
    const out: { font: PDFFont; text: string }[] = [];
    for (const ch of t) {
      const cp = ch.codePointAt(0)!, i = f.sets.findIndex((s) => s.has(cp));
      if (i < 0) return null;
      const last = out[out.length - 1];
      if (last && last.font === f.fonts[i]) last.text += ch; else out.push({ font: f.fonts[i], text: ch });
    }
    return out;
  }
  /** Scripts the embedded fonts do not cover are drawn by the browser and placed as a picture, so no character is lost. */
  private canvasFont(face: Face, size: number) { return `${face === 'bold' ? '700 ' : ''}${size}px "Atkinson Hyperlegible Next", system-ui, sans-serif`; }
  width(t: string, size = 9.5, face: Face = 'regular'): number {
    const r = this.runs(t, this.faces[face]);
    if (r) return r.reduce((n, x) => n + x.font.widthOfTextAtSize(x.text, size), 0);
    if (typeof document === 'undefined') return t.length * size * 0.9;
    const g = document.createElement('canvas').getContext('2d')!; g.font = this.canvasFont(face, size); return g.measureText(t).width;
  }
  wrap(t: string, width: number, size = 9.5, face: Face = 'regular'): string[] {
    const lines: string[] = [];
    for (const para of t.replace(/\r/g, '').replace(/\t/g, ' ').split('\n')) {
      let line = '';
      for (let word of para.split(/ +/)) {
        while (this.width(word, size, face) > width) {
          if (line) { lines.push(line); line = ''; }
          const chars = [...word]; let n = chars.length - 1;
          while (n > 1 && this.width(chars.slice(0, n).join(''), size, face) > width) n--;
          lines.push(chars.slice(0, n).join('')); word = chars.slice(n).join('');
        }
        const next = line ? `${line} ${word}` : word;
        if (this.width(next, size, face) > width) { lines.push(line); line = word; } else line = next;
      }
      lines.push(line);
    }
    return lines;
  }
  /** One line; `y` is the top of the line box. */
  put(t: string, x: number, y: number, s: Style = {}, page = this.page) {
    const { size = 9.5, face = 'regular', color = INK } = s, r = this.runs(t, this.faces[face]), base = this.h - y - size * 0.98;
    if (r) { for (const k of r) { page.drawText(k.text, { x, y: base, size, font: k.font, color }); x += k.font.widthOfTextAtSize(k.text, size); } return; }
    if (typeof document === 'undefined') return;
    const w = Math.ceil(this.width(t, size, face)) + 2, key = `${face}|${size}|${color.red}|${t}`;
    if (!this.rasters.has(key)) {
      const c = document.createElement('canvas'), k = 4; c.width = w * k; c.height = Math.ceil(size * 1.5) * k;
      const g = c.getContext('2d')!; g.scale(k, k); g.font = this.canvasFont(face, size); g.fillStyle = `rgb(${[color.red, color.green, color.blue].map((v) => Math.round(v * 255)).join(',')})`; g.fillText(t, 0, size * 1.08);
      this.rasters.set(key, this.pdf.embedPng(c.toDataURL('image/png')));
    }
    const hh = Math.ceil(size * 1.5);
    this.queue.push(this.rasters.get(key)!.then((img) => page.drawImage(img, { x, y: base + size * 1.08 - hh, width: w, height: hh })));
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
