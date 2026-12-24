import { clamp, ease, lerp, seg } from '../easing';
import { mix, readable, rgba } from '../color';
import { REFS } from '../refs';
import { SAFE, SAFE_B, SAFE_R } from '../safe';
import { H, W, type Line, type Pt, type SceneType } from '../types';
import { drawRef } from './props';
import { heightOf, photoFor } from './poster';
import { splitFigure, type Stage } from './stage';

/** SET: one continuous studio. Light and camera do the moving; words are few and large, centred in the dark above. */
const FLOOR = 1620;
const lampOf = (s: Stage) => (s.pal.isDark ? s.pal.a : '#ffffff');
function room(s: Stage, o: { x?: number; y?: number; k?: number; floor?: number; rx?: number } = {}) {
  const { pal } = s, x = s.ctx, fl = o.floor ?? FLOOR, k = o.k ?? 1; const wall = pal.g, deep = mix(pal.g, '#000000', pal.isDark ? 0.4 : 0.14); s.fillAll(wall);
  const g = x.createLinearGradient(0, 0, 0, fl); g.addColorStop(0, deep); g.addColorStop(0.55, wall); g.addColorStop(1, mix(wall, '#ffffff', pal.isDark ? 0.07 : 0.2)); x.fillStyle = g; x.fillRect(0, 0, W, fl);
  const sway = Math.sin(s.t * 0.9) * 70; s.pool((o.x ?? W / 2) + sway, o.y ?? 1080, o.rx ?? 900, (o.rx ?? 900) * 1.02, lampOf(s), (pal.isDark ? 0.34 : 0.75) * k);
  const f = x.createLinearGradient(0, fl, 0, H); f.addColorStop(0, mix(wall, '#000000', pal.isDark ? 0.3 : 0.1)); f.addColorStop(0.25, mix(wall, '#000000', pal.isDark ? 0.42 : 0.05)); f.addColorStop(1, mix(wall, '#000000', pal.isDark ? 0.66 : 0.2)); x.fillStyle = f; x.fillRect(0, fl, W, H - fl);
  s.pool((o.x ?? W / 2) + sway * 1.3, fl + 60, 760, 150, lampOf(s), (pal.isDark ? 0.3 : 0.6) * k);
}
const ink = (s: Stage) => (s.pal.isDark ? '#f6f4ef' : s.pal.ink);
/** Text always sits on the wall colour, kept solid behind it by a scrim when the picture could reach that high. */
const bgOf = (s: Stage) => mix(s.pal.g, '#000000', s.pal.isDark ? 0.25 : 0);
const scrimTop = (s: Stage, y1: number, a = 1) => { s.rect(0, 0, W, y1 * 0.62, rgba(bgOf(s), 0.94 * a)); s.scrim(y1 * 0.62, y1, bgOf(s), 0.94 * a, 0); };
function head(s: Stage, l: Line, at: number, o: { y?: number; max?: number; out?: number; light?: boolean; lines?: number; maxH?: number; subMax?: number } = {}) {
  const y = o.y ?? 280, on = bgOf(s); const f = s.fit(l.text, o.light === false ? 'display' : 'light', SAFE.w, o.maxH ?? 260, o.max ?? 150, 60, o.lines ?? 2); s.text({ line: l, x: SAFE.x, y, maxW: SAFE.w, maxH: o.maxH ?? 260, max: f.size, min: 60, lines: o.lines ?? 2, color: ink(s), on, face: o.light === false ? 'display' : 'light', align: 'center', how: 'words', at, dur: 0.6, stagger: 0.09, out: o.out, leading: 1.04 });
  const y2 = y + f.lines.length * f.size * 1.04 + 18; if (l.sub) s.text({ line: l, part: 'sub', x: SAFE.x, y: y2, maxW: SAFE.w, maxH: 130, max: o.subMax ?? 54, min: 42, lines: 2, color: readable(mix(ink(s), s.pal.a, 0.55), on, 5), on, face: 'body', align: 'center', how: 'words', at: at + 0.25, dur: 0.5, stagger: 0.05, out: o.out }); return y2;
}
const altOf = (s: Stage) => { const id = s.scene.photoIds[0] ?? s.p.photos.find((x) => x.role === 'hero')?.id; return s.asset(s.p.photos.find((x) => x.altOf === id)?.id); };
const plate = (s: Stage, h: number, max = 900) => { const a = s.aspect(s.hero()); return Math.min(h, max / a); };

function reveal(s: Stage) {
  const on = s.s(0.55, 0.12, ease.outCubic) * 0.75 + s.s(0.72, 0.5, ease.outCubic) * 0.25, a = s.hero(), alt = altOf(s); const name = s.line('title'), sub = s.line('sub'), low = s.scene.layout === 'b'; const z = 1.0 + 0.032 * s.t; const cx = low ? 600 : 520;
  room(s, { k: 0.12 + on * (0.88 + Math.sin(s.t * 2) * 0.05), x: cx - 80, y: 1050 }); const h = plate(s, 1060) * z, base = FLOOR + 90 + s.t * 5; const o = { cx, base, h, shadow: 'reflect' as const, shadowColor: '#000000' }; s.product(a, { ...o, light: 0.1 + 0.9 * on }); if (alt && on > 0) s.product(alt, { ...o, alpha: on, shadow: 'none' }); else if (on < 1 && on > 0) { s.pool(cx - 500 + on * 1000, base - h / 2, 300, h * 0.6, '#ffffff', 0.25 * (1 - on)); }
  scrimTop(s, 640, 0.5); if (name) { const y2 = head(s, name, 0.35, { max: 270, lines: 2, maxH: 270 }); if (sub) s.text({ line: sub, x: SAFE.x, y: y2 + 4, maxW: SAFE.w, maxH: 170, max: 64, min: 44, lines: 2, color: ink(s), on: bgOf(s), face: 'body', align: 'center', how: 'words', at: 0.95, stagger: 0.07 }); }
}

function callouts(s: Stage) {
  const ls = s.linesOf('c').slice(0, 4), N = Math.max(1, ls.length), a0 = s.hero(), alt = altOf(s), a = alt ?? a0; const step = s.d / N; const pinOf = (i: number): Pt => a0?.pins[ls[i]?.factIds[0] ?? ''] ?? { x: 0.5, y: (i + 1) / (N + 1) }; const x = s.ctx; const base = 1700, h = plate(s, 1080, 940);
  // camera path: hold on a pin with a slow push, then travel to the next
  let i = Math.min(N - 1, Math.floor(s.t / step)); const lt = s.t - i * step; const trav = i > 0 ? ease.inOut(clamp(lt / 0.62)) : ease.swift(clamp(lt / 0.9)); const P0 = { cx: W / 2, base, h }; const asp = s.aspect(a), w = h * asp; const pos = (p: Pt): Pt => { if (!a) return { x: W / 2, y: base - h / 2 }; const k = h / a.trim.h; return { x: P0.cx - w / 2 + (p.x * a.w - a.trim.x) * k, y: base - h + (p.y * a.h - a.trim.y) * k }; };
  const to = pos(pinOf(i)), from = i > 0 ? pos(pinOf(i - 1)) : { x: W / 2, y: 1000 }; const zA = i > 0 ? 2.05 : 1.0, z = lerp(zA, 1.9, trav) + 0.07 * lt - (i > 0 ? 0.5 * Math.sin(Math.PI * clamp(lt / 0.62)) : 0); const c = { x: lerp(from.x, to.x, trav), y: lerp(from.y, to.y, trav) }; const aim = { x: W / 2 + Math.sin(s.t * 0.8) * 16, y: 1090 };
  room(s, { k: 1, x: aim.x - (c.x - W / 2) * 0.35, y: 1050, floor: Math.min(1900, aim.y + (base - c.y) * z - 40) }); x.save(); x.translate(aim.x, aim.y); x.scale(z, z); x.translate(-c.x, -c.y); s.product(a, { cx: P0.cx, base, h, shadow: 'reflect', shadowColor: '#000000' }); x.restore();
  scrimTop(s, 830, 1); ls.forEach((l, j) => { const at = j * step + (j ? 0.32 : 0.15); if (s.t < j * step || j > i) return; head(s, l, at, { max: 150, out: j < N - 1 ? (j + 1) * step - 0.24 : undefined, maxH: 230, light: false }); });
  const k = seg(lt, 0.62, 0.45); const acc = s.pal.isDark ? '#ffffff' : s.pal.ink; s.ring(aim, 58 + 46 * (1 - k), acc, 5, k); s.ring(aim, 58 + 90 * ((s.t * 0.7) % 1), acc, 3, k * (1 - ((s.t * 0.7) % 1)) * 0.8); if (k > 0) s.stroke([{ x: aim.x, y: aim.y - 58 }, { x: aim.x, y: aim.y - 58 - 190 }], acc, 5, k);
}

function scale(s: Stage) {
  const hl = s.line('height'), wl = s.line('width'), rl = s.line('ref'), a = altOf(s) ?? s.hero(); const mm = heightOf(s), ref = REFS[s.scene.ref ?? 'card']; const asp = s.aspect(a); const px = Math.min(960 / Math.max(mm, ref.h), 860 / (mm * asp + ref.w + 30)); const h = mm * px, w = h * asp, rw = ref.w * px, gap = 60; const L = (W - (w + gap + rw)) / 2; const flip = s.scene.layout === 'b'; const pc = flip ? L + rw + gap + w / 2 : L + w / 2, rc = flip ? L + rw / 2 : L + w + gap + rw / 2; const pan = lerp(24, -24, s.t / s.d), base = FLOOR + 80;
  const m = s.s(0.75, 0.9, ease.inOut); room(s, { x: lerp(pc, rc, m * 0.7), y: 1150, k: 1 }); const x = s.ctx; const z = 1 + 0.02 * s.t; x.save(); x.translate(W / 2, base); x.scale(z, z); x.translate(-W / 2 + pan, -base);
  s.product(a, { cx: pc, base, h, shadow: 'reflect', shadowColor: '#000000', light: lerp(0.35, 1, s.s(0, 0.5, ease.outCubic)) }); drawRef(s, s.scene.ref ?? 'card', rc, base + 6, px, ink(s), mix(s.pal.g, '#ffffff', s.pal.isDark ? 0.2 : 0.7), s.s(0.7, 0.5, ease.outCubic));
  const hx = flip ? pc + w / 2 + 34 : pc - w / 2 - 34, k = s.s(0.35, 0.9, ease.inOut); s.pool(hx, base - h * k, 90, 90, lampOf(s), 0.9 * k); s.stroke([{ x: hx, y: base }, { x: hx, y: base - h }], ink(s), 5, k); if (k > 0.99) { s.rect(hx - 18, base - h, 36, 5, ink(s)); s.dot({ x: hx, y: base - h * ((s.t * 0.4) % 1) }, 10, s.pal.a); } x.restore();
  scrimTop(s, 700, 0.6); if (hl) { const y2 = head(s, hl, 0.25, { max: 210, lines: 1, maxH: 230 }); let y = y2 + (hl.sub ? 78 : 4); if (wl) { const q = 52, row = `${wl.text}`, a1 = s.fit(row, 'body', 400, 70, q, 42, 1), a2 = s.fit(wl.sub ?? '', 'body', 400, 70, q, 42, 1), tw = a1.width + (a2.width ? a2.width + 18 : 0), x0 = W / 2 - tw / 2; const o = { y, maxH: 70, lines: 1, min: 42, on: bgOf(s), face: 'body' as const, how: 'words' as const, at: 0.75 }; s.text({ ...o, line: wl, x: x0, maxW: a1.width + 2, max: a1.size, color: ink(s) }); if (wl.sub) s.text({ ...o, line: wl, part: 'sub', x: x0 + a1.width + 18, maxW: a2.width + 2, max: a2.size, color: readable(mix(ink(s), s.pal.a, 0.55), bgOf(s), 5) }); y += 74; } if (rl) s.text({ line: rl, x: SAFE.x, y, maxW: SAFE.w, maxH: 70, max: 48, min: 40, lines: 1, color: ink(s), on: bgOf(s), face: 'body', align: 'center', how: 'words', at: 0.95 }); }
}

function macro(s: Stage) {
  const l = s.line('head'), low = s.scene.layout === 'b', a = s.asset(s.scene.photoIds[0]), c = s.scene.crop, q = ease.inOutSine(s.t / s.d); s.fill(a, { x: 0, y: 0, w: W, h: H }, c.zoom * (1.08 + 0.16 * q), { x: c.x, y: c.y }, { x: lerp(-0.06, 0.05, q), y: lerp(0.07, -0.05, q) }); const g = bgOf(s);
  if (low) { s.scrim(560, 900, g, 0, 0.93); s.rect(0, 900, W, H - 900, rgba(g, 0.93)); } else { s.rect(0, 0, W, 560, rgba(g, 0.93)); s.scrim(560, 900, g, 0.93, 0); } s.scrim(H - 420, H, g, 0, 0.7); s.rect(0, 0, W, H, rgba('#000000', 0.9 * (1 - s.s(0, 0.6, ease.outCubic))));
  const lx = lerp(-400, 1500, clamp(s.t / s.d)); s.pool(lx, 1250, 420, 900, '#ffffff', 0.12); if (l) head(s, l, 0.25, { y: low ? 930 : 280, max: 130, lines: 2, maxH: 200 });
}

function figure(s: Stage) {
  const l = s.line('figure'), c = s.line('note'), alt = altOf(s), a = s.hero(); const up = 0.3 + 0.7 * s.s(0.15, 1.1, ease.inOut); room(s, { k: up * (1.1 + 0.08 * Math.sin(s.t * 2.2)), y: 980, rx: 700 + 240 * up }); const h = plate(s, 800, 800) * (1.03 + s.t * 0.022), o = { cx: W / 2 + 20 - s.t * 10, base: FLOOR + 110, h, shadow: 'reflect' as const, shadowColor: '#000000' }; s.product(a, { ...o, light: up }); if (alt) s.product(alt, { ...o, alpha: up, shadow: 'none' }); scrimTop(s, 780, 0.55); if (!l) return; const [num, unit] = splitFigure(l.text); const on = bgOf(s);
  const f = s.fit(num, 'light', SAFE.w, 340, 400, 120, 1); s.text({ line: l, str: num, x: SAFE.x, y: 270, maxW: SAFE.w, maxH: 340, max: f.size, min: 120, lines: 1, color: ink(s), on, face: 'light', align: 'center', how: 'chars', at: 0.1, stagger: 0.1, dur: 0.8 }); let y = 270 + f.height + 6; const sub = [unit, l.sub].filter(Boolean).join(' · ');
  if (unit) { s.text({ line: l, str: unit, x: SAFE.x, y, maxW: SAFE.w, maxH: 90, max: 84, min: 50, lines: 1, color: readable(mix(ink(s), s.pal.a, 0.6), on, 5), on, face: 'display', align: 'center', how: 'words', at: 0.5 }); y += 96; } if (l.sub) { s.text({ line: l, part: 'sub', x: SAFE.x, y, maxW: SAFE.w, maxH: 70, max: 52, min: 42, lines: 1, color: ink(s), on, face: 'body', align: 'center', how: 'words', at: 0.75, stagger: 0.05 }); y += 74; } void sub;
  if (c) s.text({ line: c, x: SAFE.x, y, maxW: SAFE.w, maxH: 100, max: 42, min: 38, lines: 2, color: ink(s), on, face: 'body', align: 'center', how: 'words', at: 1.0, stagger: 0.03 });
}

function variants(s: Stage) {
  const ids = s.scene.photoIds.slice(0, 5), N = Math.max(1, ids.length), t = s.line('title'), vs = s.linesOf('v'); const per = Math.max(0.6, (s.d - 0.5) / N); let pos = 0; for (let i = 1; i < N; i++) pos += s.s(0.35 + i * per - 0.28, 0.56, ease.inOut); const intro = 1 - s.s(0, 0.8, ease.swift); room(s, { k: 1, y: 1120 });
  // a turntable: everything rides one ellipse, whoever is at the front is lit
  const items = ids.map((id, i) => { const th = ((i - pos) / N) * Math.PI * 2 + intro * 1.2 + Math.sin(s.t) * 0.03; return { id, i, z: Math.cos(th), x: Math.sin(th) }; }).sort((p, q) => p.z - q.z); const x = s.ctx; x.save(); x.strokeStyle = rgba(ink(s), 0.28); x.lineWidth = 3; x.beginPath(); x.ellipse(W / 2, 1560, 400, 105, 0, 0, 7); x.stroke(); x.restore();
  for (const it of items) { const a = s.asset(it.id), k = (it.z + 1) / 2, sc = lerp(0.5, 1, k); s.product(a, { cx: W / 2 + it.x * 400, base: 1560 + it.z * 105, h: Math.min(860, 800 / s.aspect(a)) * sc, shadow: 'floor', shadowColor: '#000000', light: lerp(0.22, 1, k * k) }); }
  scrimTop(s, 760, 0.6); if (t) s.text({ line: t, x: SAFE.x, y: 280, maxW: SAFE.w, maxH: 80, max: 60, min: 44, lines: 1, color: ink(s), on: bgOf(s), face: 'body', align: 'center', how: 'words', at: 0.1 }); vs.forEach((v, i) => { const at = i ? 0.35 + i * per : 0.3, out = i < N - 1 ? 0.35 + (i + 1) * per - 0.26 : undefined; if (s.t < at - 0.01) return; s.text({ line: v, x: SAFE.x, y: 366, maxW: SAFE.w, maxH: 190, max: 180, min: 70, lines: 1, color: ink(s), on: bgOf(s), face: 'light', align: 'center', how: 'words', at, out, dur: 0.4 }); });
}

function boxScene(s: Stage) {
  const items = s.linesOf('i').slice(0, 5), N = Math.max(1, items.length), t = s.line('title'); const per = Math.max(0.55, (s.d - 0.35) / N); let pos = 0; for (let i = 1; i < N; i++) pos += s.s(0.2 + i * per - 0.25, 0.55, ease.inOut); const idx = clamp(Math.floor((s.t - 0.2) / per), 0, N - 1); const gap = 880; room(s, { k: 1, y: 1080 }); const slide = s.t * 10;
  items.forEach((l, i) => { const a = s.asset(photoFor(s, l)); const cx = W / 2 + (i - pos) * gap - slide + 20 + (1 - s.s(0, 0.8)) * 500; if (cx < -700 || cx > 1800 || !a) return; const d = Math.min(1, Math.abs(cx - W / 2) / gap); const asp = s.aspect(a); const h = Math.min(760, 640 / asp); s.product(a, { cx, base: FLOOR + 60, h, shadow: 'reflect', shadowColor: '#000000', light: lerp(1, 0.18, d) }); });
  scrimTop(s, 760, 0.7); if (t) s.text({ line: t, x: SAFE.x, y: 280, maxW: SAFE.w, maxH: 80, max: 60, min: 44, lines: 1, color: ink(s), on: bgOf(s), face: 'body', align: 'center', how: 'words', at: 0.1 }); items.forEach((l, i) => { if (i > idx) return; const at = 0.2 + i * per; s.text({ line: l, x: SAFE.x, y: 366, maxW: SAFE.w, maxH: 230, max: 130, min: 60, lines: 2, color: ink(s), on: bgOf(s), face: 'light', align: 'center', how: 'words', at, out: i < N - 1 ? at + per - 0.24 : undefined, dur: 0.4 }); });
}

function offer(s: Stage) {
  const a = altOf(s) ?? s.hero(), name = s.line('name'), price = s.line('price'), extra = s.line('extra'), cta = s.line('cta'); room(s, { k: 0.8 + 0.2 * Math.sin(s.t * 1.8), y: 1300 }); const h = plate(s, 720, 760) * (1.08 - 0.02 * s.t); s.product(a, { cx: W / 2 + 10 + s.t * 7, base: FLOOR + 170, h, shadow: 'reflect', shadowColor: '#000000', light: s.s(0, 0.5, ease.outCubic) }); scrimTop(s, 1000, 0.75); const on = bgOf(s); let y = 276;
  if (name) { const f = s.fit(name.text, 'body', SAFE.w, 118, 68, 42, 2); s.text({ line: name, x: SAFE.x, y, maxW: SAFE.w, maxH: 118, max: f.size, min: 42, lines: 2, color: ink(s), on, face: 'body', align: 'center', how: 'words', at: 0.15 }); y += f.height + 9; } if (price) { const f = s.fit(price.text, 'light', SAFE.w, 270, 300, 90, 1); s.text({ line: price, x: SAFE.x, y, maxW: SAFE.w, maxH: 270, max: f.size, min: 90, lines: 1, color: ink(s), on, face: 'light', align: 'center', how: 'chars', at: 0.3, stagger: 0.08, dur: 0.8 }); y += f.height + 6; }
  if (extra) { const f = s.fit(extra.text, 'body', SAFE.w, 130, 50, 42, 2); s.text({ line: extra, x: SAFE.x, y, maxW: SAFE.w, maxH: 130, max: f.size, min: 42, lines: 2, color: readable(mix(ink(s), s.pal.a, 0.55), on, 5), on, face: 'body', align: 'center', how: 'words', at: 0.65, stagger: 0.05 }); y += f.height + 34; }
  if (cta) { const f = s.fit(cta.text, 'display', 640, 110, 66, 46, 1); const w = f.width + 130, x0 = (W - w) / 2, q = s.s(0.8, 0.6, ease.inOut); y = Math.min(y, SAFE_B - 124); s.rect(W / 2 - (w / 2) * q, y, w * q, 118, s.pal.a); const sweep = ((s.t * 0.45) % 1) * (w + 200) - 100; if (q > 0.99) s.clip({ x: x0, y, w, h: 118 }, () => s.poly([[x0 + sweep, y], [x0 + sweep + 60, y], [x0 + sweep + 10, y + 118], [x0 + sweep - 50, y + 118]], rgba('#ffffff', 0.3))); s.text({ line: cta, x: x0 + 65, y, maxW: w - 130 + 2, maxH: 118, max: f.size, min: 46, lines: 1, color: s.pal.inkA, on: s.pal.a, align: 'center', how: 'words', at: 1.05, valign: 'middle' }); }
}
export const setStyle: Record<SceneType, (s: Stage) => void> = { reveal, number: figure, callouts, scale, macro, variants, box: boxScene, offer };
void SAFE_R;
