import { clamp, ease, seg, spring } from '../easing';
import { FONTS, caps, type FontKit } from '../fonts';
import { inkOn, lum, mix, readable, rgba, contrast } from '../color';
import { fitText, fontCss, type FontSpec, type Measure } from '../text';
import { H, W, type Box, type Line, type Project, type Pt, type Scene } from '../types';

export type Ctx = CanvasRenderingContext2D;
/** A photo decoded once and measured once. Everything drawn from it is the seller's own pixels. */
export interface Asset {
  id: string; img: CanvasImageSource; w: number; h: number; cutout: boolean;
  /** opaque bounds in px */ trim: Box;
  /** x extent of the part touching the floor, px */ foot: { x0: number; x1: number };
  avg: string; focal: Pt; pins: Record<string, Pt>;
  tint(color: string): CanvasImageSource; reflection(): CanvasImageSource | null;
}
export type Assets = Record<string, Asset>;
export interface Rec { lineId: string; part: string; text: string; box: Box; size: number; color: string; on: string; contrast: number; shown: number; fits: boolean }

export interface Pal { g: string; a: string; ink: string; inkA: string; light: string; dark: string; inkL: string; inkD: string; soft: string; rule: string; accInk: string; isDark: boolean }
export function palette(p: Project): Pal {
  const g = p.brand.ground, a = p.brand.accent; const isDark = lum(g) < 0.22;
  const light = isDark ? mix('#ffffff', g, 0.05) : lum(g) > 0.75 ? '#ffffff' : mix('#ffffff', g, 0.08); const dark = isDark ? mix(g, '#000000', 0.35) : mix('#101214', g, 0.08);
  const ink = inkOn(g, p.brand.ink);
  return { g, a, ink, inkA: inkOn(a, contrast(a, p.brand.ink) >= 4.5 ? p.brand.ink : undefined), light, dark, inkL: '#121416', inkD: '#ffffff', soft: mix(g, ink, 0.09), rule: mix(g, ink, 0.24), accInk: readable(a, g, 4.5), isDark };
}

export interface TextOpts {
  line: Line; part?: 'text' | 'sub'; str?: string; x: number; y: number; maxW: number; maxH: number; max: number; min?: number; lines?: number; leading?: number;
  color: string; on: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; face?: 'display' | 'light' | 'body'; caps?: boolean;
  how?: 'mask' | 'chars' | 'words' | 'slam' | 'none'; at?: number; dur?: number; stagger?: number; out?: number; outDur?: number;
}
export interface ProductOpts { cx: number; base: number; h: number; maxW?: number; rot?: number; alpha?: number; shadow?: 'floor' | 'hard' | 'reflect' | 'none'; light?: number; shadowColor?: string; hard?: number; photo?: string }
export interface Placement { box: Box; map: (p: Pt) => Pt; scale: number; asset: Asset | null }

export class Stage {
  ctx: Ctx; t = 0; d = 1; p: Project; scene!: Scene; pal: Pal; font: FontKit; assets: Assets; measure: Measure; rec: Rec[] | null; /** fades words out ahead of the picture during a dissolve */ textAlpha = 1;
  constructor(ctx: Ctx, p: Project, assets: Assets, rec: Rec[] | null = null) {
    this.ctx = ctx; this.p = p; this.assets = assets; this.pal = palette(p); this.font = FONTS[p.brand.font]; this.rec = rec;
    this.measure = (s, f) => { ctx.font = fontCss(f); return ctx.measureText(s).width + s.length * (f.tracking ?? 0) * f.size; };
  }
  enter(scene: Scene, t: number) { this.scene = scene; this.t = t; this.d = scene.duration; }
  line(slot: string) { return this.scene.lines.find((l) => l.slot === slot && (l.text.trim() || l.sub?.trim())); }
  linesOf(prefix: string) { return this.scene.lines.filter((l) => l.slot.startsWith(prefix) && (l.text.trim() || l.sub?.trim())); }
  s(at: number, dur: number, e = ease.swift) { return seg(this.t, at, dur, e); }
  sp(at: number, f = 2.3, z = 0.6) { return spring(this.t - at, f, z); }
  asset(id?: string): Asset | null { return (id && this.assets[id]) || null; }
  hero(): Asset | null { return this.asset(this.scene.photoIds[0]) ?? this.asset(this.p.photos.find((x) => x.role === 'hero')?.id) ?? null; }
  aspect(a: Asset | null) { if (!a) return 0.7; if (a.cutout) return a.trim.w / a.trim.h; return clamp(a.w / a.h, 0.7, 1.25); }

  rect(x: number, y: number, w: number, h: number, c: string) { this.ctx.fillStyle = c; this.ctx.fillRect(x, y, w, h); }
  poly(pts: number[][], c: string) { const x = this.ctx; x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0]!, p[1]!) : x.moveTo(p[0]!, p[1]!))); x.closePath(); x.fill(); }
  stroke(pts: Pt[], c: string, w: number, k = 1) {
    if (k <= 0 || pts.length < 2) return; const x = this.ctx; let L = 0; const seglen = pts.slice(1).map((p, i) => { const l = Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y); L += l; return l; });
    let left = L * Math.min(1, k); x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 0; i < seglen.length && left > 0; i++) { const f = Math.min(1, left / (seglen[i]! || 1)); x.lineTo(pts[i]!.x + (pts[i + 1]!.x - pts[i]!.x) * f, pts[i]!.y + (pts[i + 1]!.y - pts[i]!.y) * f); left -= seglen[i]!; }
    x.stroke();
  }
  dot(p: Pt, r: number, c: string) { if (r <= 0) return; const x = this.ctx; x.fillStyle = c; x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.fill(); }
  ring(p: Pt, r: number, c: string, w: number, a = 1) { if (r <= 0 || a <= 0) return; const x = this.ctx; x.save(); x.globalAlpha *= a; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.stroke(); x.restore(); }
  pool(cx: number, cy: number, rx: number, ry: number, c: string, a: number) {
    if (a <= 0 || rx <= 0 || ry <= 0) return; const x = this.ctx; x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (let i = 0; i <= 8; i++) { const q = i / 8; g.addColorStop(q, rgba(c, a * Math.pow(1 - q, 2.2))); } x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  scrim(y0: number, y1: number, c: string, a0: number, a1: number) { const g = this.ctx.createLinearGradient(0, y0, 0, y1); for (let i = 0; i <= 6; i++) { const q = i / 6; g.addColorStop(q, rgba(c, a0 + (a1 - a0) * ease.inOutSine(q))); } this.ctx.fillStyle = g; this.ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }

  /** Fits, reveals and records one piece of a line. The only way text gets on screen. */
  text(o: TextOpts): Box {
    const raw = (o.str ?? (o.part === 'sub' ? o.line.sub : o.line.text) ?? '').trim(); const none: Box = { x: o.x, y: o.y, w: 0, h: 0 };
    if (!raw) return none;
    const k = this.font, face = o.face ?? 'display'; const str = (o.caps ?? (face !== 'body' && k.caps)) ? caps(raw) : raw;
    const spec: Omit<FontSpec, 'size'> = { family: face === 'body' ? k.body : k.display, weight: face === 'display' ? k.dw : face === 'light' ? k.light : k.bw, tracking: face === 'body' ? 0 : k.track };
    const f = fitText(str, spec, { maxW: o.maxW, maxH: o.maxH, max: o.max, min: o.min ?? 40, lines: o.lines ?? 2, leading: o.leading ?? (face === 'body' ? 1.16 : 0.98) }, this.measure);
    const top = o.valign === 'middle' ? o.y + (o.maxH - f.height) / 2 : o.valign === 'bottom' ? o.y + o.maxH - f.height : o.y;
    const al = o.align ?? 'left'; const lx = (w: number) => (al === 'left' ? o.x : al === 'center' ? o.x + (o.maxW - w) / 2 : o.x + o.maxW - w);
    const at = o.at ?? 0, dur = o.dur ?? 0.6, st = o.stagger ?? 0.07; const gone = o.out === undefined ? 0 : seg(this.t, o.out, o.outDur ?? 0.22, ease.inCubic);
    const box: Box = { x: lx(f.width), y: top, w: f.width, h: f.height };
    const how = o.how ?? 'mask'; const shown = how === 'none' ? 1 : clamp((this.t - at) / dur) * (1 - gone);
    if (this.rec && shown > 0) this.rec.push({ lineId: o.line.id, part: o.part ?? 'text', text: str, box, size: f.size, color: o.color, on: o.on, contrast: contrast(o.color, o.on), shown, fits: f.fits });
    if (shown <= 0) return box;
    const x = this.ctx; x.save(); x.fillStyle = o.color; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = fontCss({ ...spec, size: f.size }); x.globalAlpha *= (1 - gone) * this.textAlpha;
    if (gone > 0) x.translate(0, -26 * gone);
    let n = 0;
    f.lines.forEach((ln, i) => {
      const w = this.measure(ln, { ...spec, size: f.size }); x.font = fontCss({ ...spec, size: f.size });
      const X = lx(w), T = top + i * f.lineHeight, B = T + f.lineHeight / 2 + (f.size * k.cap) / 2;
      if (how === 'mask') {
        const q = seg(this.t, at + i * st, dur, ease.swift); if (q <= 0) return; x.save(); x.beginPath(); x.rect(X - 20, T - f.size * 0.12, w + 60, f.lineHeight + f.size * 0.24); x.clip(); this.glyphs(ln, X, B + (1 - q) * f.lineHeight * 1.2, spec, f.size); x.restore();
      } else if (how === 'chars') {
        x.save(); x.beginPath(); x.rect(X - 40, T - f.size * 0.1, w + 80, f.lineHeight + f.size * 0.2); x.clip();
        for (let c = 0; c < ln.length; c++, n++) { const q = seg(this.t, at + n * st, dur, ease.swift); if (q <= 0) continue; const cx = X + this.measure(ln.slice(0, c + 1), { ...spec, size: f.size }) - this.measure(ln[c]!, { ...spec, size: f.size }); x.font = fontCss({ ...spec, size: f.size }); x.fillText(ln[c]!, cx, B + (1 - q) * f.lineHeight * 1.25); }
        x.restore();
      } else if (how === 'slam') {
        const q = spring(this.t - at - i * st, 2.7, 0.62); const a = seg(this.t, at + i * st, 0.09, ease.linear); if (a <= 0) return; const z = 1.5 - 0.5 * q; const cy = B - (f.size * k.cap) / 2, cx = al === 'left' ? X : X + w / 2;
        x.save(); x.globalAlpha *= a; x.translate(cx, cy); x.scale(z, z); x.translate(-cx, -cy); this.glyphs(ln, X, B, spec, f.size); x.restore();
      } else if (how === 'words') {
        let wx = X; for (const word of ln.split(' ')) { const q = seg(this.t, at + n * st, dur, ease.outCubic); n++; const ww = this.measure(word + ' ', { ...spec, size: f.size }); x.font = fontCss({ ...spec, size: f.size }); if (q > 0) { x.save(); x.globalAlpha *= q; this.glyphs(word, wx, B + (1 - q) * f.size * 0.32, spec, f.size); x.restore(); } wx += ww; }
      } else this.glyphs(ln, X, B, spec, f.size);
    });
    x.restore(); return box;
  }
  private glyphs(s: string, X: number, B: number, spec: Omit<FontSpec, 'size'>, size: number) {
    const x = this.ctx; const tr = (spec.tracking ?? 0) * size; if ('letterSpacing' in x) { (x as Ctx & { letterSpacing: string }).letterSpacing = `${tr}px`; x.fillText(s, X, B); (x as Ctx & { letterSpacing: string }).letterSpacing = '0px'; return; }
    let cx = X; for (const c of s) { (x as Ctx).fillText(c, cx, B); cx += (x as Ctx).measureText(c).width + tr; }
  }
  /** What size/height a text would take, without drawing it. */
  fit(str: string, face: 'display' | 'light' | 'body', maxW: number, maxH: number, max: number, min = 40, lines = 2, useCaps?: boolean) {
    const k = this.font; const spec = { family: face === 'body' ? k.body : k.display, weight: face === 'display' ? k.dw : face === 'light' ? k.light : k.bw, tracking: face === 'body' ? 0 : k.track };
    return fitText((useCaps ?? (face !== 'body' && k.caps)) ? caps(str) : str, spec, { maxW, maxH, max, min, lines, leading: face === 'body' ? 1.16 : 0.98 }, this.measure);
  }

  /** Draws the seller's photo standing on `base`. Cut-outs stand on their own pixels; other photos are set as a print. */
  product(a: Asset | null, o: ProductOpts): Placement {
    const asp = this.aspect(a); let h = o.h; if (o.maxW && h * asp > o.maxW) h = o.maxW / asp; const w = h * asp; const rot = o.rot ?? 0;
    const box = { x: o.cx - w / 2, y: o.base - h, w, h }; const cs = Math.cos(rot), sn = Math.sin(rot); const py = o.base - h / 2;
    const turn = (x: number, y: number): Pt => ({ x: o.cx + (x - o.cx) * cs - (y - py) * sn, y: py + (x - o.cx) * sn + (y - py) * cs });
    if (!a) { const x = this.ctx; x.save(); x.globalAlpha *= 0.25; x.strokeStyle = this.pal.ink; x.setLineDash?.([18, 14]); x.lineWidth = 4; x.strokeRect(box.x, box.y, w, h); x.restore(); return { box, map: (p) => ({ x: box.x + p.x * w, y: box.y + p.y * h }), scale: 1, asset: null }; }
    const x = this.ctx; x.save(); x.globalAlpha *= o.alpha ?? 1; const lit = o.light ?? 1;
    if (a.cutout) {
      const s = h / a.trim.h; const ox = box.x - a.trim.x * s, oy = box.y - a.trim.y * s; const sh = o.shadow ?? 'floor';
      if (sh === 'floor' || sh === 'reflect') {
        const fx0 = ox + a.foot.x0 * s, fx1 = ox + a.foot.x1 * s, fw = Math.max(40, fx1 - fx0), c = o.shadowColor ?? mix(this.pal.g, '#000000', 0.75), m = (fx0 + fx1) / 2;
        if (Math.abs(rot) < 0.05) { this.pool(m + fw * 0.1, o.base - 2, fw * 0.95, fw * 0.17, c, 0.42); this.pool(m, o.base - 1, fw * 0.6, Math.max(12, fw * 0.055), c, 0.85); }
        if (sh === 'reflect') { const r = a.reflection(); if (r) { x.save(); x.globalAlpha *= 0.3 * lit; x.drawImage(r, ox, o.base - 3 - (a.h - a.trim.y - a.trim.h) * s, a.w * s, a.h * s); x.restore(); } }
      }
      x.save(); x.translate(o.cx, py); x.rotate(rot); x.translate(-o.cx, -py);
      if (sh === 'hard') { const q = o.hard ?? 26; x.save(); x.globalAlpha *= 0.9; x.drawImage(a.tint(o.shadowColor ?? this.pal.dark), ox + q * cs + q * sn, oy + q * cs - q * sn, a.w * s, a.h * s); x.restore(); }
      x.drawImage(a.img, ox, oy, a.w * s, a.h * s);
      if (lit < 1) { x.globalAlpha *= 1 - lit; x.drawImage(a.tint(mix(this.pal.g, '#000000', 0.6)), ox, oy, a.w * s, a.h * s); }
      x.restore(); x.restore();
      return { box, scale: s, asset: a, map: (p) => turn(ox + p.x * a.w * s, oy + p.y * a.h * s) };
    }
    const { sx, sy, sw, sh: shh } = cover(a, w / h, 1, a.focal);
    x.translate(o.cx, py); x.rotate(rot); x.translate(-o.cx, -py);
    if (o.shadow !== 'none') this.rect(box.x + 22, box.y + 22, w, h, rgba('#000000', 0.22));
    x.drawImage(a.img, sx, sy, sw, shh, box.x, box.y, w, h); if (lit < 1) this.rect(box.x, box.y, w, h, rgba('#000000', (1 - lit) * 0.9));
    x.restore();
    return { box, scale: w / sw, asset: a, map: (p) => turn(box.x + clamp((p.x * a.w - sx) / sw) * w, box.y + clamp((p.y * a.h - sy) / shh) * h) };
  }
  /** Photo filling a box, cropped round the focal point. pan is -1..1 across whatever slack the crop leaves. */
  fill(a: Asset | null, b: Box, zoom: number, focal: Pt, pan: Pt = { x: 0, y: 0 }) {
    const x = this.ctx; if (!a) { this.rect(b.x, b.y, b.w, b.h, this.pal.soft); return; }
    const c = cover(a, b.w / b.h, Math.max(1, zoom), { x: clamp(focal.x + pan.x), y: clamp(focal.y + pan.y) }); if (a.cutout) this.rect(b.x, b.y, b.w, b.h, mix(a.avg, '#ffffff', 0.72));
    x.drawImage(a.img, c.sx, c.sy, c.sw, c.sh, b.x, b.y, b.w, b.h);
  }
  clip(b: Box, fn: () => void) { const x = this.ctx; x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip(); fn(); x.restore(); }
  clipPoly(pts: number[][], fn: () => void) { const x = this.ctx; x.save(); x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0]!, p[1]!) : x.moveTo(p[0]!, p[1]!))); x.closePath(); x.clip(); fn(); x.restore(); }
  fillAll(c: string) { this.rect(0, 0, W, H, c); }
}

/** Source rectangle for a cover crop. The focal point is kept as close to centre as the picture allows. */
export function cover(a: { w: number; h: number }, aspect: number, zoom: number, focal: Pt) {
  let sw = a.w, sh = a.w / aspect; if (sh > a.h) { sh = a.h; sw = sh * aspect; } sw /= zoom; sh /= zoom;
  return { sx: clamp(focal.x * a.w - sw / 2, 0, a.w - sw), sy: clamp(focal.y * a.h - sh / 2, 0, a.h - sh), sw, sh };
}
/** "24 hours cold" -> ["24", "hours cold"]. Lets a scene set the figure large without rewriting it. */
export function splitFigure(s: string): [string, string] {
  const m = s.trim().match(/^([$£€]?\s?[\d.,]+(?:\s?[–-]\s?[\d.,]+)?\s?(?:%|°[CF]?)?)\s*(.*)$/); return m ? [m[1]!.trim(), m[2]!.trim()] : [s, ''];
}
