import { clamp, ease, lerp } from '../easing';
import { inkOn, mix, readable, rgba } from '../color';
import { REFS } from '../refs';
import { SAFE, SAFE_B, SAFE_R } from '../safe';
import { dimensions } from '../units';
import { H, W, type Pt, type SceneType } from '../types';
import { drawRef } from './props';
import { heightOf, photoFor } from './poster';
import { splitFigure, type Stage } from './stage';

/** DATUM: a drawing sheet. Hairline grid, everything moves on one axis, dimension lines, leaders and tables. */
const G = 120;
function sheet(s: Stage) {
  const { pal } = s, x = s.ctx; s.fillAll(pal.g); const k = s.s(0, 0.7, ease.panel); x.fillStyle = mix(pal.g, pal.ink, 0.075);
  for (let i = 1; i < 9; i++) x.fillRect(i * G - 1, 0, 2, H * k); for (let j = 0; j < 17; j++) x.fillRect(0, j * G + 30 - 1, W * k, 2);
  // a slow caliper line reads down the sheet; it keeps quiet areas alive
  const y = 640 + ((s.t * 210) % 1500); x.fillStyle = rgba(pal.a, 0.5); x.fillRect(0, y, W, 3); x.fillRect(W - 46, y - 13, 46, 28);
}
const cross = (s: Stage, p: Pt, r: number, c: string, w = 4) => { s.rect(p.x - r, p.y - w / 2, r * 2, w, c); s.rect(p.x - w / 2, p.y - r, w, r * 2, c); };
function corners(s: Stage, b: { x: number; y: number; w: number; h: number }, k: number, c: string) { const o = 90 * (1 - k), L = 54; if (k <= 0) return; const x = s.ctx; x.save(); x.globalAlpha *= k; const X0 = b.x - o, X1 = b.x + b.w + o, Y0 = b.y - o, Y1 = b.y + b.h + o; for (const [px, py, dx, dy] of [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]] as const) { s.rect(dx > 0 ? px : px - L, py - 2, L, 5, c); s.rect(px - 2, dy > 0 ? py : py - L, 5, L, c); } x.restore(); }
/** Draws fn through vertical slats that slide into register. */
function slats(s: Stage, n: number, at: number, dist: number, fn: () => void, dur = 0.85) { const w = W / n; for (let i = 0; i < n; i++) { const q = s.s(at + Math.abs(i - n / 2 + 0.5) * 0.045, dur, ease.panel); if (q <= 0) continue; const x = s.ctx; x.save(); x.beginPath(); x.rect(i * w - 0.5, 0, w + 1, H); x.clip(); x.translate(0, (i % 2 ? 1 : -1) * dist * (1 - q)); fn(); x.restore(); } }
const cardOn = (s: Stage) => (s.pal.isDark ? mix(s.pal.g, '#ffffff', 0.08) : '#ffffff');

function reveal(s: Stage) {
  const { pal } = s, a = s.hero(), name = s.line('title'), sub = s.line('sub'), low = s.scene.layout === 'b'; sheet(s); const z = 1 + 0.028 * s.t; const nf = name ? s.fit(name.text, 'display', SAFE.w, 250, 255, 80, 2) : null, sf = sub ? s.fit(sub.text, 'body', SAFE.w, 190, 72, 44, 2) : null; const textEnd = 276 + (nf ? nf.height + 14 : 0) + 24 + (sf?.height ?? 0); const h = Math.min(1120, 1770 - textEnd - 110);
  let b: { x: number; y: number; w: number; h: number } | null = null as { x: number; y: number; w: number; h: number } | null;
  slats(s, 9, 0.02, 760, () => { const P = s.product(a, { cx: W / 2 + (low ? -60 : 70) - s.t * 9, base: 1770, h: h * z, maxW: 850 * z, shadow: 'floor' }); b = P.box; });
  const bb = b as { x: number; y: number; w: number; h: number } | null; if (bb) corners(s, { x: bb.x - 34, y: bb.y - 40, w: bb.w + 68, h: bb.h + 74 }, s.s(0.75, 0.6), pal.accInk);
  let y = 276; if (name) { const f = s.fit(name.text, 'display', SAFE.w, 250, 255, 80, 2); s.text({ line: name, x: SAFE.x, y, maxW: SAFE.w, maxH: 250, max: f.size, min: 80, lines: 2, color: pal.ink, on: pal.g, how: 'mask', at: 0.25, dur: 0.75 }); y += f.height + 14; }
  s.rect(SAFE.x, y, SAFE.w * s.s(0.45, 0.7, ease.panel), 6, pal.ink); if (sub) s.text({ line: sub, x: SAFE.x, y: y + 24, maxW: SAFE.w, maxH: 190, max: 72, min: 44, lines: 2, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.65 });
}

function callouts(s: Stage) {
  const { pal } = s, a = s.hero(), ls = s.linesOf('c').slice(0, 4), N = Math.max(1, ls.length), t0 = 0.25, step = Math.max(0.45, (s.d - 0.85) / N); sheet(s); const flip = s.scene.layout === 'b'; const rh = N > 3 ? 128 : 152, y0 = 270; const cur = clamp((s.t - t0) / step, 0, N - 1); const y1 = y0 + rh * N + 50; const h = Math.min(1120, 1800 - y1);
  const nudge = ls.reduce((q, _, i) => q + s.s(t0 + i * step, 0.7) * (i % 2 ? 16 : -16), 0); const P = s.product(a, { cx: W / 2 + (flip ? 50 : -50) + nudge, base: 1800, h: h * (1.0 + s.t * 0.012), maxW: 800, shadow: 'floor' });
  s.rect(SAFE.x, y0, SAFE.w * s.s(0.05, 0.6, ease.panel), 5, pal.ink);
  ls.forEach((l, i) => {
    const at = t0 + i * step, y = y0 + i * rh; if (s.t < at) return; const k = s.s(at, 0.5, ease.panel); const act = clamp(1 - Math.abs(cur - i) * 1.2, 0, 1); const lane = SAFE_R - 14 - (N - 1 - i) * 40, tw = SAFE.w - 40 * N - 8;
    s.rect(SAFE.x, y + rh - 3, (lane - SAFE.x) * k, 3, pal.ink); const lh = l.sub ? 48 : 0; if (l.sub) s.text({ line: l, part: 'sub', x: SAFE.x, y: y + 10, maxW: tw, maxH: lh, max: 40, min: 38, lines: 1, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at });
    s.text({ line: l, x: SAFE.x, y: y + lh + 6, maxW: tw, maxH: rh - lh - 14, max: 82, min: 44, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: at + 0.08, valign: 'middle' });
    const pin = a?.pins[l.factIds[0] ?? '']; if (!pin) return; const p = P.map(pin); const path = [{ x: lane, y: y + rh - 3 }, { x: lane, y: p.y }, { x: p.x, y: p.y }]; const q = s.s(at + 0.12, 0.6, ease.inOut); s.stroke(path, cardOn(s), 13, q); s.stroke(path, pal.accInk, 5, q);
    const pop = s.s(at + 0.62, 0.35); s.dot(p, 21 * pop, cardOn(s)); s.dot(p, 13 * pop, pal.accInk); s.ring(p, 21 + 70 * ((s.t * 0.8) % 1), pal.accInk, 4, pop * (0.25 + 0.75 * act) * (1 - ((s.t * 0.8) % 1)));
  });
}

function scale(s: Stage) {
  const { pal } = s, a = s.hero(), hl = s.line('height'), wl = s.line('width'), rl = s.line('ref'); sheet(s); const mm = heightOf(s), f = s.p.facts.find((x) => hl?.factIds.includes(x.id)), wmm = dimensions(f?.value ?? '')[1]; const ref = REFS[s.scene.ref ?? 'a4']; const flip = s.scene.layout === 'b';
  const asp = a?.cutout ? s.aspect(a) : wmm ? wmm / mm : 0.6; const px = Math.min(1080 / Math.max(mm, ref.h), (W - 270) / (mm * asp + ref.w)); const h = mm * px, w = h * asp, floor = 1760; const total = w + ref.w * px + 90; const L = Math.max(150, (W - total) / 2 + 40); const pcx = flip ? L + ref.w * px + 90 + w / 2 : L + w / 2, rcx = flip ? L + (ref.w * px) / 2 : L + w + 90 + (ref.w * px) / 2;
  s.rect(0, floor, W * s.s(0, 0.6, ease.panel), 6, pal.ink); const up = s.s(0.1, 0.8, ease.swift); s.clip({ x: 0, y: 0, w: W, h: floor + 60 }, () => { s.product(a, { cx: pcx, base: floor + (1 - up) * (h + 60), h, shadow: up > 0.99 ? 'floor' : 'none' }); });
  const ru = s.s(0.55, 0.8, ease.swift); s.clip({ x: 0, y: 0, w: W, h: floor + 3 }, () => drawRef(s, s.scene.ref ?? 'a4', rcx, floor + (1 - ru) * (ref.h * px + 20), px, pal.ink, cardOn(s)));
  const acc = pal.accInk, dx = (flip ? pcx + w / 2 + 44 : pcx - w / 2 - 44), k = s.s(0.55, 0.8, ease.inOut), breathe = Math.sin(s.t * 2.4) * 5;
  s.stroke([{ x: dx, y: floor }, { x: dx, y: floor - h }], acc, 5, k); if (k > 0.98) { s.rect(dx - 22, floor - h - 2, 44, 5, acc); s.rect(dx - 22, floor - 5, 44, 5, acc); } const ry = floor - h * ((s.t * 0.35) % 1); s.dot({ x: dx, y: ry }, 11 * k, acc);
  const ty = floor + 62; const k2 = s.s(0.85, 0.6, ease.inOut); s.stroke([{ x: pcx - w / 2, y: ty }, { x: pcx + w / 2, y: ty }], acc, 5, k2); if (k2 > 0.98) { s.rect(pcx - w / 2 - 2, ty - 20, 5, 42, acc); s.rect(pcx + w / 2 - 3, ty - 20, 5, 42, acc); }
  const col = (l: typeof hl, x: number, mw: number, at: number) => { if (!l) return; if (l.sub) s.text({ line: l, part: 'sub', x, y: 270, maxW: mw, maxH: 60, max: 48, min: 38, lines: 1, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at }); s.text({ line: l, x, y: 330, maxW: mw, maxH: 150, max: 150, min: 60, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: at + 0.08 }); };
  const half = wl ? 400 : SAFE.w; col(hl, SAFE.x, half, 0.35); col(wl, SAFE.x + 440, half, 0.75); s.rect(SAFE.x, 486, (wl ? 390 : SAFE.w) * s.s(0.45, 0.6, ease.panel), 6, acc); if (wl) s.rect(SAFE.x + 440, 486, 390 * s.s(0.85, 0.6, ease.panel), 6, acc);
  if (rl) { const f2 = s.fit(rl.text, 'body', 420, 120, 52, 40, 2); const lx = clamp(rcx - f2.width / 2, SAFE.x, SAFE_R - f2.width), top = floor - ref.h * px; const ly = Math.min(top - f2.height - 60 + breathe * 0, SAFE_B - f2.height - 4), overP = lx < pcx + w / 2 + 20 && lx + f2.width > pcx - w / 2 - 20 && ly + f2.height > floor - h - 20; const lx2 = overP ? (flip ? SAFE.x : SAFE_R - f2.width) : lx; const pad = 14; const q = s.s(1.05, 0.5); if (overP && q > 0) { s.ctx.save(); s.ctx.globalAlpha *= q; s.rect(lx2 - pad, ly - pad, f2.width + pad * 2, f2.height + pad * 2, cardOn(s)); s.ctx.restore(); } s.text({ line: rl, x: lx2, y: ly, maxW: 420, maxH: 120, max: f2.size, min: 40, lines: 2, color: pal.ink, on: overP ? cardOn(s) : pal.g, face: 'body', how: 'mask', at: 1.05, align: 'left' }); s.stroke([{ x: clamp(rcx, lx2, lx2 + f2.width), y: ly + f2.height + 14 }, { x: rcx, y: top - 12 }], pal.ink, 4, s.s(1.25, 0.4)); }
}

function macro(s: Stage) {
  const { pal } = s, a = s.asset(s.scene.photoIds[0]), l = s.line('head'), low = s.scene.layout === 'b'; sheet(s); const c = s.scene.crop; const q = s.s(0.02, 0.8, ease.panel); const full = low ? { x: 0, y: 0, w: 960, h: 860 } : { x: 120, y: 620, w: 960, h: 1300 }; const cy = full.y + full.h / 2; const b = { x: full.x + (1 - q) * 160, y: cy - (full.h / 2) * (0.03 + 0.97 * q), w: full.w - (1 - q) * 160, h: full.h * (0.03 + 0.97 * q) };
  s.fill(a, b, c.zoom * (1.32 - 0.05 * s.t), { x: c.x, y: c.y }, { x: lerp(-0.1, 0.09, s.t / s.d), y: lerp(-0.07, 0.07, s.t / s.d) });
  const f = { x: b.x + b.w * lerp(0.66, 0.44, ease.inOutSine(s.t / s.d)), y: b.y + b.h * lerp(0.3, 0.52, ease.inOutSine(s.t / s.d)) }, k = s.s(0.6, 0.6); if (k > 0) { s.ring(f, 150 + 90 * (1 - k), cardOn(s), 6, k); s.ctx.save(); s.ctx.globalAlpha *= k; cross(s, f, 26, cardOn(s)); s.stroke([{ x: f.x, y: f.y - 150 }, { x: f.x, y: b.y }], cardOn(s), 5, k); s.ctx.restore(); }
  if (l) { const y = low ? 910 : 276; const F = s.fit(l.text, 'display', SAFE.w, 200, 150, 60, 2); s.text({ line: l, x: SAFE.x, y, maxW: SAFE.w, maxH: 200, max: F.size, min: 60, lines: 2, color: pal.ink, on: pal.g, how: 'mask', at: 0.25 }); s.rect(SAFE.x, y + F.height + 14, SAFE.w * s.s(0.4, 0.6, ease.panel), 5, pal.ink); if (l.sub) s.text({ line: l, part: 'sub', x: SAFE.x, y: y + F.height + 32, maxW: SAFE.w, maxH: 110, max: 48, min: 40, lines: 2, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.55, leading: 1.08 }); }
}

/** One inverted scene per cut: the sheet goes ink-black for the big figure, which breaks up the run of light frames. */
function figure(s: Stage) {
  const keep = s.pal; const g = keep.isDark ? '#eceeec' : mix(keep.ink, '#000000', 0.1), i = inkOn(g, keep.g); s.pal = { ...keep, g, ink: i, accInk: readable(keep.a, g, 4.5), isDark: !keep.isDark, rule: mix(g, i, 0.24), soft: mix(g, i, 0.09) }; figureOn(s); s.pal = keep;
}
function figureOn(s: Stage) {
  const { pal } = s, a = s.hero(), l = s.line('figure'), c = s.line('note'); sheet(s); if (!l) return; const [num, unit] = splitFigure(l.text); let y = 270;
  if (l.sub) { s.text({ line: l, part: 'sub', x: SAFE.x, y, maxW: SAFE.w, maxH: 70, max: 56, min: 42, lines: 1, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.1 }); y += 80; }
  const mw = unit ? 560 : SAFE.w; const f = s.text({ line: l, str: num, x: SAFE.x, y, maxW: mw, maxH: 340, max: 520, min: 120, lines: 1, leading: 0.82, color: pal.ink, on: pal.g, how: 'chars', at: 0.15, stagger: 0.1, dur: 0.7 });
  if (unit) { const uw = SAFE.w - f.w - 30; s.text({ line: l, str: unit, x: SAFE.x + f.w + 24, y, maxW: uw, maxH: f.h * 0.945, valign: 'bottom', max: 150, min: 44, lines: 2, color: pal.accInk, on: pal.g, how: 'mask', at: 0.5 }); }
  y += f.h + 30; // unlabelled gauge: it moves, but never shows a number the seller did not give
  const run = 2400 * (1 - s.s(0.2, 1.5, ease.outQuint)) + s.t * 14; s.clip({ x: 0, y, w: W, h: 96 }, () => { for (let i = -2; i < 80; i++) { const gx = ((i * 27 - run) % 2160 + 2160) % 2160 - 540; s.rect(gx, y, 4, i % 5 === 0 ? 84 : 44, mix(pal.g, pal.ink, i % 5 === 0 ? 0.85 : 0.45)); } }); s.poly([[SAFE.x + 420 - 20, y + 118], [SAFE.x + 420 + 20, y + 118], [SAFE.x + 420, y + 84]], pal.accInk); s.rect(SAFE.x + 418, y - 8, 5, 100, pal.accInk); y += 140;
  if (c) s.text({ line: c, x: SAFE.x, y, maxW: SAFE.w, maxH: 100, max: 46, min: 38, lines: 2, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.8 }); if (c) y += 96;
  const top = Math.max(y + 20, 900); const up = s.s(0.15, 0.9, ease.swift); s.product(a, { cx: W / 2 + 40 - s.t * 12, base: 1800 + (1 - up) * 1100, h: 1800 - top + s.t * 10, maxW: 860, shadow: 'floor' });
}

function variants(s: Stage) {
  const { pal } = s, ids = s.scene.photoIds.slice(0, 4), N = Math.max(1, ids.length), t = s.line('title'), vs = s.linesOf('v'); sheet(s); if (t) s.text({ line: t, x: SAFE.x, y: 270, maxW: SAFE.w, maxH: 160, max: 150, min: 60, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: 0.1 });
  // focus passes from one to the next; the focused column widens
  const per = Math.max(0.62, (s.d - 0.9) / N); const pos = clamp((s.t - 0.75) / per, 0, N - 0.001); const foc = ids.map((_, i) => { const c = pos - i; return s.t < 0.75 ? 0.5 : clamp(1.15 - Math.abs(c - 0.5) * 1.5, 0, 1) ; }); const wts = foc.map((f) => 1 + 1.35 * ease.inOutSine(f)); const sum = wts.reduce((q, v) => q + v, 0); let x0 = 0; const y0 = 600, y1 = 1920;
  ids.forEach((id, i) => {
    const a = s.asset(id), w = (W * wts[i]!) / sum, at = 0.12 + i * 0.12, q = s.s(at, 0.75, ease.panel), v = vs[i], f = ease.inOutSine(foc[i]!); const on = mix(pal.g, a?.avg ?? pal.a, 0.0 + 0.22 * f); s.rect(x0, y0 + (1 - q) * 1400, w, y1 - y0, on); s.rect(x0, y0 + (1 - q) * 1400, 3, y1 - y0, mix(pal.g, pal.ink, 0.5));
    const asp = s.aspect(a), h = Math.min(1040, Math.max((w * 0.9) / asp, ((W / N) * 1.25) / asp) * (1 + 0.01 * s.t)); s.clip({ x: x0, y: y0, w, h: y1 - y0 }, () => s.product(a, { cx: clamp(x0 + w / 2, 0, W), base: 1330 + h * 0.46 + (1 - q) * 1400, h, shadow: 'floor' }));
    // one name at a time, over the column that is open; it gets the full width so long names stay large
    if (v) { const F = s.fit(v.text, 'display', SAFE.w, 104, 96, 44, 1), nx = clamp(x0 + 14, SAFE.x, SAFE_R - F.width), from = i ? 0.75 + i * per : 0.4, out = i < N - 1 ? 0.75 + (i + 1) * per - 0.16 : undefined; if (s.t >= from) { s.text({ line: v, x: nx, y: 462, maxW: F.width + 2, maxH: 104, max: F.size, min: 44, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: from, dur: 0.45, valign: 'middle', out, outDur: 0.14 }); if (out === undefined || s.t < out) s.rect(nx, 572, F.width * s.s(from, 0.4, ease.panel), 8, pal.accInk); } }
    x0 += w;
  });
  s.rect(0, 596, W * s.s(0.05, 0.6, ease.panel), 5, pal.ink);
}

function boxScene(s: Stage) {
  const { pal } = s, items = s.linesOf('i').slice(0, 4), N = Math.max(1, items.length), t = s.line('title'), a0 = s.hero(); sheet(s); if (t) s.text({ line: t, x: SAFE.x, y: 270, maxW: SAFE.w, maxH: 150, max: 140, min: 60, lines: 1, color: pal.ink, on: pal.g, how: 'mask', at: 0.05 }); const y0 = 440, rh = Math.floor((SAFE_B - y0) / Math.max(3, N)); const step = Math.min(0.42, (s.d - 0.9) / N);
  const rows = Math.max(3, N) * rh; const up = s.s(0.15, 0.9, ease.swift); const anyPhoto = items.some((l) => photoFor(s, l) && photoFor(s, l) !== a0?.id); s.clip({ x: 0, y: y0 + rows + 6, w: W, h: H }, () => s.product(a0, { cx: W / 2 + 60 - s.t * 10, base: 2060 + (1 - up) * 700, h: 880, maxW: 860, shadow: 'none' }));
  items.forEach((l, i) => {
    const y = y0 + i * rh, at = 0.25 + i * step, q = s.s(at, 0.6, ease.swift); s.rect(SAFE.x, y, SAFE.w * s.s(at - 0.1, 0.5, ease.panel), 4, pal.ink); const a = s.asset(photoFor(s, l)); const tw = anyPhoto ? 480 : SAFE.w;
    s.text({ line: l, x: SAFE.x, y: y + 8, maxW: tw, maxH: rh - 16, max: 76, min: 42, lines: 2, color: pal.ink, on: pal.g, how: 'mask', at, valign: 'middle' });
    if (a) { const asp = s.aspect(a), lay = asp < 0.45, bw = 400, bh = rh - 34; const h = lay ? Math.min(bw, bh / asp) : Math.min(bh, bw / asp); const cx = 770 + (1 - q) * 700 + Math.sin(s.t * 1.2 + i) * 8, cy = y + rh / 2; s.clip({ x: 560, y: y + 4, w: W - 560, h: rh - 4 }, () => s.product(a, { cx, base: cy + h / 2, h, rot: lay ? 1.45 : 0, shadow: lay ? 'none' : 'floor' })); }
  }); s.rect(SAFE.x, y0 + rows, SAFE.w * s.s(0.3 + N * step, 0.5, ease.panel), 4, pal.ink);
}

function offer(s: Stage) {
  const { pal } = s, a = s.hero(), name = s.line('name'), price = s.line('price'), extra = s.line('extra'), cta = s.line('cta'), low = s.scene.layout === 'b'; sheet(s); let y = 270; const rule = (at: number) => s.rect(SAFE.x, y, SAFE.w * s.s(at, 0.55, ease.panel), 5, pal.ink);
  if (name) { s.text({ line: name, x: SAFE.x, y, maxW: SAFE.w, maxH: 100, max: 84, min: 42, lines: 2, color: pal.ink, on: pal.g, how: 'mask', at: 0.1, valign: 'middle' }); y += 108; rule(0.15); y += 14; }
  if (price) { const f = s.fit(price.text, 'display', SAFE.w, 300, 380, 90, 1); s.text({ line: price, x: SAFE.x, y, maxW: SAFE.w, maxH: 300, max: f.size, min: 90, lines: 1, color: pal.accInk, on: pal.g, how: 'chars', at: 0.25, stagger: 0.07, dur: 0.7 }); y += f.height + 14; rule(0.4); y += 16; }
  if (extra) { const f = s.fit(extra.text, 'body', SAFE.w, 130, 56, 42, 2); s.text({ line: extra, x: SAFE.x, y, maxW: SAFE.w, maxH: 130, max: f.size, min: 42, lines: 2, color: pal.ink, on: pal.g, face: 'body', how: 'mask', at: 0.55 }); y += f.height + 26; }
  if (cta) { const q = s.s(0.7, 0.6, ease.panel); s.rect(SAFE.x, y, SAFE.w * q, 132, pal.ink); const on = pal.ink, c = inkOn(on, pal.g); s.text({ line: cta, x: SAFE.x + 34, y, maxW: SAFE.w - 190, maxH: 132, max: 74, min: 46, lines: 1, color: c, on, how: 'mask', at: 0.95, valign: 'middle' }); if (q > 0.95) { const ax = SAFE_R - 70 + ((s.t * 60) % 40) - 20, ay = y + 66; s.stroke([{ x: ax - 60, y: ay }, { x: ax + 14, y: ay }], c, 7); s.stroke([{ x: ax - 12, y: ay - 26 }, { x: ax + 14, y: ay }, { x: ax - 12, y: ay + 26 }], c, 7); } y += 150; }
  const top = y + 30, up = s.s(0.1, 1, ease.swift); s.product(a, { cx: W / 2 + (low ? -1 : 1) * (60 - s.t * 12), base: 1850 + (1 - up) * 1100, h: Math.max(500, 1850 - top) + s.t * 6, maxW: 880, shadow: 'floor' });
}
export const datum: Record<SceneType, (s: Stage) => void> = { reveal, number: figure, callouts, scale, macro, variants, box: boxScene, offer };
