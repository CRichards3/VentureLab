export const MM_PER_IN = 25.4;
export const PT_PER_MM = 72 / MM_PER_IN;

export interface PrintSize { id: string; label: string; w: number; h: number; unit: 'mm' | 'in'; native: [number, number]; note: string }
const inch = (a: number, b: number, note: string): PrintSize => ({ id: `${a}x${b}`, label: `${a} × ${b} in`, w: a * MM_PER_IN, h: b * MM_PER_IN, unit: 'in', native: [a, b], note });
export const SIZES: PrintSize[] = [
  inch(8, 10, 'fits a standard US frame'),
  { id: 'A4', label: 'A4', w: 210, h: 297, unit: 'mm', native: [210, 297], note: 'prints at home' },
  inch(12, 16, 'most common Etsy wall size'),
  { id: 'A3', label: 'A3', w: 297, h: 420, unit: 'mm', native: [297, 420], note: 'copy-shop large' },
  inch(18, 24, 'poster'),
  inch(24, 36, 'large poster'),
];
export const sizeById = (id: string) => SIZES.find(s => s.id === id) ?? SIZES[2];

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
