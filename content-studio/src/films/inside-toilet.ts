import '@fontsource/barlow-semi-condensed/600.css'; import '@fontsource/barlow-semi-condensed/700.css'; import '@fontsource/barlow-semi-condensed/800.css';
import type { Film, Caption } from '../engine/film';
import { clamp01, easeInOut, easeOut, hash, lerp, prog, window01 } from '../engine/time';
import { wrap } from '../engine/type';
import { psiAtFeet } from './isa';

/* Style: museum section model. Every surface that has been cut is solid vermilion; everything whole is pale. Air is drawn as moving ticks. */
const W = 1080, H = 1920, D = 20, BG = '#bfe0d4', LINE = '#123832', CUT = '#f0452e', SKIN = '#eef6f1', SHADE = '#a5cdbf', VOID = '#0f2f2a', F = '"Barlow Semi Condensed"';
const CABIN = psiAtFeet(8000), OUT = psiAtFeet(35000);
const captions: Caption[] = [
  { t0: .1, t1: 2.9, text: 'At cruising height, no pump does this.' },
  { t0: 3.2, t1: 6.6, text: 'Cabin air is about three times the pressure of the air outside.' },
  { t0: 7.0, t1: 9.2, text: 'Press flush, and a valve snaps open.' },
  { t0: 9.4, t1: 12.6, text: 'Cabin air rushes for the way out, and takes everything with it.' },
  { t0: 13.0, t1: 16.0, text: 'The tank keeps the waste. Only the air goes overboard.' },
  { t0: 16.3, t1: 19.4, text: 'Down low there’s no difference to use, so a blower makes one.' },
];
async function init() { await Promise.all(['600', '700', '800'].map(w => document.fonts.load(`${w} 40px ${F}`))); }

/* pipe centreline from bowl outlet to tank inlet */
const pipe = () => { const p = new Path2D(); p.moveTo(470, 905); p.lineTo(470, 1040); p.quadraticCurveTo(470, 1120, 550, 1120); p.lineTo(700, 1120); return p; };
function along(k: number): [number, number] { const segs = [[470, 905, 470, 1040], [470, 1040, 550, 1120], [550, 1120, 700, 1120]], L = [135, 125, 150], T = 410; let d = clamp01(k) * T; for (let i = 0; i < 3; i++) { if (d <= L[i] || i === 2) { const u = Math.min(1, d / L[i]); if (i === 1) { const a = 1 - u; return [a * a * 470 + 2 * a * u * 470 + u * u * 550, a * a * 1040 + 2 * a * u * 1120 + u * u * 1120]; } return [lerp(segs[i][0], segs[i][2], u), lerp(segs[i][1], segs[i][3], u)]; } d -= L[i]; } return [700, 1120]; }

function draw(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const z = 1 + .16 * easeInOut(prog(t, 6.6, 8)) - .16 * easeInOut(prog(t, 12.4, 13.6)), fx = 470, fy = 940; ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
  const S = (p: Path2D, fill: string | null, lw = 5, st: string = LINE) => { if (fill) { ctx.fillStyle = fill; ctx.fill(p); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = st; ctx.stroke(p); } };
  const R = (x: number, y: number, w: number, h: number, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const open = easeOut(prog(t, 7.6, 7.85)) * (1 - easeInOut(prog(t, 12.2, 12.6))), flow = window01(t, 7.7, 12.5, .3, .4), low = easeInOut(prog(t, 16.0, 16.8));

  // outside air
  const sky = R(860, 380, 330, 900); S(sky, low ? mix('#7fb9d8', '#cfe3d2', low) : '#7fb9d8', 0);
  // cabin volume and wall
  S(R(-60, 380, 860, 560), SKIN, 0); S(R(-60, 960, 860, 320), '#d9ebe3', 0);
  // floor (cut)
  S(R(-60, 936, 470, 34), CUT); S(R(530, 936, 280, 34), CUT);
  // fuselage skin (cut), gently curved, with frame
  const sk = new Path2D(); sk.moveTo(800, 380); sk.quadraticCurveTo(842, 830, 800, 1280); sk.lineTo(842, 1280); sk.quadraticCurveTo(886, 830, 842, 380); sk.closePath(); S(sk, CUT);
  for (let y = 420; y < 1270; y += 96) S(R(772, y, 40, 14, 3), CUT, 4);

  // seat pan / shroud
  const shroud = new Path2D(); shroud.moveTo(236, 936); shroud.lineTo(236, 700); shroud.quadraticCurveTo(236, 640, 300, 640); shroud.lineTo(640, 640); shroud.quadraticCurveTo(704, 640, 704, 700); shroud.lineTo(704, 936); shroud.closePath(); S(shroud, '#d3e8df');
  // bowl: outer cut wall then cavity
  const wall = new Path2D(); wall.moveTo(250, 640); wall.lineTo(690, 640); wall.lineTo(690, 672); wall.lineTo(650, 672); wall.bezierCurveTo(640, 800, 560, 838, 520, 868); wall.lineTo(520, 905); wall.lineTo(420, 905); wall.lineTo(420, 868); wall.bezierCurveTo(380, 838, 300, 800, 290, 672); wall.lineTo(250, 672); wall.closePath(); S(wall, CUT);
  const cav = new Path2D(); cav.moveTo(322, 640); cav.bezierCurveTo(330, 772, 408, 812, 444, 850); cav.lineTo(444, 905); cav.lineTo(496, 905); cav.lineTo(496, 850); cav.bezierCurveTo(532, 812, 610, 772, 618, 640); cav.closePath(); S(cav, '#f8fcfa');
  // seat + lid
  S(R(232, 610, 128, 32, 14), SKIN); S(R(580, 610, 128, 32, 14), SKIN);
  const lid = new Path2D(); lid.moveTo(690, 610); lid.lineTo(742, 330); lid.quadraticCurveTo(748, 300, 720, 298); lid.lineTo(706, 298); lid.lineTo(664, 610); lid.closePath(); S(lid, SKIN);

  // pipe: cut wall, then bore
  ctx.save(); ctx.lineCap = 'butt'; const p = pipe(); ctx.strokeStyle = LINE; ctx.lineWidth = 88; ctx.stroke(p); ctx.strokeStyle = CUT; ctx.lineWidth = 78; ctx.stroke(p); ctx.strokeStyle = LINE; ctx.lineWidth = 58; ctx.stroke(p); ctx.strokeStyle = VOID; ctx.lineWidth = 50; ctx.stroke(p); ctx.restore();
  // tank below the floor, right
  S(R(640, 1008, 150, 250, 34), CUT); S(R(658, 1026, 114, 214, 22), VOID);
  ctx.save(); ctx.lineCap = 'butt'; ctx.strokeStyle = VOID; ctx.lineWidth = 50; ctx.beginPath(); ctx.moveTo(620, 1120); ctx.lineTo(676, 1120); ctx.stroke(); ctx.restore();
  // tank contents
  const fill = 34 + 26 * easeInOut(prog(t, 9.6, 12.4)); ctx.save(); ctx.clip(R(660, 1028, 110, 210, 20)); ctx.fillStyle = '#3e7fa6'; const wv = Math.sin(t * 7) * 5 * flow; ctx.beginPath(); ctx.moveTo(650, 1240 - fill + wv); ctx.quadraticCurveTo(715, 1240 - fill - wv * 2, 780, 1240 - fill + wv); ctx.lineTo(780, 1250); ctx.lineTo(650, 1250); ctx.fill(); ctx.restore();
  // separator plate + air line overboard
  S(R(672, 1066, 86, 12, 4), SKIN, 3);
  ctx.save(); ctx.lineCap = 'butt'; for (const [lw, c] of [[52, LINE], [44, CUT], [30, LINE], [24, VOID]] as const) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(716, 1032); ctx.lineTo(716, 1000); ctx.quadraticCurveTo(716, 986, 736, 986); ctx.lineTo(884, 986); ctx.stroke(); } ctx.restore();
  // blower, shown working only down low
  if (low > 0) { ctx.save(); ctx.globalAlpha = low; ctx.translate(776, 986); S(R(-44, -44, 88, 88, 44), SKIN); ctx.rotate(t * 16); for (let i = 0; i < 5; i++) { ctx.rotate(6.283 / 5); const b = new Path2D(); b.moveTo(0, 0); b.quadraticCurveTo(22, -18, 4, -36); b.quadraticCurveTo(-8, -20, 0, 0); S(b, CUT, 3); } ctx.restore(); }

  // flush valve: a gate that slides out of the bore
  S(R(520, 884, 76, 46, 6), SKIN); const gx = lerp(440, 502, open); S(R(gx, 896, 62, 20, 4), open > .5 ? '#ffd9d2' : CUT, 4);

  // water rinse + waste slug
  if (flow > 0) { ctx.strokeStyle = '#3e9ccc'; ctx.lineWidth = 7; for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, k = (t * 1.7 + hash(i)) % 1, w = lerp(138, 22, Math.pow(k, .8)), y = lerp(662, 858, k); ctx.globalAlpha = flow * Math.sin(k * 3.14); ctx.beginPath(); ctx.moveTo(470 + s * w, y); ctx.lineTo(470 + s * (w - 9), y + 24); ctx.stroke(); } ctx.globalAlpha = 1; }
  for (let i = 0; i < 9; i++) { const st = 8.0 + i * .42, k = prog(t, st, st + .75); if (k <= 0 || k >= 1) continue; const [x, y] = k < .25 ? [470 + (hash(i) - .5) * 40 * (1 - k * 4), lerp(800, 905, k * 4)] : along((k - .25) / .75); ctx.fillStyle = i % 3 ? '#7fd0f2' : '#c99a5b'; ctx.beginPath(); ctx.ellipse(x, y, 13 + 5 * hash(i + 3), 11, k * 5, 0, 7); ctx.fill(); }

  // air ticks: cabin → bowl → pipe → overboard. Speed and density are illustrative.
  ctx.strokeStyle = LINE; ctx.lineWidth = 5; const n = 90;
  for (let i = 0; i < n; i++) {
    const r = hash(i), lane = hash(i + 200) - .5, drift = .035, sp = lerp(drift, 1.0, flow), base = r + (t < 7.7 ? t * drift : 7.7 * drift + (Math.min(t, 12.5) - 7.7) * 1.0 + Math.max(0, t - 12.5) * drift);
    const k = base % 1; let x: number, y: number, dx: number, dy: number;
    if (flow > .05) {
      if (k < .5) { const u = k / .5, wd = lerp(620, 34, Math.pow(u, .75)); x = 470 + lane * wd; y = lerp(430, 900, u); if (y < 640 && x > 640) x = 640 - hash(i) * 60; dx = -lane * 24; dy = 34; }
      else if (k < .86) { const u = (k - .5) / .36; [x, y] = along(u); const q = along(Math.min(1, u + .06)); dx = (q[0] - x) || 24; dy = q[1] - y; x += -lane * 26 * (Math.abs(dy) > 5 ? 1 : 0); y += lane * 26 * (Math.abs(dx) > 5 ? 1 : 0); }
      else { const u = (k - .86) / .14; x = lerp(730, 1000, u); y = 986 + lane * 14 + (x > 890 ? lane * 160 * (x - 890) / 110 : 0); dx = 34; dy = 0; }
      ctx.globalAlpha = .85 * flow; ctx.strokeStyle = k >= .5 ? '#d7f5ea' : LINE; if (k > .86 && x > 884) ctx.strokeStyle = LINE;
      const m = Math.hypot(dx, dy) || 1, l = 12 + 22 * sp; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx / m * l, y + dy / m * l); ctx.stroke();
    }
    // resting air: dense in the cabin, sparse outside
    if (flow < .95) { const inside = i < 68, X = inside ? 20 + hash(i * 3) * 740 : 896 + hash(i * 3) * 180, Y = 410 + hash(i * 5) * 200 + (inside ? 0 : hash(i * 7) * 620), a = t * .8 + i; ctx.globalAlpha = (1 - flow) * .8; ctx.strokeStyle = LINE; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(X + Math.cos(a) * 9, Y + Math.sin(a * 1.3) * 9); ctx.lineTo(X + Math.cos(a) * 9 + .1, Y + Math.sin(a * 1.3) * 9); ctx.stroke(); ctx.lineWidth = 5; }
  }
  if (low > 0) for (let i = 0; i < 46; i++) { const a = t * .8 + i * 2; ctx.globalAlpha = low * .8; ctx.strokeStyle = LINE; ctx.lineWidth = 8; const X = 896 + hash(i * 11) * 180 + Math.cos(a) * 8, Y = 400 + hash(i * 17) * 850 + Math.sin(a) * 8; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + .1, Y); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.restore();

  // frame: cover the bleed, then type
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, 380); ctx.fillRect(0, 1280, W, H - 1280); ctx.fillStyle = LINE; ctx.fillRect(0, 377, W, 6); ctx.fillRect(0, 1277, W, 6);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const T = (s: string, x: number, y: number, px: number, w = 800, a = 1, c = LINE, al: CanvasTextAlign = 'left') => { if (a <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.textAlign = al; ctx.font = `${w} ${px}px ${F}`; ctx.fillText(s, x, y); ctx.globalAlpha = 1; };
  T('An airplane toilet', 68, 258, 104); T('is a hole with a very good door', 70, 334, 54, 700);
  // pressure labels
  const a1 = window01(t, 3.2, 7.2, .3, .3); if (a1 > 0) { tag('Cabin', `${CABIN.toFixed(1)} psi`, 70, 480, a1); tag('Outside', `${OUT.toFixed(1)} psi`, 868, 700, a1); }
  const a2 = window01(t, 16.4, 21, .4, .3); if (a2 > 0) { tag('Below about 15,000 ft', 'blower on', 70, 480, a2); }
  const a3 = window01(t, 7.9, 9.5, .15, .3); if (a3 > 0) tag('Valve', 'open', 700, 860, a3);
  const a4 = window01(t, 13.0, 16.2, .3, .3); if (a4 > 0) { tag('Waste tank', 'emptied on the ground', 70, 1212, a4); }
  function tag(h: string, s: string, x: number, y: number, a: number) { ctx.globalAlpha = a; ctx.font = `800 50px ${F}`; const w1 = ctx.measureText(s).width; ctx.font = `700 32px ${F}`; const w2 = ctx.measureText(h).width; ctx.fillStyle = LINE; ctx.fillRect(x - 16, y - 40, Math.max(w1, w2) + 32, 108); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(h, x, y - 4); ctx.font = `800 50px ${F}`; ctx.fillText(s, x, y + 48); ctx.globalAlpha = 1; }
  const c = captions.find(c => t >= c.t0 && t < c.t1 + .1); if (c) { ctx.font = `800 64px ${F}`; ctx.textAlign = 'left'; ctx.fillStyle = LINE; wrap(ctx, c.text, 870).forEach((l, i) => ctx.fillText(l, 70, 1380 + i * 74)); }
  T('Simplified, not to scale. Pressures: standard atmosphere at 8,000 ft (cabin) and 35,000 ft.', 70, 1580, 25, 600, .9); T('Mechanism: US patents 4,275,470 and 4,357,719.', 70, 1614, 25, 600, .9);
}
function mix(a: string, b: string, k: number) { const p = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; }
export const film: Film = { id: 'inside-toilet', title: 'An airplane toilet is a hole with a very good door', duration: D, fps: 30, W, H, captions, sources: ['ISA model (computed)', 'https://patents.google.com/patent/US4275470', 'https://patents.google.com/patent/US4357719', 'https://science.howstuffworks.com/transport/flight/modern/question314.htm'], init, draw };
