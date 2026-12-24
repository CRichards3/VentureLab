/** Banded cash as plain paper: real sizes and the $100 strap colour, and deliberately no banknote artwork, portrait, seal or serial (US law restricts pictures of notes). */
import * as THREE from 'three';
import { canvasTexture, hash } from '../../src/studio/kit.ts';
type Face = 'front' | 'side' | 'top'; const cache = new Map<string, THREE.CanvasTexture>();
const PAPER = [188, 206, 170], BAND = '#f2ae14';
/** One $1M brick face: front shows note ends, side shows the outer notes, top shows note edges. detail 0 is a single bundle. */
export function moneyFace(f: Face, detail: 0 | 1 | 10): THREE.CanvasTexture {
  const key = f + (detail === 0 ? 0 : 1); if (cache.has(key)) return cache.get(key)!;
  const nx = detail === 0 ? 1 : f === 'side' ? 1 : 2, ny = detail === 0 ? 1 : f === 'top' ? 1 : 5, W = 1024, H = 1024;
  const t = canvasTexture(W, H, c => {
    c.fillStyle = `rgb(${PAPER.join()})`; c.fillRect(0, 0, W, H); const bw = W / nx, bh = H / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * bw, y = j * bh, s = i * 7 + j * 13 + f.length * 31;
      if (f === 'side') { c.fillStyle = `rgba(110,130,88,${.10 + .10 * hash(s)})`; c.fillRect(x, y, bw, bh); c.strokeStyle = 'rgba(90,112,70,.28)'; c.lineWidth = Math.max(3, bh * .02); c.strokeRect(x + bw * .035, y + bh * .09, bw * .93, bh * .82); for (let k = 0; k < 500; k++) { c.fillStyle = hash(k + s) > .5 ? 'rgba(255,255,240,.08)' : 'rgba(70,90,50,.08)'; c.fillRect(x + hash(k * 3 + s) * bw, y + hash(k * 5 + s) * bh, 14, 2); } }
      else { const L = Math.floor(bw / 3); for (let k = 0; k < L; k++) { const v = hash(k * 1.7 + s); c.fillStyle = v > .5 ? `rgba(255,255,236,${.35 * (v - .5)})` : `rgba(74,86,44,${.62 * (.5 - v)})`; c.fillRect(x + k * 3, y, 2, bh); } for (let k = 1; k < 10; k++) { c.fillStyle = 'rgba(64,72,36,.42)'; c.fillRect(x + bw * k / 10 - 1, y, Math.max(2, bw * .008), bh); } }
      c.fillStyle = BAND; if (f === 'side') c.fillRect(x + bw * .38, y, bw * .24, bh); else if (f === 'front') c.fillRect(x, y + bh * .34, bw, bh * .32); else c.fillRect(x, y + bh * .38, bw, bh * .24);
      if (f !== 'side') for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(120,70,0,${.10 + .14 * hash(k + s)})`; const xx = x + bw * k / 10; if (f === 'front') c.fillRect(xx, y + bh * .34, Math.max(2, bw * .012), bh * .32); else c.fillRect(xx, y + bh * .38, Math.max(2, bw * .012), bh * .24); }
      const e = Math.max(4, Math.min(bw, bh) * .035); c.fillStyle = 'rgba(38,40,18,.62)'; c.fillRect(x, y + bh - e, bw, e); c.fillRect(x + bw - e, y, e, bh); c.fillStyle = 'rgba(255,255,235,.30)'; c.fillRect(x, y, bw, e * .6); c.fillRect(x, y, e * .6, bh); }
  }); t.anisotropy = 8; cache.set(key, t); return t;
}
/** A billion-dollar block: ten bricks each way, held by one wide strap so the shape reads the same at every size. */
function blockFace(f: Face): THREE.CanvasTexture { const key = f + 'B'; if (cache.has(key)) return cache.get(key)!; const t = canvasTexture(1024, 1024, c => { const N = 10, u = 102.4, nx = f === 'side' ? 10 : 20, ny = f === 'top' ? 10 : 50; c.fillStyle = `rgb(${PAPER.join()})`; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = hash(i * 7 + j * 13 + f.length); c.fillStyle = v > .5 ? `rgba(255,255,235,${(v - .5) * .34})` : `rgba(60,90,50,${(.5 - v) * .42})`; c.fillRect(i * u, j * u, u, u); }
  c.fillStyle = 'rgba(60,78,40,.26)'; for (let j = 0; j <= ny; j++) c.fillRect(0, j * 1024 / ny - 1.5, 1024, 3); for (let i = 0; i <= nx; i++) c.fillRect(i * 1024 / nx - 1, 0, 2, 1024); c.fillStyle = 'rgba(40,52,24,.42)'; for (let i = 0; i <= N; i++) { c.fillRect(i * u - 2, 0, 4, 1024); c.fillRect(0, i * u - 2, 1024, 4); }
  const [a, b] = f === 'top' ? [.40, .60] : [.36, .64]; c.fillStyle = BAND; if (f === 'side') c.fillRect(0, a * 1024, 1024, (b - a) * 1024); else c.fillRect(0, a * 1024, 1024, (b - a) * 1024); c.fillStyle = 'rgba(110,60,0,.28)'; c.fillRect(0, a * 1024, 1024, 7); c.fillRect(0, b * 1024 - 7, 1024, 7); c.fillStyle = 'rgba(255,240,190,.22)'; c.fillRect(0, (a + .035) * 1024, 1024, 12);
  c.strokeStyle = 'rgba(30,40,16,.7)'; c.lineWidth = 16; c.strokeRect(0, 0, 1024, 1024); }); t.anisotropy = 8; cache.set(key, t); return t; }
/** Materials for a box: 0 is one bundle, 1 is a $1M brick, 10 is a $1B block of ten bricks each way. */
export function moneyMaterials(detail: 0 | 1 | 10): THREE.MeshStandardMaterial[] { const m = (f: Face) => new THREE.MeshStandardMaterial({ map: detail === 10 ? blockFace(f) : moneyFace(f, detail), roughness: .78 }), s = m('side'), t = m('top'), f = m('front'); return [s, s, t, t, f, f]; }
/** Loose notes lying flat, seen from the edge: about 14 of them make 1.6 mm. */
export const sheetEdge = () => canvasTexture(2048, 256, c => { c.fillStyle = '#dfe6cf'; c.fillRect(0, 0, 2048, 256); const n = 14; for (let j = 0; j < n; j++) { const y = j * 256 / n; for (let x = 0; x < 2048;) { const w = 300 + 900 * hash(j * 31 + x), v = 206 + 34 * hash(j * 7 + x * 3); c.fillStyle = `rgb(${v - 12},${v},${v - 30})`; c.fillRect(x, y, w, 256 / n); c.fillStyle = 'rgba(40,50,24,.5)'; c.fillRect(x + w - 2, y, 3, 256 / n); x += w; } c.fillStyle = 'rgba(46,58,28,.55)'; c.fillRect(0, y, 2048, 4); } });
