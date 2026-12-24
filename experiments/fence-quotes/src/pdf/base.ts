import { jsPDF } from 'jspdf';
import { body, bodyBold, headBold } from './fontdata';
export const INK: RGB = [18, 23, 25], STEEL: RGB = [92, 102, 106], RULE: RGB = [176, 184, 187], ZINC: RGB = [232, 236, 237], PINK: RGB = [255, 45, 133], WHITE: RGB = [255, 255, 255];
export type RGB = [number, number, number];
export const W = 612, H = 792, M = 42;
/** The embedded fonts cover Latin text. Strip accents they lack, and mark anything else with "?". */
export const safe = (s: string) => [...s].map(ch => /[\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/.test(ch) ? ch : ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?')).join('');
export class Sheet {
  doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
  y = M;
  constructor(public footer: string, public onPage: (s: Sheet) => void = () => {}) {
    for (const [f, d, st] of [['Head', headBold, 'normal'], ['Body', body, 'normal'], ['Body', bodyBold, 'bold']] as const) { const n = `${f}-${st}.ttf`; this.doc.addFileToVFS(n, d); this.doc.addFont(n, f, st); }
  }
  font(f: 'head' | 'body' | 'bold', size: number, c: RGB = INK) { this.doc.setFont(f === 'head' ? 'Head' : 'Body', f === 'bold' ? 'bold' : 'normal'); this.doc.setFontSize(size); this.doc.setTextColor(...c); return this; }
  text(s: string, x: number, y: number, o: { align?: 'left' | 'right' | 'center'; angle?: number } = {}) { this.doc.text(safe(s), x, y, o); return this; }
  wrap(s: string, w: number): string[] { return this.doc.splitTextToSize(safe(s), w) as string[]; }
  width(s: string) { return this.doc.getTextWidth(safe(s)); }
  /** Largest size up to `max` at which s fits on one line of width w. */
  fit(s: string, w: number, max: number, min = 9) { let z = max; this.doc.setFontSize(z); while (z > min && this.width(s) > w) this.doc.setFontSize((z -= 0.5)); return z; }
  line(x1: number, y1: number, x2: number, y2: number, w = 0.6, c: RGB = RULE) { this.doc.setLineWidth(w); this.doc.setDrawColor(...c); this.doc.line(x1, y1, x2, y2); }
  box(x: number, y: number, w: number, h: number, fill: RGB | null, stroke: RGB | null = null, lw = 0.8) { if (fill) this.doc.setFillColor(...fill); if (stroke) { this.doc.setDrawColor(...stroke); this.doc.setLineWidth(lw); } this.doc.rect(x, y, w, h, fill && stroke ? 'FD' : fill ? 'F' : 'S'); }
  page() { this.doc.addPage('letter'); this.y = M; this.onPage(this); }
  /** Start a new page when less than h points are left. */
  need(h: number) { if (this.y + h > H - 50) { this.page(); return true; } return false; }
  heading(s: string, gap = 15) { this.need(gap + 44); this.y += gap; this.font('head', 17).text(s, M, this.y); this.y += 6; this.line(M, this.y, W - M, this.y, 1.2, INK); this.y += 14; }
  bullets(items: string[], x: number, w: number, size = 10, lead = 13.2) {
    for (const it of items) { this.font('body', size); const ls = this.wrap(it, w - 12); if (this.y + ls.length * lead > H - 50) this.page(); this.font('body', size); this.box(x, this.y - 5.6, 4, 4, INK); ls.forEach(l => { this.text(l, x + 12, this.y); this.y += lead; }); this.y += 1.5; }
  }
  /** The house mark: a string line pulled between posts. */
  string(x1: number, x2: number, y: number, posts = 9) { this.line(x1, y, x2, y, 1.8, PINK); for (let i = 0; i < posts; i++) { const s = i === 0 || i === posts - 1 ? 7 : 4.5, x = x1 + ((x2 - x1) * i) / (posts - 1); this.box(x - s / 2, y - s / 2, s, s, INK); } }
  finish() { const n = this.doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { this.doc.setPage(i); this.line(M, H - 38, W - M, H - 38, 0.5); this.font('body', 8.5, STEEL).text(this.footer, M, H - 26).text(`Page ${i} of ${n}`, W - M, H - 26, { align: 'right' }); } return this.doc; }
}
