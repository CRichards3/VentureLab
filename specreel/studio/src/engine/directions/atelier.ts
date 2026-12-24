import * as T from 'three';
import { inkOn, mix, rgba } from '../color';
import { ease, lerp, seg, spring } from '../easing';
import type { Direction, Kit, Runner, Theme } from '../kit';
import { inset, split } from '../layout';
import { apart, lch, toLch } from '../palette';
import { drift } from '../rng';
import { block, paint, rule, type Ctx, type Face } from '../type';
import { DIRS } from './meta';
import { button, clip, cover, logo, slot, Tr, valueUnit, was } from './parts';

const D: Face = { family: 'Instrument Sans', weight: 500, track: -0.035, lead: 0.98 }, B: Face = { family: 'Instrument Sans', weight: 400, track: -0.01, lead: 1.24 }, M: Face = { family: 'Instrument Sans', weight: 600, track: -0.01, lead: 1.15 };

/** Paper backdrop, low plinth, a window's light sliding across the wall. */
function room(k: Kit, o: { plinth?: boolean; w?: number; relief?: number } = {}) {
  const { th } = k; k.cyc(th.bg); k.light({ key: 0.34, from: [-3, 4.6, 3], sky: '#ffffff', ground: th.bg, soft: 8 }); const g = k.gobo(k.s.variant === 2 ? 'leaves' : k.s.variant === 1 ? 'blinds' : 'window', { from: [-3.4, 3.2, 3.6], to: [0.5, 0.75, -1.4], power: 0.2, color: '#fff6e8', angle: 0.46 });
  const h = o.plinth === false ? 0 : 0.14, p = k.product(k.shot(0), { env: th.bg, floor: th.bg2, shadowColor: mix(th.bg2, '#000000', 0.62), shadow: 0.36, cast: { x: 0.5, z: -0.3 }, relief: o.relief ?? 0.5 }); if (h) { const W = Math.max(o.w ?? p.W * 1.36, 0.8), box = k.s.variant === 1; const m = k.mesh(box ? new T.BoxGeometry(W, h, 0.95) : new T.CylinderGeometry(W / 2, W / 2, h, 96), th.plinth); k.add(m, 0, h / 2, 0); p.position.y = h + 0.001; }
  return { p, sway: (t: number) => { g.target.position.x = 0.5 + 0.1 * drift(t * 0.35, 3) + t * 0.035; } };
}
/** The same small number beside the words and on the product, so no line has to cross the type. */
function marker(c: Ctx, n: number, at: { x: number; y: number }, t: number, th: Theme, ring = false) { if (t <= 0) return; const s = spring(t, 2.6, 0.7), R = 24; c.save(); c.translate(at.x, at.y); c.scale(s, s); if (ring) { c.beginPath(); c.arc(0, 0, R + 9, 0, 7); c.fillStyle = rgba(th.bg, 0.55); c.fill(); } c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = th.accent; c.fill(); const b = block(String(n), M, { x: -R, y: -R, w: 2 * R, h: 2 * R }, { max: 28, lines: 1, align: 'center', valign: 'middle' }); paint(c, b, th.onAccent, 1, 'none'); c.restore(); }

function scene(k: Kit): Runner {
  const { s, f, th, d } = k, x = s.text;
  switch (s.type) {
    case 'hero': {
      const { p, sway } = room(k), sp = split(f, 0.3, p.W / p.H), r = sp.text; const kick = x.kicker && x.kicker !== x.title ? block(x.kicker, M, { ...r, h: 50 }, { max: 34, lines: 1 }) : null, y0 = r.y + (kick ? 66 : 0), t1 = block(x.title!, D, { x: r.x, y: y0, w: r.w, h: r.h - (kick ? 66 : 0) - (x.body ? 110 : 0) }, { max: f.wide ? 150 : 168, min: 52, lines: 3 }), t2 = x.body ? block(x.body, B, { x: r.x, y: t1.box.y + t1.box.h + 30, w: Math.min(r.w, 760), h: 104 }, { max: 42, min: 28, lines: 2 }) : null;
      const dy = sp.stacked ? 0 : (r.h - ((t2 ?? t1).box.y + (t2 ?? t1).box.h - r.y)) / 2;
      return { gl(t) { sway(t); const e = ease.outQuint(t / 1.6); k.aim({ box: inset(sp.art, 40, 30), foot: true, yaw: lerp(-0.42, -0.1, e) + t * 0.022, pitch: 0.13, zoom: lerp(0.84, 0.94, e) + t * 0.012 }); p.sweep(seg(t, 0.5, 1.5, ease.inOutSine), 0.4); }, ink(c, t) { c.save(); c.translate(0, dy); if (kick) paint(c, kick, th.accent, t - 0.15, 'rise'); paint(c, t1, th.ink, t - 0.22, 'rise', { dur: 1, stagger: 0.1 }); if (t2) paint(c, t2, th.soft, t - 0.6, 'fade'); c.restore(); } };
    }
    case 'feature': {
      const pins = s.items.some((i) => i.pin), { p, sway } = room(k), sp = split(f, 0.4, p.W / p.H), r = sp.text, n = s.items.length, gap = r.h / n, st = Math.min(0.42, (d - 1.1) / n); const bl = s.items.map((it, i) => { const y = r.y + i * gap; const ix = pins && it.pin ? 72 : 0, a = block(it.text, D, { x: r.x + ix, y: y + 24, w: r.w - ix, h: gap * (it.sub ? 0.52 : 0.76) }, { max: 72, min: 34, lines: 2 }); return { it, y, a, b: it.sub ? block(it.sub, B, { x: r.x + ix, y: a.box.y + a.box.h + 8, w: r.w - ix, h: gap * 0.3 }, { max: 34, min: 26, lines: 2 }) : null }; });
      return { gl(t) { sway(t + 1); k.aim({ box: inset(sp.art, 50, 30), foot: true, yaw: 0.16 - t * 0.03, pitch: 0.12, zoom: 0.92 + t * 0.012 }); }, ink(c, t) { bl.forEach((q, i) => { const l = t - 0.15 - i * st; rule(c, r.x, q.y, r.w, seg(l, 0, 0.9), rgba(th.ink, 0.28), 2.5); paint(c, q.a, th.ink, l - 0.08, 'rise', { dur: 0.85 }); if (q.b) paint(c, q.b, th.soft, l - 0.25, 'fade'); if (pins && q.it.pin) { marker(c, i + 1, { x: r.x + 24, y: q.a.lines[0].y - q.a.size * 0.35 }, l - 0.05, th); marker(c, i + 1, k.px(p.at(q.it.pin)), l - 0.3, th, true); } }); } };
    }
    case 'number': {
      const { p, sway } = room(k), sp = split(f, 0.44, p.W / p.H), r = sp.text; const lab = block(x.title ?? '', M, { x: r.x, y: r.y, w: r.w, h: 90 }, { max: 44, min: 28, lines: 2 }), V = valueUnit(x.value ?? '', x.unit ?? '', D, D, { x: r.x, y: r.y + lab.box.h + 34, w: r.w, h: r.h - lab.box.h - 34 - (x.note ? 70 : 0) }, { max: f.wide ? 380 : 430, ratio: 0.3, valign: 'top' }), note = x.note ? block(x.note, B, { x: r.x, y: V.box.y + V.box.h + 32, w: r.w, h: 90 }, { max: 34, min: 25, lines: 2 }) : null;
      return { gl(t) { sway(t + 2); k.aim({ box: inset(sp.art, 40, 20), foot: true, yaw: -0.2 + t * 0.035, pitch: 0.1, zoom: 0.96 + t * 0.012 }); p.sweep(seg(t, 0.4, 1.3, ease.inOutSine), 0.35); }, back(c, t) { paint(c, V.v, th.ink, t - 0.15, 'rise', { dur: 1.1 }); }, ink(c, t) { paint(c, lab, th.accent, t - 0.1, 'rise'); if (V.u) paint(c, V.u, th.ink, t - 0.45, 'rise'); if (note) paint(c, note, th.soft, t - 0.6, 'fade'); } };
    }
    case 'detail': case 'lifestyle': {
      const sh = k.shot(0), life = s.type === 'lifestyle', has = !!x.title, m = f.wide ? 0 : f.format === '9:16' ? 0 : 0, sp = split(f, 0.2, 1, true); const art = has ? (f.wide ? { x: 0, y: 0, w: f.W * 0.6, h: f.H } : { x: m, y: 0, w: f.W - 2 * m, h: f.format === '9:16' ? 1210 : f.H * 0.74 }) : { x: 0, y: 0, w: f.W, h: f.H }; const tr = f.wide ? { x: f.W * 0.6 + 76, y: 0, w: f.W * 0.4 - 76 - 104, h: f.H } : { x: sp.text.x, y: art.h + 46, w: sp.text.w, h: Math.min(250, f.safe.y + f.safe.h - art.h - 20) }; const tb = has ? block(x.title!, D, tr, { max: 118, min: 38, lines: 3, valign: f.wide ? 'middle' : 'top' }) : null;
      return { gl() { k.scene3.background ??= new T.Color(th.bg); }, ink(c, t) { const e = ease.panel(seg(t, 0, 0.9, (v) => v)); clip(c, { x: art.x, y: art.y, w: art.w, h: art.h * (0.3 + 0.7 * e) }, () => cover(c, sh, art, 1.16 - t * (life ? 0.022 : 0.03), { x: (life ? 0.012 : -0.02) * t, y: 0 })); if (tb) paint(c, tb, th.ink, t - 0.35, 'rise', { dur: 0.95 }); } };
    }
    case 'views': {
      const n = s.photoIds.length, gapX = 2.1; k.cyc(th.bg); k.light({ key: 0.34, from: [-3, 4.6, 3], ground: th.bg, reach: 8, soft: 8 }); const ps = s.photoIds.map((_, i) => { const p = k.product(k.shot(i), { env: th.bg, floor: th.bg2, shadowColor: mix(th.bg2, '#000000', 0.62), shadow: 0.36, cast: { x: 0.5, z: -0.3 } }); p.position.x = i * gapX; return p; }); const sp = split(f, 0.22, 1), r = sp.text, named = s.items.length > 0, ti = x.title ? block(x.title, named ? M : D, { ...r, h: named ? 60 : r.h }, { max: named ? 44 : 96, min: 30, lines: named ? 1 : 2 }) : null, nm = s.items.map((it) => block(it.text, D, { x: r.x, y: r.y + 74, w: r.w, h: 150 }, { max: 128, min: 48, lines: 1 }));
      return { gl(t) { const q = slot(t, d, n), g = (i: number) => ps[Math.min(n - 1, i)], pos = q.i + (q.i < n - 1 ? ease.panel(Math.max(0, (q.p - 0.62) / 0.38)) : 0), a = g(Math.floor(pos)), b = g(Math.ceil(pos)), m = pos % 1; k.aim({ box: inset(sp.art, 60, 30), foot: true, w: lerp(a.W, b.W, m), h: lerp(a.H, b.H, m), cx: pos * gapX, cy: lerp(a.H, b.H, m) / 2, yaw: 0.05 + 0.1 * Math.sin(t), pitch: 0.1, zoom: 0.95 }); }, ink(c, t) { if (ti) paint(c, ti, named ? th.accent : th.ink, t - 0.15, 'rise'); if (named) { const q = slot(t, d, n); c.save(); if (q.i < n - 1) c.globalAlpha = 1 - seg(q.p, 0.72, 0.18, ease.linear); paint(c, nm[q.i], th.ink, q.t - (q.i ? -0.02 : 0.2), 'rise'); c.restore(); } } };
    }
    default: {
      const { p, sway } = room(k), sp = split(f, 0.44, p.W / p.H), r = sp.text; let y = r.y; const lg = k.logo ? { x: r.x, y, w: 260, h: 76 } : null; if (lg) y += 104; const name = block(x.title || x.kicker || '', M, { x: r.x, y, w: r.w, h: 110 }, { max: 52, min: 30, lines: 2 }); y += name.box.h + 20; const pr = x.price ? block(x.price, D, { x: r.x, y, w: r.w * (x.was ? 0.66 : 1), h: 230 }, { max: 230, min: 70, lines: 1 }) : null; if (pr) y += pr.box.h + 16; const off = x.note ? block(x.note, B, { x: r.x, y, w: r.w, h: 90 }, { max: 38, min: 27, lines: 2 }) : null; if (off) y += off.box.h + 34; else y += 14; const ur = x.url ? block(x.url, B, { x: r.x, y: y + 118, w: r.w, h: 44 }, { max: 32, min: 22, lines: 1 }) : null, end = ur ? ur.box.y + ur.box.h : y + 100, dy = sp.stacked ? 0 : (r.h - (end - r.y)) / 2;
      return { gl(t) { sway(t); const e = ease.outQuint(t / 1.4); k.aim({ box: inset(sp.art, 40, 20), foot: true, yaw: lerp(0.3, 0.06, e) - t * 0.012, pitch: 0.12, zoom: lerp(0.86, 0.94, e) + t * 0.008 }); p.sweep(seg(t, 0.9, 1.5, ease.inOutSine), 0.42); }, ink(c, t) { c.save(); c.translate(0, dy); if (lg) logo(c, k.logo, lg, seg(t, 0.1, 0.5)); paint(c, name, th.ink, t - 0.15, 'rise'); if (pr) { paint(c, pr, th.ink, t - 0.28, 'rise', { dur: 0.95 }); was(c, x.was, B, pr.box.x + pr.box.w + 28, pr.lines[0].y, 56, th.soft, t - 0.7); } if (off) paint(c, off, th.soft, t - 0.55, 'fade'); if (x.cta) button(c, x.cta, r.x, y, t - 0.75, { face: M, fill: th.accent, ink: th.onAccent, size: 40, radius: 4 }, { maxW: r.w }); if (ur) paint(c, ur, th.ink, t - 1, 'fade'); c.restore(); } };
    }
  }
}
export const atelier: Direction = {
  ...DIRS.atelier, faces: [D, B, M], grain: 0.05, vignette: 0.1, scene,
  theme(p, look) { const [L0, C0, H0] = toLch(look.primary ?? p.vivid), neutral = !look.primary && p.neutral, H = neutral ? (p.light ? 235 : 62) : H0, C = neutral ? (p.light ? 0.05 : 0.042) : Math.min(0.045, 0.012 + C0 * 0.22); const L = look.primary ? Math.max(0.6, Math.min(0.92, L0)) : p.light ? 0.77 : p.dark ? 0.86 : 0.86, bg = look.primary && L0 > 0.55 ? look.primary : lch(L, C, H), ink = lch(0.2, 0.025, H), accent = apart(look.accent ?? (neutral ? '#9a3b1f' : lch(0.44, Math.max(0.09, C0), H0)), bg, 4.6); return { bg, bg2: mix(bg, '#000000', 0.08), plinth: mix(bg, '#ffffff', 0.28), ink, soft: mix(ink, bg, 0.24), accent, onAccent: inkOn(accent, '#ffffff') }; },
  transition: (i, _a, b) => (b.type === 'detail' || b.type === 'lifestyle' ? Tr.sheet('up', 0.8) : i % 2 ? Tr.dissolve(0.55) : Tr.sheet('left', 0.8)),
};
