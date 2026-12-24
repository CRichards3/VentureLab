import { clamp, ease, lerp, spring } from '../easing';
import { inkOn, lum, mix } from '../color';
import { REFS } from '../refs';
import { SAFE, SAFE_B, SAFE_R } from '../safe';
import { dimensions } from '../units';
import { H, W, type Line, type SceneType } from '../types';
import { drawRef } from './props';
import { splitFigure, type Stage } from './stage';

/** POSTER: flat colour blocks that shove, type cut to the full measure, hard shadows, springs. */

/** Slow diagonal bands so a flat field is never dead. */
function bands(s: Stage, bg: string, k = 0.05, speed = 70) {
  s.fillAll(bg); const c = mix(bg, lum(bg) > 0.4 ? '#000000' : '#ffffff', k * 0.7); const off = (s.t * speed) % 360;
  for (let i = -3; i < 9; i++) { const y = i * 360 + off; s.poly([[0, y], [W, y - 420], [W, y - 240], [0, y + 180]], c); }
}
/** Text on a solid block: how this style puts words anywhere near a picture. */
function slab(s: Stage, line: Line, part: 'text' | 'sub', o: { x: number; y: number; w: number; h: number; bg: string; at: number; from?: 'left' | 'right' | 'up'; max: number; face?: 'display' | 'body'; pad?: number; hug?: boolean; lines?: number; align?: 'left' | 'center' | 'right'; tilt?: number; min?: number }) {
  const str = part === 'sub' ? line.sub ?? '' : line.text; if (!str.trim()) return null; const pad = o.pad ?? 28; const q = spring(s.t - o.at, 2.2, 0.72); if (s.t < o.at) return null;
  const f = s.fit(str, o.face ?? 'display', o.w - pad * 2, o.h - pad * 0.9, o.max, o.min ?? 40, o.lines ?? 1); const w = o.hug === false ? o.w : f.width + pad * 2, h = o.hug === false ? o.h : f.height + pad * 0.9;
  const X = o.align === 'right' ? o.x + o.w - w : o.align === 'center' ? o.x + (o.w - w) / 2 : o.x; const dx = o.from === 'right' ? (1 - q) * 1100 : o.from === 'up' ? 0 : (1 - q) * -1100, dy = o.from === 'up' ? (1 - q) * 500 : 0;
  const x = s.ctx; x.save(); x.translate(dx, dy); if (o.tilt) { x.translate(X + w / 2, o.y + h / 2); x.rotate(o.tilt); x.translate(-X - w / 2, -o.y - h / 2); }
  s.rect(X, o.y, w, h, o.bg);
  s.text({ line, part, x: X + pad, y: o.y, maxW: w - pad * 2 + 1, maxH: h, max: f.size, min: Math.min(f.size, o.min ?? 40), lines: o.lines ?? 1, color: inkOn(o.bg, s.pal.ink), on: o.bg, face: o.face ?? 'display', valign: 'middle', how: 'none', align: o.align === 'center' ? 'center' : 'left' });
  x.restore(); return { x: X, y: o.y, w, h };
}
const narrow = (s: Stage) => s.aspect(s.hero()) < 0.5;

function reveal(s: Stage) {
  const { pal } = s, a = s.hero(), n = narrow(s), flip = s.scene.layout === 'b'; bands(s, pal.g);
  const top = n ? 640 : 760; const p = s.s(0, 0.55, ease.panel); s.poly([[0, H], [0, H - (H - top - 120) * p], [W, H - (H - top + 120) * p], [W, H]], pal.a);
  if (a?.cutout) { const x = s.ctx; x.save(); x.globalAlpha = 0.16 * s.s(0.1, 0.6); const h = 2300, k = h / a.trim.h; x.translate((flip ? 700 : 320) + s.t * 26, 1250 - s.t * 34); x.rotate((flip ? 1 : -1) * 0.35); x.drawImage(a.tint(pal.dark), -a.w * k / 2, -a.h * k / 2, a.w * k, a.h * k); x.restore(); }
  const name = s.line('title'), sub = s.line('sub');
  if (name) s.text({ line: name, x: SAFE.x, y: SAFE.y, maxW: SAFE.w, maxH: n ? 350 : 320, max: 520, min: 90, lines: 2, leading: 0.84, color: pal.ink, on: pal.g, how: 'chars', at: 0.12, stagger: 0.035, dur: 0.6 });
  const q = spring(s.t - 0.22, 1.7, 0.6), side = flip ? -1 : 1, drift = s.t * 0.018;
  if (n) {
    s.product(a, { cx: W / 2 + side * 215, base: 1890 + (1 - q) * 1500, h: 1290, rot: side * (0.22 * (1 - q) + 0.11 - drift), shadow: 'hard', hard: 30, shadowColor: mix(pal.a, '#000000', 0.42) });
    if (sub) { const bx = flip ? 520 : SAFE.x; s.text({ line: sub, x: bx, y: 800, maxW: 430, maxH: 440, max: 118, min: 46, lines: 4, color: pal.inkA, on: pal.a, how: 'slam', at: 0.72, stagger: 0.09 }); }
  } else {
    s.product(a, { cx: W / 2 + side * 20, base: 1800 + (1 - q) * 1500, h: 1080, maxW: 960, rot: side * (0.2 * (1 - q) + 0.05 - drift), shadow: 'hard', hard: 30, shadowColor: mix(pal.a, '#000000', 0.42) });
    if (sub) slab(s, sub, 'text', { x: SAFE.x, y: 620, w: SAFE.w, h: 170, bg: pal.light, at: 0.7, max: 90, lines: 2, from: flip ? 'right' : 'left', align: flip ? 'right' : 'left' });
  }
}

function figure(s: Stage) {
  const { pal } = s, a = s.hero(), n = narrow(s), l = s.line('figure'), c = s.line('note'), bg = pal.a, ink = pal.inkA; bands(s, bg, 0.07, 110);
  const q = spring(s.t - 0.15, 1.4, 0.75);
  if (n) s.product(a, { cx: lerp(-700, 470, q) + s.t * 46, base: 2230, h: 1330, rot: -1.25 + (1 - q) * -0.7 + s.t * 0.02, shadow: 'hard', hard: 28, shadowColor: mix(bg, '#000000', 0.4) });
  else s.product(a, { cx: lerp(1700, 560, q) - s.t * 20, base: 2010, h: 900, maxW: 900, rot: 0.04 - s.t * 0.015, shadow: 'hard', hard: 28, shadowColor: mix(bg, '#000000', 0.4) });
  if (!l) return; const [num, unit] = splitFigure(l.text); const x = s.ctx; const pulse = 1 + 0.035 * Math.max(0, Math.sin((s.t - 0.9) * Math.PI * 1.1)) * clamp(s.t - 0.9);
  x.save(); x.translate(SAFE.x, 560); x.scale(pulse, pulse); x.translate(-SAFE.x, -560);
  s.text({ line: l, str: num, x: SAFE.x, y: 270, maxW: 800, maxH: 500, max: 900, min: 120, lines: 1, leading: 0.76, color: ink, on: bg, how: 'chars', at: 0.05, stagger: 0.09, dur: 0.55, valign: 'middle' }); x.restore();
  if (unit) s.text({ line: l, str: unit, x: SAFE.x, y: 784, maxW: SAFE.w, maxH: 150, max: 230, leading: 0.8, min: 60, lines: 1, color: ink, on: bg, how: 'slam', at: 0.4 });
  if (l.sub) slab(s, l, 'sub', { x: SAFE.x, y: 956, w: SAFE.w, h: 128, bg: pal.dark, at: 0.65, max: 84, from: 'right', align: 'left' });
  if (c) slab(s, c, 'text', { x: SAFE.x, y: 1096, w: SAFE.w, h: 92, bg: pal.light, at: 0.95, max: 46, face: 'body', from: 'left', lines: 1, min: 38 });
}

function callouts(s: Stage) {
  const { pal } = s, a = s.hero(), n = narrow(s), ls = s.linesOf('c').slice(0, 4), flip = s.scene.layout === 'b'; const N = Math.max(1, ls.length), step = Math.max(0.5, (s.d - 1) / N), t0 = 0.3;
  const cols = [pal.g, pal.a, mix(pal.g, pal.dark, 0.55), pal.a]; bands(s, cols[0]!);
  ls.forEach((_, i) => { if (!i) return; const q = s.s(t0 + i * step - 0.12, 0.42, ease.panel); if (q <= 0) return; s.clipPoly([[0, H], [0, H - (H + 300) * q], [W, H + 300 - (H + 300) * q - 300 * (1 - q)], [W, H]], () => bands(s, cols[i]!)); });
  const cur = clamp(Math.floor((s.t - t0) / step), 0, N - 1); const kick = 1 + 0.03 * Math.exp(-5 * Math.max(0, s.t - t0 - cur * step)); const q = spring(s.t - 0.02, 1.6, 0.7);
  const cx = flip ? 250 : 830, P = n ? s.product(a, { cx: cx + (1 - q) * (flip ? -700 : 700), base: 1930 - s.t * 22, h: 1500 * kick, rot: (flip ? -1 : 1) * (0.05 - s.t * 0.012), shadow: 'hard', hard: 30, shadowColor: '#000000' })
    : s.product(a, { cx: W / 2 - s.t * 12, base: 1840 + (1 - q) * 900, h: 960 * kick, maxW: 940, rot: 0.03 - s.t * 0.012, shadow: 'hard', hard: 30, shadowColor: '#000000' });
  const HH = n ? 268 : 150, gap = n ? 34 : 14, y0 = n ? 300 : 270, w = n ? 430 : SAFE.w, X = n ? (flip ? SAFE_R - w : SAFE.x) : SAFE.x;
  ls.forEach((l, i) => {
    const at = t0 + i * step, y = y0 + i * (HH + gap); if (s.t < at) return; const e = spring(s.t - at, 2.2, 0.7); const bg = i % 2 ? pal.dark : pal.light, ink = inkOn(bg, pal.ink); const past = n ? 0 : s.s(at + step - 0.15, 0.25);
    const pin = a?.pins[l.factIds[0] ?? '']; if (pin) {
      const tgt = P.map(pin), from = n ? { x: flip ? X : X + w, y: y + HH / 2 } : { x: SAFE_R - 40, y: y + HH }; const k = s.s(at + 0.2, 0.3, ease.outCubic) * (1 - past); const col = inkOn(cols[Math.min(i, 3)]!, pal.light);
      s.stroke(n ? [from, { x: tgt.x, y: tgt.y }] : [from, { x: from.x, y: tgt.y }, tgt], col, 9, k); const pop = spring(s.t - at - 0.42, 3, 0.45) * (1 - past); s.dot(tgt, 24 * pop, col); s.dot(tgt, 13 * pop, pal.a === col ? pal.g : pal.a); s.ring(tgt, 24 + 60 * ((s.t * 0.9) % 1), col, 5, (1 - ((s.t * 0.9) % 1)) * pop);
    }
    const x = s.ctx; x.save(); x.translate((1 - e) * (flip && n ? 1200 : -1200), 0); s.rect(X, y, w, HH, bg);
    if (n) { if (l.sub) s.text({ line: l, part: 'sub', x: X + 28, y: y + 20, maxW: w - 56, maxH: 60, max: 46, min: 38, lines: 1, color: ink, on: bg, face: 'body', how: 'none' }); s.text({ line: l, x: X + 28, y: y + 78, maxW: w - 56, maxH: HH - 96, max: 150, min: 52, lines: 2, color: ink, on: bg, how: 'none', valign: 'middle' }); }
    else { const lw = l.sub ? 330 : 0; if (l.sub) s.text({ line: l, part: 'sub', x: X + 28, y, maxW: lw - 24, maxH: HH, max: 46, min: 38, lines: 2, color: ink, on: bg, face: 'body', how: 'none', valign: 'middle' }); s.text({ line: l, x: X + 28 + lw, y, maxW: w - 56 - lw, maxH: HH - 8, max: 124, min: 44, lines: 2, leading: 0.9, color: ink, on: bg, how: 'none', valign: 'middle' }); }
    x.restore();
  });
}

function scale(s: Stage) {
  const { pal } = s, a = s.hero(), ls = s.line('height'), wl = s.line('width'), rl = s.line('ref'), bg = pal.g; bands(s, bg); const floor = 1730; const fq = s.s(0, 0.5, ease.panel); s.rect(0, floor, W * fq, H - floor, pal.a);
  const mm = heightOf(s); const ref = REFS[s.scene.ref ?? 'card']; const tall = Math.max(mm, ref.h), px = 960 / tall; const h = mm * px, q = spring(s.t - 0.15, 1.8, 0.65); const flip = s.scene.layout === 'b';
  const pw = h * s.aspect(a); const cx = flip ? 700 : Math.max(330, 170 + pw / 2 + 60); const bx = flip ? cx + pw / 2 + 60 : cx - pw / 2 - 110;
  s.product(a, { cx, base: floor + 4 + (1 - q) * 1400, h: h * (1 + s.t * 0.004), shadow: 'hard', hard: 24, shadowColor: mix(bg, '#000000', 0.4), rot: (1 - q) * 0.2 });
  // tape measure: one tick per 10 mm, longer every 50
  const k = s.s(0.45, 0.8, ease.swift); s.rect(bx, floor - h * k, 62, h * k, pal.a); const step = mm > 700 ? 50 : 10; for (let v = step; v <= mm * k; v += step) s.rect(bx, floor - v * px, v % (step * 5) === 0 ? 46 : 24, 4, pal.inkA);
  const rq = spring(s.t - 0.75, 2, 0.5), rw = ref.w * px, rx = flip ? 160 + rw / 2 : Math.min(W - 70 - rw / 2, cx + pw / 2 + 110 + rw / 2); const bob = Math.sin(s.t * 3) * 0.012;
  if (s.t > 0.75) { const x = s.ctx; x.save(); x.translate(rx, floor); x.rotate((1 - rq) * -0.5 + bob); x.translate(-rx, -floor); drawRef(s, s.scene.ref ?? 'card', rx, floor + (1 - rq) * -900, px, pal.dark, pal.light); x.restore(); }
  if (ls) { const [num, unit] = splitFigure(ls.text); s.text({ line: ls, str: `${num} ${unit}`.trim(), x: SAFE.x, y: 270, maxW: SAFE.w, maxH: 230, max: 330, min: 80, lines: 1, color: pal.ink, on: bg, how: 'chars', at: 0.3, stagger: 0.035 }); if (ls.sub) slab(s, ls, 'sub', { x: SAFE.x, y: 508, w: SAFE.w, h: 104, bg: pal.a, at: 0.7, max: 66, from: 'right' }); }
  if (wl) { const b = slab(s, wl, 'sub', { x: SAFE.x, y: 624, w: 400, h: 96, bg: pal.dark, at: 0.9, max: 60, from: 'left' }); slab(s, wl, 'text', { x: b ? b.x + b.w : SAFE.x, y: 624, w: 440, h: b?.h ?? 96, bg: pal.light, at: 0.9, max: 60, from: 'left', hug: true }); }
  if (rl) { const lw = Math.min(400, 960 - Math.max(cx + pw / 2 + 40, 520)); const lx = flip ? SAFE.x : SAFE_R - Math.max(300, lw); const b = slab(s, rl, 'text', { x: lx, y: 1010, w: Math.max(300, lw), h: 190, bg: pal.light, at: 1.0, max: 72, lines: 2, from: flip ? 'left' : 'right', align: flip ? 'left' : 'right' }); if (b) s.stroke([{ x: rx, y: b.y + b.h }, { x: rx, y: floor - ref.h * px - 14 }], pal.ink, 7, s.s(1.25, 0.3)); }
}
export function heightOf(s: Stage) { const l = s.line('height'); const f = s.p.facts.find((x) => l?.factIds.includes(x.id)) ?? s.p.facts.find((x) => x.kind === 'dimension'); return dimensions(f?.value ?? '')[0] ?? 200; }

function macro(s: Stage) {
  const { pal } = s, a = s.asset(s.scene.photoIds[0]), l = s.line('head'), low = s.scene.layout === 'b'; const c = s.scene.crop, z = c.zoom * (1.22 - 0.05 * s.t); s.fill(a, { x: 0, y: 0, w: W, h: H }, z, { x: c.x, y: c.y }, { x: lerp(-0.05, 0.05, s.t / s.d), y: lerp(0.05, -0.04, s.t / s.d) });
  const q = s.s(0.02, 0.55, ease.panel), k = s.s(0.22, 0.5, ease.panel); const y0 = low ? 880 : 0, y1 = low ? 1290 : 690; const slide = low ? (1 - q) * 1200 : (1 - q) * -760, sl2 = low ? (1 - k) * 1300 : (1 - k) * -820; const wob = Math.sin(s.t * 1.3) * 10;
  s.poly([[0, y0 - (low ? 0 : 40) + sl2], [W, y0 - (low ? 90 : 0) + sl2 - wob], [W, y1 - 60 + sl2 + 34 + wob], [0, y1 + 60 + sl2 + 34]], pal.a); s.poly([[0, y0 + slide], [W, y0 - (low ? 60 : 0) + slide], [W, y1 - 60 + slide], [0, y1 + 40 + slide]], pal.g);
  if (l) { const y = low ? 906 : 280; s.text({ line: l, x: SAFE.x, y, maxW: SAFE.w, maxH: 250, max: 240, leading: 0.88, min: 60, lines: 2, color: pal.ink, on: pal.g, how: 'mask', at: 0.35, stagger: 0.1 }); if (l.sub) s.text({ line: l, part: 'sub', x: SAFE.x, y: y + 262, maxW: SAFE.w, maxH: 74, max: 54, min: 40, lines: 1, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.65 }); }
}

function variants(s: Stage) {
  const { pal } = s, ids = s.scene.photoIds.slice(0, 4), N = Math.max(1, ids.length), t = s.line('title'), vs = s.linesOf('v'); const as = ids.map((i) => s.asset(i)); const nr = s.aspect(as[0] ?? null) < 0.62; bands(s, pal.g);
  const bg = as.map((a, i) => { const base = a?.avg ?? pal.a; const l = lum(base); return l > 0.5 ? mix(base, pal.dark, 0.78) : l < 0.06 ? mix(base, '#ffffff', 0.78) : mix(base, '#ffffff', i % 2 ? 0.62 : 0.72); });
  as.forEach((a, i) => {
    const at = 0.05 + i * 0.13, q = s.s(at, 0.55, ease.panel), e = spring(s.t - at - 0.28, 1.9, 0.58); const beat = s.t - 1.1 - i * 0.42; const per = Math.max(1.6, N * 0.42 + 0.3); const b = beat > 0 ? beat % per : 9; const hop = b < 0.5 ? Math.sin((b / 0.5) * Math.PI) : 0; const v = vs[i];
    if (nr) {
      const w = W / N, x0 = i * w; s.rect(x0, i % 2 ? (1 - q) * -H : (1 - q) * H, w + 1, H, bg[i]!); const cx = x0 + w / 2;
      if (q > 0) s.clip({ x: x0, y: 0, w, h: H }, () => s.product(a, { cx: clamp(cx, 150, W - 150), base: 1800 + (1 - e) * 1300 - hop * 70, h: Math.min(1130, (w * 0.8) / s.aspect(a)), rot: hop * 0.05 * (i % 2 ? -1 : 1) + Math.sin(s.t * 1.4 + i) * 0.012, shadow: 'hard', hard: 18, shadowColor: mix(bg[i]!, '#000000', 0.42) }));
      if (v) { const l = Math.max(SAFE.x, x0 + 16), r = Math.min(SAFE_R, x0 + w - 16); s.text({ line: v, x: l, y: 520, maxW: r - l, maxH: 110, max: 100, min: 40, lines: 1, color: inkOn(bg[i]!, pal.ink), on: bg[i]!, how: 'chars', at: at + 0.35, align: 'center', stagger: 0.03 }); }
    } else {
      const st = Math.min((H - 480) / N, (SAFE_B - 150 - 480) / Math.max(1, N - 1)), y0 = 480 + i * st, h = i === N - 1 ? H - y0 : st, ph = i === N - 1 ? Math.min(h * 0.92, 760) : 560; s.rect(i % 2 ? (1 - q) * W : (1 - q) * -W, y0, W, h + 1, bg[i]!); if (q > 0) s.clip({ x: 0, y: y0, w: W, h }, () => s.product(a, { cx: (i % 2 ? 330 : 720) + s.t * (i % 2 ? 14 : -14), base: (i === N - 1 ? y0 + h * 0.98 : y0 + ph + 30) + (1 - e) * 700 - hop * 40, h: ph, maxW: 700, shadow: 'hard', hard: 18, shadowColor: mix(bg[i]!, '#000000', 0.42) }));
      if (v) s.text({ line: v, x: SAFE.x, y: y0 + 24, maxW: SAFE.w, maxH: 110, max: 100, min: 44, lines: 1, color: inkOn(bg[i]!, pal.ink), on: bg[i]!, how: 'chars', at: at + 0.35, align: i % 2 ? 'right' : 'left', stagger: 0.03 });
    }
  });
  if (t) { const q = s.s(0.3, 0.45, ease.panel); s.rect(0, 0, W, 480 * q, pal.g); s.text({ line: t, x: SAFE.x, y: 280, maxW: SAFE.w, maxH: 170, max: 190, min: 60, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: 0.5, valign: 'middle' }); }
}

function boxScene(s: Stage) {
  const { pal } = s, items = s.linesOf('i').slice(0, 4), N = Math.max(1, items.length), t = s.line('title'); bands(s, pal.dark); const cols = [pal.a, pal.light, mix(pal.g, pal.light, 0.35), pal.a]; const top = 470; const cells = grid(N, top);
  items.forEach((l, i) => {
    const c = cells[i]!, at = 0.2 + i * Math.min(0.34, (s.d - 1) / N), q = s.s(at - 0.1, 0.45, ease.panel); if (q <= 0) return; const bg = cols[i % 4]!; const dir = i % 2 ? 1 : -1; const x = s.ctx; x.save(); x.translate(dir * (1 - q) * W, 0); s.rect(c.x, c.y, c.w, c.h, bg); x.restore();
    const a = s.asset(photoFor(s, l)); const e = spring(s.t - at - 0.12, 2, 0.5); const swing = Math.sin(s.t * 1.7 + i * 1.4) * 0.035;
    if (a) { const asp = s.aspect(a), avail = c.h - 170, h = Math.min(avail * 0.94, (c.w * 0.74) / asp); s.clip(c, () => s.product(a, { cx: c.x + c.w / 2, base: c.y + 150 + avail * 0.5 + h / 2 + (1 - e) * 700, h: h * (0.7 + 0.3 * e), rot: (asp < 0.35 ? (c.h > 900 ? 0.14 : 0.35) : 0) + swing + (1 - e) * 0.6, shadow: 'hard', hard: 16, shadowColor: mix(bg, '#000000', 0.4) })); }
    const l0 = Math.max(SAFE.x, c.x + 26), r0 = Math.min(SAFE_R, c.x + c.w - 26); if (q > 0.98) s.text({ line: l, x: l0, y: c.y + 26, maxW: r0 - l0, maxH: 136, max: 100, min: 42, lines: 2, color: inkOn(bg, pal.ink), on: bg, how: 'mask', at: at + 0.3, leading: 0.88 });
  });
  if (t) s.text({ line: t, x: SAFE.x, y: 276, maxW: SAFE.w, maxH: 170, max: 200, min: 60, lines: 1, color: inkOn(pal.dark), on: pal.dark, how: 'chars', at: 0.05, stagger: 0.03, valign: 'middle' });
}
/** Cells whose top strip (where the label goes) always lands inside the safe area. */
function grid(n: number, top: number) { const h = H - top, r1 = 560; if (n <= 1) return [{ x: 0, y: top, w: W, h }]; if (n === 2) return [{ x: 0, y: top, w: W / 2, h }, { x: W / 2, y: top, w: W / 2, h }]; if (n === 3) return [{ x: 0, y: top, w: W / 2, h }, { x: W / 2, y: top, w: W / 2, h: r1 }, { x: W / 2, y: top + r1, w: W / 2, h: h - r1 }]; return [0, 1, 2, 3].map((i) => ({ x: (i % 2) * (W / 2), y: top + (i > 1 ? r1 : 0), w: W / 2, h: i > 1 ? h - r1 : r1 })); }
export function photoFor(s: Stage, l: Line) { return s.p.photos.find((p) => p.factId && l.factIds.includes(p.factId))?.id; }

function offer(s: Stage) {
  const { pal } = s, a = s.hero(), n = narrow(s), bg = pal.a, ink = pal.inkA, flip = s.scene.layout === 'b'; bands(s, bg, 0.07, 100); const name = s.line('name'), price = s.line('price'), extra = s.line('extra'), cta = s.line('cta');
  const p = s.s(0, 0.5, ease.panel); const side = flip ? -1 : 1; if (n) s.poly(flip ? [[0, 0], [430 * p, 0], [250 * p, H], [0, H]] : [[W, 0], [W - 430 * p, 0], [W - 250 * p, H], [W, H]], pal.g); else s.poly([[0, H], [0, H - 640 * p], [W, H - 760 * p], [W, H]], pal.g);
  const q = spring(s.t - 0.12, 1.6, 0.62); const sway = Math.sin(s.t * 1.5) * 0.02;
  if (n) s.product(a, { cx: W / 2 + side * 290 + (1 - q) * side * 700, base: 1840, h: 1380, rot: side * 0.09 + sway, shadow: 'hard', hard: 30, shadowColor: mix(pal.g, '#000000', 0.45) }); else s.product(a, { cx: W / 2, base: 1880 + (1 - q) * 900, h: 680, maxW: 900, rot: sway, shadow: 'hard', hard: 26, shadowColor: mix(pal.g, '#000000', 0.45) });
  const w = n ? 490 : SAFE.w, X = n && flip ? SAFE_R - w : SAFE.x; let y = 285;
  if (name) { const f = s.fit(name.text, 'display', w, 150, n ? 110 : 120, 50, 2); s.text({ line: name, x: X, y, maxW: w, maxH: 150, max: f.size, min: 50, lines: 2, color: ink, on: bg, how: 'mask', at: 0.15 }); y += f.height + 14; }
  if (price) { const x = s.ctx, pop = 1 + 0.04 * Math.max(0, Math.sin((s.t - 1) * Math.PI * 1.2)) * clamp(s.t - 1); const mh = n ? 330 : 340, lead = 0.8; x.save(); x.translate(X, y + mh / 2); x.scale(pop, pop); x.translate(-X, -y - mh / 2); const b = s.text({ line: price, x: X, y, maxW: w * 0.96, maxH: mh, max: 560, leading: lead, min: 90, lines: 1, color: ink, on: bg, how: 'slam', at: 0.35 }); x.restore(); y += (b.h || 0) + 24; }
  if (extra) { const b = slab(s, extra, 'text', { x: X, y, w: n ? w : SAFE.w, h: n ? 190 : 120, bg: pal.light, at: 0.65, max: 64, lines: n ? 3 : 2, face: 'body', from: flip ? 'right' : 'left', min: 40 }); y += (b?.h ?? 120) + 24; }
  if (cta) { const cy = Math.min(Math.max(y, n ? 1000 : 960), SAFE_B - 150), cq = s.t >= 0.95 ? spring(s.t - 0.95, 2.2, 0.7) : 0; const nud = Math.sin(s.t * 5) * 9; if (cq > 0) { const x = s.ctx; x.save(); x.translate((1 - cq) * -1100 * side, 0); s.rect(X, cy, w, 140, pal.dark); s.text({ line: cta, x: X + 32, y: cy, maxW: w - 160, maxH: 140, max: 96, min: 48, lines: 1, color: inkOn(pal.dark), on: pal.dark, how: 'none', valign: 'middle' }); const ax = X + w - 84 + nud, ay = cy + 70; s.poly([[ax - 24, ay - 32], [ax + 22, ay], [ax - 24, ay + 32]], pal.a === pal.dark ? pal.light : pal.a); x.restore(); } }
}
export const poster: Record<SceneType, (s: Stage) => void> = { reveal, number: figure, callouts, scale, macro, variants, box: boxScene, offer };
