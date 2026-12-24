import { REFS } from '../refs';
import { mix } from '../color';
import type { RefId } from '../types';
import type { Stage } from './stage';
/** Reference objects are plain drawings, so nobody mistakes them for something in the box. cx = centre, base = floor line. */
export function drawRef(s: Stage, id: RefId, cx: number, base: number, pxPerMm: number, line: string, fill: string, alpha = 1) {
  const r = REFS[id], w = r.w * pxPerMm, h = r.h * pxPerMm, x = s.ctx, L = cx - w / 2, T = base - h, lw = Math.max(3, Math.min(5, w * 0.02));
  x.save(); x.globalAlpha *= alpha; x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = lw; x.lineJoin = 'round'; const rr = (a: number, b: number, c: number, d: number, q: number) => { x.beginPath(); x.roundRect(a, b, c, d, q); };
  if (id === 'card') { rr(L, T, w, h, 3.2 * pxPerMm); x.fill(); x.stroke(); rr(L + w * 0.1, T + h * 0.34, w * 0.15, h * 0.22, 6); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(L + w * (0.1 + i * 0.2), T + h * 0.76); x.lineTo(L + w * (0.24 + i * 0.2), T + h * 0.76); x.stroke(); } }
  else if (id === 'a4') { rr(L, T, w, h, 2); x.fill(); x.stroke(); for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(L + w * 0.12, T + h * (0.12 + i * 0.075)); x.lineTo(L + w * (i % 4 === 3 ? 0.55 : 0.88), T + h * (0.12 + i * 0.075)); x.globalAlpha = alpha * 0.45; x.stroke(); x.globalAlpha = alpha; } }
  else if (id === 'can') { const c = w * 0.13; x.beginPath(); x.moveTo(L + c, T); x.lineTo(L + w - c, T); x.lineTo(L + w, T + h * 0.1); x.lineTo(L + w, T + h * 0.93); x.lineTo(L + w - c * 0.8, base); x.lineTo(L + c * 0.8, base); x.lineTo(L, T + h * 0.93); x.lineTo(L, T + h * 0.1); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(L, T + h * 0.1); x.lineTo(L + w, T + h * 0.1); x.moveTo(L, T + h * 0.93); x.lineTo(L + w, T + h * 0.93); x.stroke(); }
  else { x.beginPath(); x.arc(cx, base - h / 2, h / 2, 0, 7); x.fill(); x.stroke(); x.save(); x.clip(); x.beginPath(); x.arc(cx - w * 0.72, base - h / 2, w * 0.52, 0, 7); x.stroke(); x.beginPath(); x.arc(cx + w * 0.72, base - h / 2, w * 0.52, 0, 7); x.stroke(); x.restore(); }
  x.restore(); return { x: L, y: T, w, h };
}
export const stripe = (a: string, ground: string) => mix(a, ground, 0.62);
