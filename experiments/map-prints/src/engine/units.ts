export const MM_PER_IN = 25.4;
export const PT_PER_MM = 72 / MM_PER_IN;

export type Shape = 'portrait' | 'landscape' | 'square';
export interface PrintSize { id: string; label: string; w: number; h: number; unit: 'mm' | 'in'; native: [number, number]; note: string }
const inch = (a: number, b: number, note: string): PrintSize => ({ id: `${a}x${b}`, label: `${a} × ${b} in`, w: a * MM_PER_IN, h: b * MM_PER_IN, unit: 'in', native: [a, b], note });
const mm = (id: string, label: string, w: number, h: number, note: string): PrintSize => ({ id, label, w, h, unit: 'mm', native: [w, h], note });
/** Short side first. Landscape turns the same sheet; square papers are sizes of their own. */
export const SIZES: PrintSize[] = [
  inch(5, 7, 'a desk frame'), inch(8, 10, 'fits a standard US frame'), mm('A4', 'A4', 210, 297, 'prints at home'), inch(11, 14, 'a common US frame'), inch(12, 16, 'a common wall size'),
  mm('A3', 'A3', 297, 420, 'copy-shop large'), inch(16, 20, 'over a desk'), mm('A2', 'A2', 420, 594, 'poster'), inch(18, 24, 'poster'), mm('50x70', '50 × 70 cm', 500, 700, 'the common European frame'), inch(24, 36, 'over a sofa'),
  inch(8, 8, 'small square'), inch(12, 12, 'record-sleeve square'), mm('30x30', '30 × 30 cm', 300, 300, 'European square'), inch(16, 16, 'medium square'), inch(20, 20, 'large square'), mm('50x50', '50 × 50 cm', 500, 500, 'large European square'),
];
const SHORT: Record<string, string> = { '10x8': '8x10', '7x5': '5x7', '14x11': '11x14', '16x12': '12x16', '20x16': '16x20', '24x18': '18x24', '36x24': '24x36', '70x50': '50x70', '50x70cm': '50x70', '30x30cm': '30x30', '50x50cm': '50x50' };
export const isSquare = (s: PrintSize) => s.w === s.h;
export const sizeById = (id: string) => SIZES.find(s => s.id === id) ?? SIZES[4];
/** Reads the way people write sizes: "18x24", "24 × 18 in", "a3", "50x70 cm". Null when it is not one we print. */
export function parseSize(text: string): { size: string; shape: Shape } | null {
  const t = text.trim().toLowerCase().replace(/[×*]/g, 'x').replace(/["”″]|\b(in|inch|inches)\b/g, '').replace(/\s+/g, ''); const turned = SHORT[t], s = SIZES.find(z => z.id.toLowerCase() === t) ?? SIZES.find(z => z.id === turned); if (!s) return null;
  return { size: s.id, shape: isSquare(s) ? 'square' : turned && !/cm$/.test(t) ? 'landscape' : 'portrait' };
}
/** The trimmed sheet in mm for a size and a way round. */
export function sheet(size: string, shape: Shape = 'portrait') { const s = sizeById(size); return shape === 'landscape' ? { w: Math.max(s.w, s.h), h: Math.min(s.w, s.h) } : { w: s.w, h: s.h }; }

export const mmToPx = (mm: number, dpi: number) => Math.round((mm / MM_PER_IN) * dpi);

export interface PageBoxes {
  /** whole sheet including marks */ media: { w: number; h: number };
  /** where the trim's top-left sits inside the sheet */ offset: number;
  bleed: number; marks: boolean;
}
/** Bleed 0 → sheet = trim. Crop marks need room outside the bleed: 5 mm marks with a 2 mm gap. */
export function pageBoxes(w: number, h: number, bleed: number, marks: boolean): PageBoxes {
  if (!(bleed >= 0) || bleed > 6) throw new RangeError('Bleed must be between 0 and 6 mm');
  const offset = bleed + (marks ? 8 : 0);
  return { media: { w: w + offset * 2, h: h + offset * 2 }, offset, bleed, marks };
}

export interface PngPlan { width: number; height: number; megapixels: number; stripRows: number; strips: number; peakMB: number; ok: boolean; reason?: string }
/** PNGs are rendered in strips so a 24×36 in, 300-dpi file (78 MP) never needs one giant canvas. */
export function planPng(wMm: number, hMm: number, dpi: number, maxStripMB = 32): PngPlan {
  const width = mmToPx(wMm, dpi), height = mmToPx(hMm, dpi);
  const rowBytes = width * 4;
  const stripRows = Math.max(16, Math.min(height, Math.floor((maxStripMB * 1048576) / rowBytes)));
  const strips = Math.ceil(height / stripRows);
  const megapixels = (width * height) / 1e6;
  const peakMB = (stripRows * rowBytes * 2) / 1048576;
  if (width > 16384) return { width, height, megapixels, stripRows, strips, peakMB, ok: false, reason: 'Wider than a browser canvas can draw. Use the PDF.' };
  if (megapixels > 180) return { width, height, megapixels, stripRows, strips, peakMB, ok: false, reason: 'Too many pixels for a browser. Use the PDF, which has no pixel limit.' };
  return { width, height, megapixels, stripRows, strips, peakMB, ok: true };
}
