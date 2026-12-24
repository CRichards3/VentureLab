/** A plain framed picture of a print in a room, drawn to scale. No photograph, no brand, nothing borrowed. */
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import type { Scene } from '../engine/scene';
import { toCanvas } from './raster';
export function roomPicture(scene: Scene, o: { width?: number; frame?: 'oak' | 'black' } = {}) {
  const W = o.width ?? 1400, H = Math.round(W * 0.8), px = W / 1320, c = createCanvas(W, H), g = c.getContext('2d') as SKRSContext2D, floor = H * 0.9; // 1.32 m of wall
  const wall = g.createLinearGradient(0, 0, W, H); wall.addColorStop(0, '#ece8e1'); wall.addColorStop(1, '#d9d3c9'); g.fillStyle = wall; g.fillRect(0, 0, W, H);
  // late light through a window, off to the left
  g.save(); (g as any).filter = `blur(${Math.round(26 * px)}px)`; g.fillStyle = 'rgba(255,250,238,.55)'; for (const i of [0, 1]) { const x = W * (0.02 + i * 0.2); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W * 0.16, 0); g.lineTo(x + W * 0.4, floor); g.lineTo(x + W * 0.24, floor); g.closePath(); g.fill(); } g.restore();
  const fw = scene.w * px, fh = scene.h * px, k = Math.min(1, (floor * 0.86) / fh), w = fw * k, h = fh * k, bar = 19 * px * k, x = (W - w) / 2, y = Math.max(H * 0.055, floor * 0.47 - h / 2);
  for (const [b, dy, a] of [[46, 30, 0.2], [14, 9, 0.24], [4, 3, 0.25]]) { g.save(); g.shadowColor = `rgba(52,44,34,${a})`; g.shadowBlur = b * px * 1.6; g.shadowOffsetX = dy * 0.6 * px; g.shadowOffsetY = dy * px; g.fillStyle = '#555'; g.fillRect(x - bar, y - bar, w + 2 * bar, h + 2 * bar); g.restore(); }
  const [hi, mid, lo] = o.frame === 'black' ? ['#3a3835', '#262523', '#161514'] : ['#d9b98c', '#c5a273', '#a98556']; const side = (pts: [number, number][], col: string) => { g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill(); }, X0 = x - bar, Y0 = y - bar, X1 = x + w + bar, Y1 = y + h + bar;
  side([[X0, Y0], [X1, Y0], [x + w, y], [x, y]], hi); side([[X0, Y0], [x, y], [x, y + h], [X0, Y1]], hi === '#3a3835' ? mid : '#cfae80'); side([[X1, Y0], [X1, Y1], [x + w, y + h], [x + w, y]], mid); side([[X0, Y1], [x, y + h], [x + w, y + h], [X1, Y1]], lo);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(toCanvas(scene, Math.round(Math.max(w, h) * 2)) as any, x, y, w, h);
  const sh = g.createLinearGradient(0, y, 0, y + 16 * px); sh.addColorStop(0, 'rgba(20,15,8,.28)'); sh.addColorStop(1, 'rgba(20,15,8,0)'); g.fillStyle = sh; g.fillRect(x, y, w, 16 * px); const sv = g.createLinearGradient(x, 0, x + 12 * px, 0); sv.addColorStop(0, 'rgba(20,15,8,.2)'); sv.addColorStop(1, 'rgba(20,15,8,0)'); g.fillStyle = sv; g.fillRect(x, y, 12 * px, h);
  // skirting board and floor
  g.fillStyle = '#e6e1d8'; g.fillRect(0, floor - 62 * px, W, 62 * px); g.fillStyle = 'rgba(60,50,38,.18)'; g.fillRect(0, floor - 63 * px, W, 1.6 * px); g.fillRect(0, floor - 2 * px, W, 3 * px); const fl = g.createLinearGradient(0, floor, 0, H); fl.addColorStop(0, '#a68a68'); fl.addColorStop(1, '#b99c78'); g.fillStyle = fl; g.fillRect(0, floor + px, W, H); g.fillStyle = 'rgba(70,48,28,.2)'; for (let i = 1; i < 4; i++) g.fillRect(0, floor + (H - floor) * (i * i) / 14, W, 1.2 * px); return c;
}
