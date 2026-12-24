import '@fontsource-variable/overpass/index.css';
import type { Film, Caption } from '../engine/film';
import { clamp01, easeInOut, easeOut, hash, lerp, prog, track, window01, settle } from '../engine/time';
import { wrap } from '../engine/type';
import geo from './canada.json';

/* Style: two-ink print. Blue ink = land. Red ink = people. Where they overlap, the inks multiply. */
const W = 1080, H = 1920, D = 18, BLUE = '#3456c9', RED = '#ff5340', PAPER = '#f2f4ee', INK = '#16204a', F = '"Overpass Variable"';
const captions: Caption[] = [
  { t0: .1, t1: 3.2, text: 'This is Canada. So why is everyone down here?' },
  { t0: 3.6, t1: 6.9, text: 'This strip is within 100 kilometres of the US border.' },
  { t0: 7.0, t1: 9.3, text: 'It’s about four percent of the land.' },
  { t0: 9.7, t1: 14.0, text: 'And it’s home to two out of every three Canadians.' },
  { t0: 14.4, t1: 17.6, text: 'So what is keeping people out of the rest?' },
];
type Ring = number[][]; type City = [string, number, number, number, boolean];
const g = geo as unknown as { canada: Ring[]; usa: Ring[]; lakes: Ring[]; provinces: Ring[]; band: Ring[]; border: Ring[]; cities: City[] };
const SQ = .66; // oblique squash, so columns can stand up
let red: HTMLCanvasElement, rx: CanvasRenderingContext2D;
let P: Record<string, Path2D>, dots: CanvasPattern, dotsFine: CanvasPattern, layer: HTMLCanvasElement, lx: CanvasRenderingContext2D, grain: HTMLCanvasElement;
const path = (rs: Ring[], close = true) => { const p = new Path2D(); for (const r of rs) { r.forEach(([x, y], i) => i ? p.lineTo(x, -y * SQ) : p.moveTo(x, -y * SQ)); if (close) p.closePath(); } return p; };
function halftone(ctx: CanvasRenderingContext2D, cell: number, r: number, c: string) { const k = document.createElement('canvas'); k.width = k.height = cell; const x = k.getContext('2d')!; x.fillStyle = c; for (const [a, b] of [[0, 0], [cell, 0], [0, cell], [cell, cell], [cell / 2, cell / 2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } return ctx.createPattern(k, 'repeat')!; }

async function init() {
  await Promise.all(['500', '700', '900'].map(w => document.fonts.load(`${w} 40px ${F}`)));
  P = { canada: path(g.canada), usa: path(g.usa), lakes: path(g.lakes), prov: path(g.provinces), band: path(g.band), border: path(g.border, false) };
  layer = document.createElement('canvas'); layer.width = W; layer.height = H; lx = layer.getContext('2d')!;
  red = document.createElement('canvas'); red.width = W; red.height = H; rx = red.getContext('2d')!;
  dots = halftone(lx, 11, 2.7, BLUE); dotsFine = halftone(lx, 9, 1.35, BLUE);
  grain = document.createElement('canvas'); grain.width = W; grain.height = H; const x = grain.getContext('2d')!, id = x.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const v = hash(i % 99991 + (i >> 9)); const a = v > .86 ? (v - .86) * 260 : 0; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = a; } x.putImageData(id, 0, 0);
}
interface View { x: number; y: number; s: number }
/** Camera: whole country → along the strip, west to east → whole country. */
function view(t: number): View {
  const full = { x: 262, y: -60, s: .184 };
  const zoom = easeInOut(prog(t, 3.0, 4.6)) * (1 - easeInOut(prog(t, 8.2, 9.8)));
  const px = track([{ t: 3.4, v: -1750 }, { t: 8.8, v: 1500, ease: x => x }], t), py = track([{ t: 3.4, v: -800 }, { t: 5.2, v: -1010 }, { t: 6.8, v: -1150 }, { t: 8.8, v: -1430 }], t, lerp);
  const breathe = 1 + .012 * Math.sin(t * .5);
  return { x: lerp(full.x, px, zoom), y: lerp(full.y, py, zoom), s: full.s * breathe * Math.pow(.62 / full.s, zoom) };
}
const CY = 900;
function draw(ctx: CanvasRenderingContext2D, t: number) {
  const v = view(t), sx = (x: number) => W / 2 + (x - v.x) * v.s, sy = (y: number) => CY - (y - v.y) * SQ * v.s;
  const world = (c: CanvasRenderingContext2D) => c.setTransform(v.s, 0, 0, v.s, W / 2 - v.x * v.s, CY + v.y * SQ * v.s);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);

  // --- red ink, drawn first so it can be knocked out of the blue plate
  rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, W, H);
  const b = prog(t, 3.5, 8.2); // strip fills as the camera passes
  if (b > 0) { rx.save(); world(rx); rx.beginPath(); rx.rect(-3200, -4000, lerp(0, 6600, b), 9000); rx.clip(); rx.fillStyle = RED; rx.fill(P.band); rx.globalCompositeOperation = 'destination-out'; rx.fill(P.lakes); rx.restore(); }
  world(rx); rx.strokeStyle = RED; rx.lineWidth = 6 / v.s; rx.setLineDash([22 / v.s, 12 / v.s]); rx.stroke(P.border); rx.setLineDash([]); rx.setTransform(1, 0, 0, 1, 0, 0);
  // columns: height is proportional to population; widths are equal so only height carries the number
  const cols = [...g.cities].sort((a, b) => b[2] - a[2]);
  const K = 74 / 1e6 * Math.pow(v.s / .184, .55), w = 9 * Math.pow(v.s / .184, .55);
  for (const c of cols) {
    const [, x, y, pop, inside] = c; const at = inside ? 9.6 + (x + 2000) / 4200 * 1.6 : 11.9 + hash(pop) * .6, k = settle(easeOut(prog(t, at, at + .8))); if (k <= 0) continue;
    const X = sx(x), Y = sy(y), h = Math.max(3, pop * K * k); rx.fillStyle = inside ? RED : BLUE; rx.globalAlpha = 1; rx.fillRect(X - w / 2, Y - h, w, h); rx.fillStyle = inside ? '#c92b1c' : '#22389a'; rx.fillRect(X + w / 2, Y - h - 3, w * .38, h + 3);
  }
  // --- blue ink
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, W, H);
  lx.save(); world(lx); lx.clip(P.usa); lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = dotsFine; lx.fillRect(0, 0, W, H); lx.restore();
  const wipe = easeOut(prog(t, -.6, 1.0));
  lx.save(); world(lx); lx.clip(P.canada); lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = BLUE; lx.globalAlpha = .30; lx.fillRect(0, 0, W * wipe, H); lx.globalAlpha = 1; lx.fillStyle = dots; lx.fillRect(0, 0, W * wipe, H); lx.restore();
  world(lx); lx.lineJoin = 'round'; lx.strokeStyle = BLUE; lx.lineWidth = 3.2 / v.s; lx.stroke(P.canada); lx.lineWidth = 1.4 / v.s; lx.stroke(P.prov);
  lx.globalCompositeOperation = 'destination-out'; lx.fill(P.lakes); lx.globalCompositeOperation = 'source-over'; lx.lineWidth = 2 / v.s; lx.stroke(P.lakes);
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'destination-out'; lx.drawImage(red, 0, 0); lx.globalCompositeOperation = 'source-over';
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layer, 0, 0);

  // a hair out of register
  const j = Math.floor(t * 8); ctx.drawImage(red, 3 + hash(j) * 1.6, -2 + hash(j + 50) * 1.6);
  ctx.globalCompositeOperation = 'source-over';
  // names, while travelling
  ctx.textBaseline = 'alphabetic';
  for (const n of ['Vancouver', 'Winnipeg', 'Thunder Bay', 'Toronto', 'Montréal', 'Regina', 'Sault Sainte Marie']) {
    const c = g.cities.find(c => c[0] === n); if (!c) continue; const X = sx(c[1]), Y = sy(c[2]), a = window01(X, 130, 960, 90, 90) * window01(t, 4.2, 8.7, .3, .4); if (a <= 0) continue;
    ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(X, Y, 9, 0, 7); ctx.fill(); ctx.font = `800 38px ${F}`; const tw = ctx.measureText(n).width; const lx0 = Math.min(X + 20, 1000 - tw), ly = Y - 18; ctx.lineWidth = 9; ctx.strokeStyle = PAPER; ctx.lineJoin = 'round'; ctx.strokeText(n, lx0, ly); ctx.fillText(n, lx0, ly); ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'screen'; ctx.drawImage(grain, 0, 0); ctx.globalCompositeOperation = 'source-over';

  // --- type
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  const big = (txt: string, y: number, px: number, a: number, c = INK) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.font = `900 ${px}px ${F}`; ctx.fillText(txt, 66, y); ctx.globalAlpha = 1; };
  const a1 = window01(t, -1, 3.3, .1, .3); big('Why is everyone', 312, 116, a1); big('down here?', 424, 116, a1, '#d8321f');
  const a2 = window01(t, 6.8, 9.3, .3, .25); if (a2 > 0) { ctx.globalAlpha = a2; ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, 500); ctx.fillStyle = INK; ctx.fillRect(0, 497, W, 6); ctx.globalAlpha = 1; } big('4%', 430, 250, a2, '#d8321f'); if (a2 > 0) { ctx.globalAlpha = a2; ctx.fillStyle = INK; ctx.font = `800 58px ${F}`; ctx.fillText('of the land', 452, 424); ctx.globalAlpha = 1; }
  const a3 = window01(t, 10.2, 30, .3, .3); if (a3 > 0) { const n = Math.round(66 * easeOut(prog(t, 10.2, 12.0))); big(`${n}%`, 430, 250, a3, '#d8321f'); ctx.globalAlpha = a3; ctx.fillStyle = INK; ctx.font = `800 58px ${F}`; ctx.fillText('of the people', 590, 424); ctx.globalAlpha = 1; }
  const a4 = window01(t, 12.4, 30, .4, .3); if (a4 > 0) { ctx.globalAlpha = a4; ctx.fillStyle = INK; ctx.font = `600 27px ${F}`; ctx.fillText('Column height = city population. Red: within 100 km of the US.', 70, 1300); ctx.fillText('Share: Statistics Canada, 2021 Census. Map: Natural Earth.', 70, 1338); ctx.globalAlpha = 1; }
  // captions: printed label, not a box
  const c = captions.find(c => t >= c.t0 && t < c.t1 + .1); if (c) { ctx.font = `800 58px ${F}`; const L = wrap(ctx, c.text, 860); L.forEach((l, i) => { const y = 1424 + i * 72; ctx.lineWidth = 14; ctx.strokeStyle = PAPER; ctx.lineJoin = 'round'; ctx.strokeText(l, 70, y); ctx.fillStyle = INK; ctx.fillText(l, 70, y); }); }
  void clamp01;
}
export const film: Film = { id: 'borderline', title: 'Why is everyone in Canada down here?', duration: D, fps: 30, W, H, captions, sources: ['Statistics Canada, 2021 Census: 66% within 100 km of the southern border', 'Statistics Canada, The Daily 2017-02-08: about 4% of territory', 'Natural Earth, public domain'], init, draw };
