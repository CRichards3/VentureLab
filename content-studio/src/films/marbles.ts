import type { Film, Caption } from '../engine/film';
import { easeOut, prog, window01 } from '../engine/time';
import { setFont, wrap, MONO } from '../engine/type';
import { simulate, type Recording } from './drum-sim';
import { DRUM, N, SIM_SECONDS } from './drum-maze';

/* Style: lab instrument. Dark field, bone-white apparatus, no camera moves. The ending is whatever the simulation produced. */
const W = 1080, H = 1920, T0 = 2.4, D = T0 + SIM_SECONDS + 4, BG = '#1c1a22', BONE = '#efeade', COLS = ['#f7b32b', '#f2583e', '#efeade', '#36a99c', '#8c9bf0'];
let rec: Recording, sprites: HTMLCanvasElement[];
const captions: Caption[] = [
  { t0: .1, t1: 2.3, text: 'Ten thousand marbles. One way out.' },
  { t0: 2.6, t1: 5.6, text: 'Four walls, one gap in each. The drum turns, gravity does the rest.' },
  { t0: 9, t1: 12, text: 'They can only leave when a gap swings underneath them.' },
];
const fmt = (n: number) => n.toLocaleString('en-US');
async function init() {
  rec = simulate(DRUM); const out = rec.escaped[rec.escaped.length - 1], first = rec.escaped.findIndex(e => e > 0) / DRUM.fps;
  captions.push({ t0: Math.max(12.5, T0 + first), t1: Math.max(12.5, T0 + first) + 2.2, text: 'First ones out.' });
  captions.push({ t0: T0 + SIM_SECONDS + .2, t1: D - .2, text: `${fmt(out)} got out. ${fmt(N - out)} didn’t.` });
  sprites = COLS.map(c => { const s = document.createElement('canvas'); s.width = s.height = 24; const x = s.getContext('2d')!; x.scale(4, 4); x.fillStyle = c; x.beginPath(); x.arc(3, 3, 2.3, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(3, 3, 2.3, .2, 2.4); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(2.2, 2.1, .6, 0, 7); x.fill(); return s; });
  (window as any).__result = { escaped: out, first };
}
function draw(ctx: CanvasRenderingContext2D, t: number) {
  const f = Math.min(rec.frames.length - 1, Math.max(0, Math.round((t - T0) * DRUM.fps))), p = rec.frames[f], phi = rec.angle[f], { cx, cy, rings, wall, floor } = DRUM;
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#26232e'; ctx.beginPath(); ctx.arc(cx, cy, rings[rings.length - 1].R, 0, 7); ctx.fill();
  ctx.fillStyle = BONE; ctx.fillRect(0, floor, W, 6);
  for (let i = 0; i < N; i++) ctx.drawImage(sprites[rec.group[i]], p[i * 2] / 32 - 3, p[i * 2 + 1] / 32 - 3, 6, 6);
  ctx.lineCap = 'round'; ctx.strokeStyle = BONE; ctx.lineWidth = wall;
  for (const q of rings) { const gs = [...q.gaps].map(([a, h]) => [a - (h) / q.R, a + (h) / q.R]).sort((a, b) => a[0] - b[0]); gs.forEach((g, i) => { const nx = gs[(i + 1) % gs.length]; ctx.beginPath(); ctx.arc(cx, cy, q.R, phi + g[1], phi + nx[0] + (i === gs.length - 1 ? Math.PI * 2 : 0)); ctx.stroke(); }); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = BONE;
  const a1 = window01(t, -1, 2.4, .1, .3); if (a1) { ctx.globalAlpha = a1; setFont(ctx, 98, 850, 'semi-condensed'); ctx.fillText('Can 10,000 marbles', 66, 214); ctx.fillText('escape this?', 66, 324); ctx.globalAlpha = 1; }
  const a2 = prog(t, 2.5, 2.9); if (a2) { ctx.globalAlpha = a2; const e = rec.escaped[f]; ctx.font = `600 26px ${MONO}`; ctx.fillText('ESCAPED', 70, 178); ctx.fillText('STILL INSIDE', 580, 178); setFont(ctx, 140, 850, 'semi-condensed'); ctx.fillText(fmt(e), 64, 308); ctx.fillText(fmt(N - e), 574, 308); ctx.globalAlpha = 1; }
  const c = captions.find(c => t >= c.t0 && t < c.t1); if (c) { ctx.globalAlpha = easeOut(prog(t, c.t0, c.t0 + .2)); setFont(ctx, 56, 750, 'semi-condensed'); wrap(ctx, c.text, 880).forEach((l, i) => ctx.fillText(l, 70, 1622 + i * 68)); ctx.globalAlpha = 1; }
  ctx.globalAlpha = .75; ctx.font = `400 20px ${MONO}`; ctx.fillText(`Position-based simulation, shown at ${DRUM.speed}× speed. Seed ${DRUM.seed}.`, 70, 1786); ctx.globalAlpha = 1;
}
export const film: Film = { id: 'marbles', title: 'Can 10,000 marbles escape this?', duration: D, fps: 30, W, H, captions, sources: ['Own simulation: src/films/drum-sim.ts'], init, draw };
