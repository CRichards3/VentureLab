import { walk, type Scene } from './scene';
import { PT_PER_MM } from './units';
export interface CheckLine { id: string; label: string; value: string; ok: boolean; note: string }
export const MIN_STROKE_MM = 0.09, MIN_TEXT_PT = 5;
/** What the file will actually be on paper: thinnest line, smallest lettering, and how honest the source detail is at this scale. */
export function printChecks(scene: Scene): { lines: CheckLine[]; ok: boolean; minStroke: number; minTextPt: number } {
  let minStroke = Infinity, minText = Infinity, clipped = 0; const trim = 0.5;
  for (const n of walk(scene.nodes)) {
    if (n.stroke && !n.path.empty) minStroke = Math.min(minStroke, n.w ?? 0.2);
    if (n.text && n.sizeMm && n.path.ops.length > 3) { minText = Math.min(minText, n.sizeMm * PT_PER_MM); const b = n.path.bounds(); if (b.x0 < trim || b.y0 < trim || b.x1 > scene.w - trim || b.y1 > scene.h - trim) clipped++; }
  }
  const lines: CheckLine[] = [
    { id: 'stroke', label: 'Thinnest line', value: `${minStroke.toFixed(2)} mm (${(minStroke * PT_PER_MM).toFixed(2)} pt)`, ok: minStroke >= MIN_STROKE_MM - 1e-9, note: 'Most printers hold 0.09 mm (0.25 pt) in dark ink.' },
    { id: 'text', label: 'Smallest lettering', value: `${minText.toFixed(1)} pt`, ok: minText >= MIN_TEXT_PT, note: 'That is the map credit. It has to stay readable.' },
    { id: 'edge', label: 'Lettering inside the trim', value: clipped ? `${clipped} line${clipped > 1 ? 's' : ''} touch the edge` : 'all of it', ok: clipped === 0, note: 'Shorten the text if a line runs off.' },
  ];
  if (scene.metresPerMm) lines.push({ id: 'scale', label: 'Scale', value: `1 mm = ${scene.metresPerMm < 10 ? scene.metresPerMm.toFixed(1) : Math.round(scene.metresPerMm)} m`, ok: true, note: 'Measured on the paper, not the screen.' });
  if (scene.metresPerMm && scene.sourceToleranceM) { const e = scene.sourceToleranceM / scene.metresPerMm; lines.push({ id: 'detail', label: 'Source detail', value: `corners within ${e < 0.1 ? '0.1' : e.toFixed(1)} mm`, ok: e <= 1.2, note: 'Zoom out or go smaller if corners start to look cut.' }); }
  return { lines, ok: lines.every(l => l.ok), minStroke, minTextPt: minText };
}
