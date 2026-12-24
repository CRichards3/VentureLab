import * as T from 'three';
import { contrast, inkOn, mix, rgba } from '../color';
import { clamp, ease, lerp, seg } from '../easing';
import type { Direction, Kit, Runner, Trans } from '../kit';
import { bottom, inset, type Frame } from '../layout';
import { apart, lch, toLch } from '../palette';
import type { Product } from '../product';
import { drift } from '../rng';
import { block, paint, rule, widthOf, type Block, type Ctx, type Face } from '../type';
import type { Pt, Rect } from '../types';
import { DIRS } from './meta';
import { button, clip, cover, logo, scrim, slot, Tr, valueUnit, was } from './parts';

/** Display, its italic, reading text and small caps. Bodoni's hairlines vanish on a phone below about 56 px, so it is never set smaller. */
const D: Face = { family: 'Bodoni Moda', weight: 400, track: -0.022, lead: 0.98 }, I: Face = { family: 'Bodoni Moda', weight: 400, italic: true, track: -0.012, lead: 1.04 };
const B: Face = { family: 'Figtree', weight: 400, track: 0.002, lead: 1.32 }, S: Face = { family: 'Figtree', weight: 500, track: 0.01, lead: 1.25 };

// ---- the room ---------------------------------------------------------------
/** Heavy drape: folds of uneven width, deeper towards the floor. */
function drape(seed: number) {
  const nx = 620, ny = 7, W = 9, H = 5, g = new T.PlaneGeometry(W, H, nx, ny), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / H + 0.5, a = x * 27 + 2.1 * Math.sin(x * 2.3 + seed) + 1.2 * Math.sin(x * 5.1 + seed * 2), s = Math.sin(a), f = Math.sign(s) * Math.abs(s) ** 0.72; p.setZ(i, (f * 0.058 + 0.034 * Math.sin(a * 0.37 + 1 + y * 0.8)) * (1.15 - 0.35 * y)); p.setX(i, x + 0.02 * Math.sin(y * 3 + a * 0.5)); }
  g.computeVertexNormals(); g.translate(0, H / 2, 0); return g;
}
let _stone: T.CanvasTexture | null = null;
/** Honed dark stone with a few fine veins. Greyscale, so the floor colour comes from the theme. */
function stone() {
  if (_stone) return _stone; const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = '#bdbdbd'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { const px = r() * N, py = r() * N, R = 40 + r() * 190, g = x.createRadialGradient(px, py, 0, px, py, R), v = r() > 0.5 ? 255 : 60; g.addColorStop(0, `rgba(${v},${v},${v},.05)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2); }
  for (let i = 0; i < 26; i++) { let px = r() * N, py = r() * N, a = 0.5 + r() * 0.5; const L = 30 + r() * 60; x.lineCap = 'round'; for (let j = 0; j < L; j++) { const nx = px + Math.cos(a) * 14, ny = py + Math.sin(a) * 14; x.strokeStyle = `rgba(255,255,255,${0.05 + 0.3 * r() * Math.sin((j / L) * Math.PI)})`; x.lineWidth = 0.6 + r() * 1.8; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += (r() - 0.5) * 0.7; } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(14, 14); t.anisotropy = 8; return (_stone = t);
}
interface Room { light(k: number, t: number): void }
/** Drape, polished floor and one lamp on the drape. `x` is where the pool of light falls, `power` how strong it is. */
function room(k: Kit, o: { x?: number; y?: number; power?: number; seed?: number; wide?: number } = {}): Room {
  const { th } = k; k.scene3.background = new T.Color(th.bg); k.scene3.fog = new T.Fog(th.bg, 9, 30);
  const g = drape(o.seed ?? k.index * 1.7 + k.s.variant), cloth = new T.MeshLambertMaterial({ color: th.cloth, side: T.DoubleSide }), z = -1.15; const m = k.mesh(g, cloth, { cast: false }); k.add(m, 0, 0, z); const mir = k.mesh(g, cloth, { cast: false }); mir.scale.y = -1; k.add(mir, 0, 0, z);
  const fl = k.floor(new T.MeshLambertMaterial({ color: th.floor, map: stone(), transparent: true, opacity: 0.86 })); fl.renderOrder = 1;
  const hemi = new T.HemisphereLight('#ffffff', th.bg, 0.16 * Math.PI), side = new T.DirectionalLight(th.lamp, 0.2 * Math.PI); side.position.set(k.index % 2 ? 3 : -3, 1.2, 1); k.scene3.add(hemi, side, side.target);
  const px = o.x ?? 0.15, py = o.y ?? 0.8, pw = o.power ?? 1.15, spot = k.gobo('soft', { from: [px - 1.2, 3.4, 3.2], to: [px, py, z], power: pw, color: th.lamp, angle: 0.36 * (o.wide ?? 1) }), top = k.gobo('soft', { from: [0.3, 4.4, 1.6], to: [0, 0, 0.05], power: 1.5, color: th.lamp, angle: 0.24 * (o.wide ?? 1) });
  return { light(q, t) { hemi.intensity = 0.16 * Math.PI * q; side.intensity = 0.2 * Math.PI * q; spot.intensity = pw * Math.PI * q * (1 + 0.04 * drift(t * 0.8, 5)); top.intensity = 1.5 * Math.PI * q; spot.target.position.x = px + t * 0.035 + 0.05 * drift(t * 0.3, 2); } };
}
/** Something photographed at an angle with only a point touching the ground: hold it in the air instead of balancing it. */
const floats = (p: Product) => p.shot.cut && p.shot.foot.x1 - p.shot.foot.x0 < 0.16 && p.shot.aspect > 0.7;
function piece(k: Kit, i = 0) {
  const s = k.shot(i), p = k.product(s, { env: k.th.shade, floor: k.th.floor, wrap: s.palette.light ? 0.5 : 0.34, bounce: 0.3, relief: 0.75, reflect: 0.34, shadow: 0.5, shadowColor: '#000000', cast: { x: k.index % 2 ? -0.4 : 0.4, z: 0.16 }, contact: 0.85 });
  const fl = floats(p); return { p, pose(t: number, q = 1) { if (fl) p.lift(0.1 + 0.012 * Math.sin(t * 1.1), 0.012 * Math.sin(t * 0.7)); p.exposure(q); } };
}
// ---- light drawn over the picture ------------------------------------------
/** Beam of light through still air, from the upper corner towards the subject. */
function beam(c: Ctx, k: Kit, to: Pt, t: number, a = 0.2) {
  const { W, H } = k.f, dir = k.index % 2 ? 1 : -1, sx = to.x + dir * Math.max(W, H) * 0.52, sy = -H * 0.12, ang = Math.atan2(to.y - sy, to.x - sx) + 0.02 * drift(t * 0.4, 8), L = Math.hypot(to.x - sx, to.y - sy) * 1.12; c.save(); c.globalCompositeOperation = 'screen'; c.translate(sx, sy); c.rotate(ang);
  for (const [w0, w1, q] of [[0.03, 0.42, 0.5], [0.02, 0.28, 0.7], [0.01, 0.15, 0.6]] as const) { const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, rgba(k.th.lamp, a * q)); g.addColorStop(0.55, rgba(k.th.lamp, a * q * 0.45)); g.addColorStop(1, rgba(k.th.lamp, 0)); c.fillStyle = g; for (let i = 0; i < 6; i++) { const u = 1 - i / 6; c.globalAlpha = 0.22; c.beginPath(); c.moveTo(0, -L * w0 * u); c.lineTo(L, -L * w1 * u * 0.5); c.lineTo(L, L * w1 * u * 0.5); c.lineTo(0, L * w0 * u); c.fill(); } } c.restore();
}
/** Dust, only visible where the light is. */
function dust(c: Ctx, k: Kit, at: Pt, t: number, a = 0.5) { const { W, H } = k.f, R = Math.min(W, H) * 0.62; c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = k.th.lamp; for (let i = 0; i < 34; i++) { const h = (n: number) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); }, x = at.x + (h(12.9) - 0.5) * R * 2 + 40 * drift(t * 0.25 + i, i) + t * 9 * (h(3.3) - 0.3), y = at.y + (h(78.2) - 0.5) * R * 2.2 - t * (6 + 16 * h(5.7)), d = Math.hypot(x - at.x, y - at.y) / R; const v = clamp(1 - d) * (0.35 + 0.65 * Math.sin(t * (0.8 + h(9.1)) + i) ** 2) * a; if (v < 0.01) continue; c.globalAlpha = v; c.beginPath(); c.arc(x, y, 1.1 + h(4.4) * 2.4, 0, 7); c.fill(); } c.restore(); }
/** Text that is found by the light: a soft bright edge passes over it and leaves it lit. */
function lit(c: Ctx, k: Kit, b: Block | null | undefined, color: string, t: number, dur = 1.1) { if (!b || t <= 0) return; const e = ease.inOutSine(clamp(t / dur)); if (e >= 1) { paint(c, b, color, 1, 'none'); return; } const g = c.createLinearGradient(b.box.x - 20, 0, b.box.x + b.box.w + 20, b.box.h * 0.25), x = e * 1.45; const at = (v: number) => clamp(v); g.addColorStop(0, color); g.addColorStop(at(x - 0.45), color); g.addColorStop(at(x - 0.28), k.th.flash); g.addColorStop(at(x), rgba(color, 0)); g.addColorStop(1, x > 1.4 ? color : rgba(color, 0)); paint(c, b, g, 1, 'none'); }
/** Metal leaf: a highlight travels slowly across the figures. */
function foil(c: Ctx, k: Kit, r: Rect, t: number) { const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h * 0.6), x = 0.1 + ((t * 0.3) % 1.3); g.addColorStop(0, k.th.accent); g.addColorStop(clamp(x - 0.22), k.th.accent); g.addColorStop(clamp(x), k.th.flash); g.addColorStop(clamp(x + 0.2), k.th.accent); g.addColorStop(1, k.th.accent2); return g; }
const hair = (c: Ctx, k: Kit, x: number, y: number, w: number, p: number, a = 0.75) => rule(c, x, y, w, p, rgba(k.th.accent, a), 2);
/** Small four-pointed glint sitting on the exact spot the seller marked. */
function glint(c: Ctx, k: Kit, at: Pt, t: number, on: number) { if (t <= 0) return; const s = seg(t, 0, 0.5), r = (10 + 20 * on) * s; c.save(); c.translate(at.x, at.y); c.beginPath(); c.arc(0, 0, 11 * s, 0, 7); c.fillStyle = rgba(k.th.bg, 0.6); c.fill(); c.beginPath(); c.arc(0, 0, 6 * s, 0, 7); c.fillStyle = k.th.flash; c.fill(); c.globalAlpha *= on; c.globalCompositeOperation = 'screen'; c.fillStyle = k.th.flash; c.rotate(0.12 * Math.sin(t)); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(0, -r * 0.2, 0, -r * 1.5); c.quadraticCurveTo(0, -r * 0.2, 3, 0); c.fill(); } c.restore(); }
/** Thin line through corner points, drawn from the first to the last. */
function thread(c: Ctx, pts: Pt[], p: number, color: string, halo: string, a = 1) { if (p <= 0 || a <= 0) return; const L = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y)), all = L.reduce((s, x) => s + x, 0); c.save(); c.globalAlpha *= a; c.lineJoin = 'miter'; for (const [w, col] of [[6, halo], [2.4, color]] as const) { let left = all * p; c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 0; i < L.length && left > 0; i++) { const u = Math.min(1, left / Math.max(1, L[i])); c.lineTo(lerp(pts[i].x, pts[i + 1].x, u), lerp(pts[i].y, pts[i + 1].y, u)); left -= L[i]; } c.strokeStyle = col; c.lineWidth = w; c.stroke(); } c.restore(); }
/** The brand is often the first word of the name. Set it once as the masthead and let the rest of the name follow in italics. */
function masthead(kicker?: string, title = '') { const a = kicker?.trim(), b = title.trim(); if (!a || a.toLowerCase() === b.toLowerCase()) return { head: b, rest: '' }; const hit = b.toLowerCase().startsWith(a.toLowerCase() + ' '); return { head: a, rest: hit ? b.slice(a.length).trim() : b }; }
const base = (b: Block) => b.lines[b.lines.length - 1]?.y ?? b.box.y;
const foot = (f: Frame) => (f.format === '9:16' ? 1720 : f.H - 40);

function scene(k: Kit): Runner {
  const { s, f, th, d } = k, x = s.text, sf = f.safe, dir = k.index % 2 ? 1 : -1;
  switch (s.type) {
    case 'hero': {
      const { p, pose } = piece(k), a = p.W / p.H, R = room(k, { x: f.wide ? 0.35 : 0.1, power: p.shot.palette.dark ? 1.5 : 1.1, wide: f.wide ? 1.35 : 1 }), { head, rest } = masthead(x.kicker, x.title), alone = !rest;
      const mh = block(head, D, { x: sf.x - 6, y: sf.y - 8, w: sf.w + 6, h: sf.h * (alone ? 0.36 : f.wide ? 0.44 : 0.3) }, { max: f.wide ? 430 : 380, min: 84, lines: alone ? 3 : head.length > 13 ? 2 : 1 }), side = f.wide || (f.square && a < 0.95);
      const tw = side ? sf.w * (f.wide ? 0.4 : 0.46) : sf.w, tag = x.body ? block(x.body, B, { x: sf.x, y: 0, w: Math.min(tw, 720), h: 96 }, { max: 40, min: 30, lines: 2 }) : null, th0 = tag ? tag.box.h + 18 : 0, name = rest ? block(rest, I, { x: sf.x, y: 0, w: tw, h: side ? 330 : 190 }, { max: f.wide ? 116 : 104, min: 56, lines: side ? 3 : 2 }) : null, nh = name ? name.box.h : 0, y1 = bottom(sf) - th0 - nh, y2 = bottom(sf) - (tag ? tag.box.h : 0);
      const top = base(mh) - mh.size * 0.16, art: Rect = side ? { x: sf.x + tw - (f.wide ? 0 : 60), y: top, w: f.W - sf.x - tw - (f.wide ? 70 : -20), h: foot(f) - 50 - top } : { x: 40, y: top, w: f.W - 80, h: y1 - 70 - top };
      return {
        gl(t) { const on = seg(t, 0, 1.3, ease.inOutSine); R.light(lerp(0.3, 1, on), t); pose(t, lerp(0.5, 1, on)); k.aim({ box: art, foot: true, yaw: dir * lerp(0.3, 0.12, ease.outCubic(t / 3)) - dir * t * 0.02, pitch: 0.09, zoom: 0.96 + t * 0.014 }); p.sweep(seg(t, 0.35, 2.1, ease.inOutSine), 0.62, { color: th.flash, width: 0.13 }); },
        back(c, t) { beam(c, k, { x: art.x + art.w / 2, y: art.y + art.h * 0.7 }, t, 0.3 * seg(t, 0, 1.4, ease.inOutSine)); lit(c, k, mh, th.ink, t + 0.35, 1.5); },
        ink(c, t) { dust(c, k, { x: art.x + art.w / 2, y: art.y + art.h * 0.4 }, t); if (name) { c.save(); c.translate(0, y1); lit(c, k, name, th.accent, t - 0.55, 1.2); c.restore(); } if (tag) { c.save(); c.translate(0, y2); paint(c, tag, th.soft, t - 1, 'fade', { dur: 0.9 }); c.restore(); } },
      };
    }
    case 'feature': {
      const { p, pose } = piece(k), a = p.W / p.H, n = s.items.length, side = f.wide || (f.square && a < 1.15), R = room(k, { x: side ? 0.1 : -0.2, y: 0.55, power: p.shot.palette.dark ? 1.25 : 0.7 });
      const lh = side ? sf.h * Math.min(1, 0.3 * n + 0.1) : Math.min(sf.h * 0.47, n * 196), list: Rect = side ? { x: sf.x, y: sf.y + (sf.h - lh) / 2, w: sf.w * (f.wide ? 0.4 : 0.48), h: lh } : { x: sf.x, y: bottom(sf) - lh, w: sf.w, h: lh }, art: Rect = side ? { x: list.x + list.w + 50, y: sf.y - 20, w: f.W - list.x - list.w - 100, h: sf.h - 10 } : { x: 70, y: f.format === '9:16' ? 215 : 60, w: f.W - 140, h: list.y - 95 - (f.format === '9:16' ? 215 : 60) };
      const gap = list.h / n, st = Math.min(0.8, (d - 1.9) / Math.max(1, n - 1)), tw = list.w - (side ? 0 : 84), rows = s.items.map((it, i) => { const y = list.y + i * gap, h = it.sub ? gap * 0.52 : gap * 0.84, t1 = block(it.text, D, { x: list.x, y: y + gap * 0.1, w: tw, h }, { max: n === 1 ? 120 : 86, min: 42, lines: it.sub && gap < 180 ? 1 : 2 }); return { it, y, t1: t1.lines.some((l) => l.s.endsWith('…')) ? block(it.text, D, { x: list.x, y: y + gap * 0.08, w: tw, h: gap * (it.sub ? 0.62 : 0.88) }, { max: 56, min: 32, lines: 2 }) : t1, pin: it.pin && (it.photoId ?? k.shot(0).id) === k.shot(0).id ? it.pin : undefined }; }), subs = rows.map(({ it, t1, y }) => (it.sub ? block(it.sub, B, { x: list.x, y: t1.box.y + t1.box.h + 4, w: tw, h: Math.max(34, y + gap - t1.box.y - t1.box.h - 10) }, { max: 42, min: 28, lines: 1 }) : null));
      const when = (i: number) => 0.25 + i * st, cur = (t: number) => { let c = 0; while (c < n - 1 && t >= when(c + 1)) c++; return c; };
      return {
        gl(t) { R.light(1, t + 2); pose(t); k.aim({ box: art, foot: true, yaw: -dir * 0.16 + dir * t * 0.035, pitch: 0.08, zoom: 0.94 + t * 0.012 }); p.sweep(((t * 0.36 + 0.1) % 1.25) / 1.05, 0.4, { color: th.flash, width: 0.12 }); },
        back(c, t) { beam(c, k, { x: art.x + art.w * 0.5, y: art.y + art.h * 0.75 }, t + 2, 0.2); },
        ink(c, t) {
          // a follow spot: everything but the point being described falls half a stop into shadow
          const i = cur(t), pt = (j: number): Pt => (rows[j]?.pin ? k.px(p.at(rows[j].pin!)) : { x: art.x + art.w / 2, y: art.y + art.h / 2 }), m = seg(t, when(i), 0.7, ease.inOutSine), A = pt(i ? i - 1 : 0), Z = pt(i), at = { x: lerp(A.x, Z.x, m), y: lerp(A.y, Z.y, m) }, any = rows.some((r) => r.pin), Rr = Math.min(f.W, f.H) * 0.62;
          if (any) { const g = c.createRadialGradient(at.x, at.y, Rr * 0.16, at.x, at.y, Rr * 1.15); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.42 * seg(t, 0.1, 0.8, ease.inOutSine)})`); c.fillStyle = g; c.fillRect(0, 0, f.W, f.H); } dust(c, k, at, t, 0.35);
          rows.forEach((r, j) => { const l = t - when(j), on = j === i ? 1 : 1 - seg(t, when(j + 1), 0.6, ease.inOutSine); if (l <= 0) return; hair(c, k, list.x, r.y, list.w, seg(l, 0, 0.9, ease.inOutSine), 0.3 + 0.55 * on); if (r.pin) { const z = pt(j), end = list.x + list.w, pts = side ? [{ x: end, y: r.y }, { x: z.x, y: r.y }, z] : [{ x: end, y: r.y }, { x: end, y: z.y }, z]; thread(c, pts, seg(l, 0.45, 0.75, ease.inOutSine), th.accent, rgba(th.bg, 0.35), on * 0.95); glint(c, k, z, l - 0.95, on); } lit(c, k, r.t1, mix(th.soft, th.ink, on), l - 0.1, 0.8); if (subs[j]) paint(c, subs[j]!, th.accent, l - 0.35, 'fade', { dur: 0.7 }); });
        },
      };
    }
    case 'number': {
      const { p, pose } = piece(k), a = p.W / p.H, low = k.index % 2 === 0, side = f.wide || (f.square && a < 0.8), R = room(k, { x: side ? 0.3 : 0, y: 0.7, power: p.shot.palette.dark ? 1.4 : 1, wide: 1.15 });
      const lab = x.title ? block(x.title, S, { x: sf.x, y: 0, w: side ? sf.w * 0.44 : sf.w, h: 96 }, { max: 52, min: 32, lines: 2 }) : null, note = x.note ? block(x.note, B, { x: sf.x, y: 0, w: side ? sf.w * 0.4 : sf.w, h: 92 }, { max: 40, min: 28, lines: 2 }) : null, labH = lab ? lab.box.h + 30 : 0, noteH = note ? note.box.h + 26 : 0;
      const V = valueUnit(x.value ?? '', x.unit ?? '', D, I, { x: sf.x - 6, y: 0, w: side ? sf.w * 0.5 : sf.w + 6, h: f.format === '9:16' ? 470 : f.wide ? 460 : 330 }, { max: f.format === '9:16' ? 520 : 460, ratio: 0.27, valign: 'top' }), tot = labH + V.box.h + noteH;
      const y0 = side ? sf.y + (sf.h - tot) / 2 : low ? bottom(sf) - tot : sf.y, art: Rect = side ? { x: sf.x + sf.w * (f.wide ? 0.42 : 0.44), y: 50, w: f.W - 60 - sf.x - sf.w * (f.wide ? 0.42 : 0.44), h: f.H - 130 } : low ? { x: 40, y: f.format === '9:16' ? 190 : 50, w: f.W - 80, h: y0 - 50 - (f.format === '9:16' ? 190 : 50) } : { x: 40, y: y0 + labH + V.box.h - (note ? -noteH : V.box.h * 0.14), w: f.W - 80, h: foot(f) - 90 - (y0 + labH + V.box.h + noteH) };
      const words = (c: Ctx, t: number, fig: boolean) => { c.save(); c.translate(0, y0); if (fig) { c.translate(0, labH); const q = seg(t, 0.15, 1.2, ease.inOutSine); c.save(); c.globalAlpha = q; paint(c, V.v, foil(c, k, V.v.box, t), 1, 'none'); c.restore(); } else { if (lab) { paint(c, lab, th.soft, t - 0.05, 'fade', { dur: 0.8 }); hair(c, k, sf.x, lab.box.h + 12, side ? sf.w * 0.4 : sf.w, seg(t, 0.1, 1.2, ease.inOutSine), 0.6); } if (note) { c.translate(0, labH + V.box.h + 26); paint(c, note, th.soft, t - 0.75, 'fade', { dur: 0.8 }); } } c.restore(); };
      return {
        gl(t) { R.light(1, t + 1); pose(t); k.aim({ box: art, foot: true, yaw: dir * 0.2 - dir * t * 0.045, pitch: 0.07, zoom: 0.97 + t * 0.018 }); p.sweep(seg(t, 0.2, 1.7, ease.inOutSine), 0.55, { color: th.flash, width: 0.12 }); },
        back(c, t) { beam(c, k, { x: art.x + art.w / 2, y: art.y + art.h * 0.7 }, t + 3, 0.26); if (!low || side) words(c, t, true); },
        ink(c, t) { dust(c, k, { x: art.x + art.w / 2, y: art.y + art.h / 2 }, t + 4, 0.4); if (low && !side) words(c, t, true); if (V.u) { c.save(); c.translate(0, y0 + labH); lit(c, k, V.u, th.ink, t - 0.5, 1); c.restore(); } words(c, t, false); },
      };
    }
    case 'detail': case 'lifestyle': {
      const sh = k.shot(0), life = s.type === 'lifestyle', has = !!x.title, full: Rect = { x: 0, y: 0, w: f.W, h: f.H }; k.scene3.background = new T.Color(th.bg);
      // close-up: a plate hung off one edge of the page, words over its corner. Lifestyle: the whole frame.
      const plate: Rect = life || !has ? full : f.wide ? { x: f.W * 0.36, y: 0, w: f.W * 0.64, h: f.H } : { x: f.W * 0.17, y: 0, w: f.W * 0.83, h: f.format === '9:16' ? 1330 : f.H * 0.8 };
      const box: Rect = f.wide ? { x: sf.x, y: sf.y, w: sf.w * (life ? 0.52 : 0.46), h: sf.h } : { x: sf.x, y: bottom(sf) - 420, w: sf.w, h: 420 }, tb = has ? block(x.title!, life ? D : I, box, { max: f.wide ? 150 : 140, min: 56, lines: 3, valign: 'bottom' }) : null;
      return { gl() {}, ink(c, t) {
        const q = seg(t, 0, 1.1, ease.inOutSine), z = life ? 1.14 - 0.02 * t : 1.05 + t * 0.035; clip(c, plate, () => { cover(c, sh, plate, z, { x: dir * 0.01 * t, y: -0.006 * t }); if (q < 1) { const e = lerp(-0.6, 1.1, q), g = c.createLinearGradient(plate.x, 0, plate.x + plate.w, plate.h * 0.2); g.addColorStop(0, rgba(th.bg, clamp(-e * 2))); g.addColorStop(clamp(e), rgba(th.bg, e <= 0 ? 0.9 : 0)); g.addColorStop(clamp(e + 0.5), rgba(th.bg, 0.96)); g.addColorStop(1, rgba(th.bg, clamp((1.1 - e) * 1.2))); c.fillStyle = g; c.fillRect(plate.x, plate.y, plate.w, plate.h); } });
        if (!tb) return; const pad = tb.size * 0.7, top = Math.max(0, tb.box.y - pad * 3); if (f.wide) scrim(c, { x: plate.x, y: 0, w: life ? f.W * 0.75 : f.W * 0.3, h: f.H }, th.bg, life ? 0.82 : 0.9, 'right'); scrim(c, { x: 0, y: top, w: f.W, h: f.H - top }, th.bg, 1, 'up'); if (!f.wide) { c.fillStyle = rgba(th.bg, 0.42); const g = c.createLinearGradient(0, top + pad, 0, tb.box.y + tb.box.h); g.addColorStop(0, rgba(th.bg, 0)); g.addColorStop(0.4, rgba(th.bg, 0.62)); g.addColorStop(1, rgba(th.bg, 0.8)); c.fillStyle = g; c.fillRect(0, top + pad, f.W, f.H); }
        hair(c, k, sf.x, tb.box.y - 34, 150, seg(t, 0.45, 0.9, ease.inOutSine), 1); lit(c, k, tb, th.ink, t - 0.35, 1);
      } };
    }
    case 'views': {
      const n = s.photoIds.length, R = room(k, { x: 0, y: 0.6, power: 0.9, wide: 1.2 }), ps = s.photoIds.map((_, i) => piece(k, i)), pitch = Math.max(...ps.map((q) => q.p.W)) * 1.12 + 0.06; ps.forEach((q, i) => { q.p.position.x = i * pitch; });
      const named = s.items.length > 0, side = f.wide, th0 = side ? sf.h : 250, tr: Rect = side ? { x: sf.x, y: sf.y, w: sf.w * 0.34, h: sf.h } : { x: sf.x, y: bottom(sf) - th0, w: sf.w, h: th0 }, ti = x.title ? block(x.title, named ? S : I, { ...tr, h: named ? 50 : tr.h }, { max: named ? 38 : 110, min: named ? 30 : 56, lines: named ? 1 : 2, valign: side && !named ? 'middle' : 'top' }) : null, nm = s.items.map((it) => block(it.text, I, { x: tr.x, y: tr.y + (side ? 0 : 76), w: tr.w, h: side ? tr.h : th0 - 76 }, { max: 150, min: 56, lines: 2, valign: side ? 'middle' : 'top' }));
      const art: Rect = side ? { x: tr.x + tr.w + 60, y: 90, w: f.W - tr.x - tr.w - 160, h: f.H - 190 } : { x: 110, y: f.format === '9:16' ? 210 : 60, w: f.W - 220, h: tr.y - 70 - (f.format === '9:16' ? 210 : 60) }, pos = (t: number) => { const q = slot(t, d, n); return q.i + (q.i < n - 1 ? ease.inOut(clamp((q.p - 0.6) / 0.4)) : 0); };
      return {
        gl(t) { const u = pos(t), a = ps[Math.floor(u)].p, b = ps[Math.min(n - 1, Math.ceil(u))].p, m = u % 1, w = lerp(a.W, b.W, m), h = lerp(a.H, b.H, m); R.light(1, t); k.scene3.children.forEach((o) => { if (o instanceof T.SpotLight) { o.target.position.x = u * pitch; o.position.x = u * pitch - 0.8; } }); ps.forEach((q, i) => q.pose(t + i, lerp(0.16, 1, ease.inOutSine(clamp(1.25 - Math.abs(i - u) * 1.35))))); k.aim({ box: art, foot: true, w, h, cx: u * pitch, cy: h / 2, cz: 0, yaw: 0.08 * Math.sin(t * 0.7), pitch: 0.07, zoom: 0.95 }); const q = slot(t, d, n); ps.forEach((z, i) => z.p.sweep(i === q.i ? q.p * 1.1 : 0, 0.5, { color: th.flash, width: 0.12 })); },
        back(c, t) { beam(c, k, { x: art.x + art.w / 2, y: art.y + art.h * 0.8 }, t, 0.24); },
        ink(c, t) { dust(c, k, { x: art.x + art.w / 2, y: art.y + art.h / 2 }, t, 0.35); if (ti) { if (named) { paint(c, ti, th.soft, t - 0.05, 'fade', { dur: 0.7 }); if (!side) hair(c, k, tr.x, tr.y + 58, tr.w, seg(t, 0.1, 1.2, ease.inOutSine), 0.6); } else lit(c, k, ti, th.ink, t - 0.15); } if (named && nm[0]) { const q = slot(t, d, n), b = nm[Math.min(q.i, nm.length - 1)]; c.save(); if (q.i < n - 1) c.globalAlpha = 1 - seg(q.p, 0.78, 0.2, ease.inOutSine); lit(c, k, b, th.accent, q.t + (q.i ? 0.16 : 0), 0.7); c.restore(); } },
      };
    }
    default: {
      // closing card: symmetrical, quiet, everything on one axis (a column of its own in wide frames)
      const { p, pose } = piece(k), a = p.W / p.H, side = f.wide || (f.square && a < 0.75), R = room(k, { x: 0, y: 0.7, power: p.shot.palette.dark ? 1.5 : 1.15, wide: f.wide ? 1.2 : 1 }), col: Rect = side ? { x: sf.x, y: sf.y, w: sf.w * (f.wide ? 0.44 : 0.54), h: sf.h } : sf, al = 'center' as const, cx = col.x + col.w / 2; const parts: { h: number; gap: number; draw(c: Ctx, y: number, t: number): void }[] = [];
      const { head, rest } = masthead(x.kicker, x.title), tight = !side && f.H < 1500;
      if (k.logo) parts.push({ h: 72, gap: 28, draw: (c, y, t) => logo(c, k.logo, { x: cx - 150, y, w: 300, h: 72 }, seg(t, 0.1, 0.9, ease.inOutSine), 'center') });
      const nm = block(k.logo && rest ? rest : head, D, { ...col, y: 0, h: 260 }, { max: tight ? 118 : 140, min: 60, lines: head.length > 14 ? 2 : 1, align: al }); parts.push({ h: nm.box.h, gap: rest && !k.logo ? 0 : 20, draw: (c, _y, t) => lit(c, k, nm, th.ink, t - 0.1, 1.2) }); if (rest && !k.logo) { const r2 = block(rest, I, { ...col, y: 0, h: 170 }, { max: tight ? 72 : 84, min: 48, lines: 2, align: al }); parts.push({ h: r2.box.h, gap: 26, draw: (c, _y, t) => lit(c, k, r2, th.accent, t - 0.35, 1.1) }); }
      if (x.price) { let z = tight ? 84 : 108; const wide = () => widthOf(x.price!, D, z) + (x.was ? widthOf(x.was, B, z * 0.66) + 34 : 0); while (z > 30 && wide() > col.w) z -= 2; const w1 = widthOf(x.price, D, z), wz = z * 0.66, w2 = x.was ? widthOf(x.was, B, wz) + 34 : 0, pb = block(x.price, D, { x: cx - (w1 + w2) / 2, y: 0, w: w1 + 8, h: z * 1.1 }, { max: z, min: 24, lines: 1 }); parts.push({ h: z, gap: 24, draw: (c, _y, t) => { paint(c, pb, th.ink, t - 0.7, 'fade', { dur: 0.9 }); was(c, x.was, B, cx - (w1 + w2) / 2 + w1 + 34, pb.lines[0].y, wz, th.soft, t - 0.9); } }); }
      if (x.note) { const o = block(x.note, B, { ...col, y: 0, h: 92 }, { max: 36, min: 30, lines: 2, align: al }); parts.push({ h: o.box.h, gap: 32, draw: (c, _y, t) => paint(c, o, th.soft, t - 0.85, 'fade', { dur: 0.9 }) }); }
      if (x.cta) parts.push({ h: 98, gap: 22, draw: (c, _y, t) => { button(c, x.cta!, cx, 0, t - 0.95, { face: S, fill: th.accent, ink: th.onAccent, size: 44, pad: { x: 58, y: 27 }, arrow: false }, { align: 'center', maxW: col.w, anim: 'fade' }); } }); if (x.url) { const u = block(x.url, B, { ...col, y: 0, h: 46 }, { max: 34, min: 28, lines: 1, align: al }); parts.push({ h: u.box.h, gap: 0, draw: (c, _y, t) => paint(c, u, th.soft, t - 1.2, 'fade', { dur: 0.8 }) }); }
      const tot = parts.reduce((q, r, i) => q + r.h + (i < parts.length - 1 ? r.gap : 0), 0), y0 = side ? col.y + (col.h - tot) / 2 : bottom(col) - tot, top = f.format === '9:16' ? 200 : 48, art: Rect = side ? { x: col.x + col.w + 40, y: 60, w: f.W - col.x - col.w - 100, h: f.H - 170 } : { x: 90, y: top, w: f.W - 180, h: y0 - 46 - top };
      return {
        gl(t) { const on = seg(t, 0, 1.2, ease.inOutSine); R.light(lerp(0.55, 1, on), t); pose(t, lerp(0.7, 1, on)); k.aim({ box: art, foot: true, yaw: lerp(-0.26, -0.04, ease.outCubic(t / 3.2)) + t * 0.01, pitch: 0.08, zoom: 0.95 + t * 0.008 }); p.sweep(seg(t, 0.8, 2.1, ease.inOutSine), 0.62, { color: th.flash, width: 0.13 }); },
        back(c, t) { beam(c, k, { x: art.x + art.w / 2, y: art.y + art.h * 0.75 }, t + 1, 0.28); },
        ink(c, t) { dust(c, k, { x: art.x + art.w / 2, y: art.y + art.h / 2 }, t, 0.45); let y = y0; for (const q of parts) { c.save(); c.translate(0, y); q.draw(c, y, t); c.restore(); y += q.h + q.gap; } },
      };
    }
  }
}

// ---- how one scene gives way to the next ------------------------------------
const pic = (c: Ctx, im: CanvasImageSource, f: Frame, z = 1) => { c.save(); c.translate(f.W / 2, f.H / 2); c.scale(z, z); c.drawImage(im, -f.W / 2, -f.H / 2, f.W, f.H); c.restore(); };
/** Lights down, lights up. */
const dark = (dur = 0.9, col = '#000000'): Trans => ({ dur, draw(c, a, b, p, f) { const h = p < 0.5; pic(c, h ? a : b, f, h ? 1 + p * 0.03 : 1.03 - 0.03 * p); const q = 1 - ease.inOutSine(Math.abs(p - 0.5) * 2); c.fillStyle = rgba(col, q); c.fillRect(0, 0, f.W, f.H); } });
/** A curtain of shadow is drawn across, and the next scene is behind it. */
const curtain = (dir: 1 | -1, col: string, dur = 1): Trans => ({ dur, draw(c, a, b, p, f) {
  const e = ease.inOut(p), soft = 0.42, x = lerp(-soft - 0.35, 1 + soft + 0.35, e), X = (v: number) => (dir > 0 ? v : 1 - v) * f.W; c.save(); pic(c, a, f); c.save(); c.beginPath(); const m = X(x); if (dir > 0) c.rect(0, 0, Math.max(0, m), f.H); else c.rect(m, 0, f.W - m, f.H); c.clip(); pic(c, b, f); c.restore();
  const g = c.createLinearGradient(X(x - soft), 0, X(x + soft), 0); for (let i = 0; i <= 10; i++) { const u = i / 10; g.addColorStop(u, rgba(col, clamp(1.35 * Math.sin(Math.PI * u) ** 1.3))); } c.fillStyle = g; c.fillRect(0, 0, f.W, f.H); c.restore(); } });
/** Warm light catches the lens while one picture melts into the other. */
const leak = (col: string, flash: string, dir: 1 | -1, dur = 1): Trans => ({ dur, draw(c, a, b, p, f) { pic(c, a, f, 1 + p * 0.03); c.globalAlpha = ease.inOutSine(clamp((p - 0.2) / 0.6)); pic(c, b, f, 1.03 - 0.03 * p); c.globalAlpha = 1; const q = Math.sin(Math.PI * p) ** 1.5; c.save(); c.globalCompositeOperation = 'screen'; for (const [u, v, r, s, z] of [[0.1, 0.25, 0.75, 0.55, col], [0.3, 0.7, 0.5, 0.35, col], [0.02, 0.45, 0.32, 0.5, flash]] as const) { const x = (dir > 0 ? u + p * 0.7 : 1 - u - p * 0.7) * f.W, y = v * f.H, R = r * Math.max(f.W, f.H), g = c.createRadialGradient(x, y, 0, x, y, R); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, rgba(z, s * q * (1 - i / 6) ** 2.2)); c.fillStyle = g; c.fillRect(0, 0, f.W, f.H); } c.restore(); } });

export const salon: Direction = {
  ...DIRS.salon, faces: [D, I, B, S], grain: 0.07, vignette: 0.42, scene,
  theme(p, look) {
    const [L0, C0, H0] = toLch(look.primary ?? p.vivid), neutral = !look.primary && p.neutral;
    // brass, ochre and tan sit on bottle green; reds and woods on oxblood; everything else on a deep version of its own hue
    const H = neutral ? (p.light ? 18 : p.dark ? 262 : 165) : look.primary ? H0 : H0 > 62 && H0 < 118 ? 168 : H0 > 330 || H0 <= 62 ? 22 : H0, C = neutral ? (p.dark ? 0.03 : 0.07) : look.primary ? Math.min(0.1, C0) : Math.min(0.085, 0.045 + C0 * 0.25), warm = neutral || H0 < 125 || H0 > 320;
    const bg = lch(0.15, C * 0.42, H), cloth = lch(p.dark ? 0.4 : 0.36, C, H), floor = lch(0.3, C * 0.45, H), ink = lch(0.955, 0.014, 85), metal = look.accent ? apart(look.accent, cloth, 4.6) : apart(warm ? lch(0.83, 0.085, 84) : lch(0.87, 0.022, H), cloth, 4.6);
    void L0; void contrast; return { bg, bg2: cloth, cloth, floor, shade: lch(0.3, C * 0.5, H), ink, soft: mix(ink, cloth, 0.2), accent: metal, accent2: mix(metal, '#ffffff', 0.12), onAccent: inkOn(metal, bg), lamp: warm ? '#ffe9c8' : '#eef1ff', flash: warm ? '#fff6e2' : '#ffffff' };
  },
  transition: (i, a, b, th) => (b.type === 'offer' ? dark(0.6, '#000000') : b.type === 'detail' || b.type === 'lifestyle' || a.type === 'lifestyle' ? leak(th.accent, th.flash, i % 2 ? 1 : -1, 0.95) : i % 3 === 2 ? Tr.dissolve(0.8) : curtain(i % 2 ? 1 : -1, '#000000', 1)),
};
void inset;
