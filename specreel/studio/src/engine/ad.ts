import * as T from 'three';
import { directions } from './directions';
import { spans, type Span } from './compose';
import { clamp } from './easing';
import { Kit, PRODUCT_LAYER, type Direction, type Runner, type Theme, type Trans } from './kit';
import { frameFor, type Frame } from './layout';
import type { Palette } from './palette';
import { canvas, loadImage, loadShot, type Shot } from './photo';
import { rng } from './rng';
import type { Ctx } from './type';
import { FPS, type Project } from './types';

/** One WebGL renderer for the whole page: browsers only allow a few. */
let gl: T.WebGLRenderer | null = null;
function renderer() { if (!gl) { gl = new T.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NoToneMapping; gl.setPixelRatio(1); } return gl; }
const shots = new Map<string, Promise<Shot>>();
const shotKey = (s: string, cut: boolean) => `${cut}:${s.length}:${s.slice(0, 80)}:${s.slice(-120)}`;
export async function loadFonts(d: Direction) { await Promise.all(d.faces.map((f) => document.fonts.load(`${f.italic ? 'italic ' : ''}${f.weight} 60px "${f.family}"`, 'Aa0$éß'))); }

interface Built { span: Span; kit: Kit; run: Runner; trans: Trans | null }
/** A loaded, playable ad. `draw` is a pure function of time: same project + same time = same picture. */
export class Ad {
  readonly f: Frame; readonly dir: Direction; readonly th: Theme; readonly dur: number; readonly frames: number; readonly palette: Palette; readonly spans: Span[]; private built: Built[] = []; private A = canvas(2, 2); private B = canvas(2, 2); private grain: HTMLCanvasElement;
  private constructor(readonly project: Project, all: Map<string, Shot>, logo: HTMLImageElement | null) {
    this.f = frameFor(project.look.format); this.dir = directions[project.look.direction]; const hero = all.get(project.photos.find((p) => p.role === 'hero')?.id ?? '') ?? [...all.values()][0]; this.palette = hero.palette; this.th = this.dir.theme(hero.palette, project.look);
    this.spans = spans(project.scenes, this.dir.bpm); this.dur = this.spans.reduce((s, x) => s + x.dur, 0); this.frames = Math.max(1, Math.round(this.dur * FPS));
    this.spans.forEach((span, i) => { const kit = new Kit(this.f, span.scene, project, all, this.th, span.dur + (i ? 0 : this.dir.lead), 60 / this.dir.bpm, rng(project.look.seed * 31 + i * 7 + 3), i, logo), run = this.dir.scene(kit); this.built.push({ span, kit, run, trans: i ? this.dir.transition(i, this.spans[i - 1].scene, span.scene, this.th) : null }); });
    const g = canvas(256, 256), x = g.getContext('2d')!, d = x.createImageData(256, 256), r = rng(5); for (let i = 0; i < 65536; i++) { const v = 128 + (r() + r() - 1) * 90; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); this.grain = g;
  }
  static async load(project: Project): Promise<Ad> {
    if (!project.photos.length) throw new Error('Add at least one product photo first.'); if (!project.scenes.length) throw new Error('This ad has no scenes yet.');
    const map = new Map<string, Shot>(); const [, logo] = await Promise.all([loadFonts(directions[project.look.direction]), project.look.logo ? loadImage(project.look.logo).catch(() => null) : null, ...project.photos.map(async (p) => { const k = shotKey(p.src, p.cutout); let s = shots.get(k); if (!s) { s = loadShot(p); shots.set(k, s); s.catch(() => shots.delete(k)); if (shots.size > 60) shots.delete(shots.keys().next().value!); } map.set(p.id, { ...(await s), photo: p, id: p.id }); })]);
    return new Ad(project, map, logo);
  }
  at(t: number) { let i = this.spans.length - 1; while (i > 0 && t < this.spans[i].start - 1e-6) i--; return i; }
  /** Moments with fast movement, where averaging several sub-frames gives real motion blur. */
  busy(t: number) { const i = this.at(t), s = this.spans[i], l = t - s.start, tr = this.built[i].trans; return l < Math.max(0.55, tr?.dur ?? 0) || (i === this.spans.length - 1 ? false : s.dur - l < 0.12); }
  private one(b: Built, t: number, out: HTMLCanvasElement, w: number, h: number) {
    const r = renderer(), size = r.getSize(new T.Vector2()); if (size.x !== w || size.y !== h) r.setSize(w, h, false); if (out.width !== w || out.height !== h) { out.width = w; out.height = h; } const c = out.getContext('2d', { alpha: false })!, k = w / this.f.W; const local = t - b.span.start + (b === this.built[0] ? this.dir.lead : 0);
    b.run.gl(local); const cam = b.kit.cam; if (!b.kit.scene3.background) b.kit.scene3.background = new T.Color(this.th.bg);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (b.run.back) { cam.layers.set(0); r.setClearColor(0, 1); r.render(b.kit.scene3, cam); c.drawImage(r.domElement, 0, 0); c.save(); c.scale(k, k); b.run.back(c, local); c.restore(); const bg = b.kit.scene3.background; b.kit.scene3.background = null; cam.layers.set(PRODUCT_LAYER); r.setClearColor(0, 0); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(b.kit.scene3, cam); r.shadowMap.autoUpdate = sh; c.drawImage(r.domElement, 0, 0); b.kit.scene3.background = bg; cam.layers.enableAll(); }
    else { cam.layers.enableAll(); r.setClearColor(0, 1); r.render(b.kit.scene3, cam); c.drawImage(r.domElement, 0, 0); }
    if (b.run.ink) { c.save(); c.scale(k, k); b.run.ink(c, local); c.restore(); }
  }
  /** Draws time t (seconds) into a canvas of any size with the right shape. */
  draw(c: Ctx, t: number, o: { stamp?: string } = {}) {
    const w = c.canvas.width, h = c.canvas.height, k = w / this.f.W; t = clamp(t, 0, this.dur - 1e-4); const i = this.at(t), b = this.built[i], l = t - b.span.start; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (b.trans && l < b.trans.dur) { this.one(this.built[i - 1], t, this.A, w, h); this.one(b, t, this.B, w, h); c.scale(k, k); b.trans.draw(c, this.A, this.B, clamp(l / b.trans.dur), this.f); } else { this.one(b, t, this.B, w, h); c.drawImage(this.B, 0, 0); }
    c.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.dir.vignette) { const g = c.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${this.dir.vignette})`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (this.dir.grain) { c.globalCompositeOperation = 'overlay'; c.globalAlpha = this.dir.grain; const n = Math.floor(t * 24 + 1e-4), ox = (n * 97) % 256, oy = (n * 61) % 256, z = Math.max(1, k * 1.3); c.scale(z, z); for (let x = -ox; x < w / z; x += 256) for (let y = -oy; y < h / z; y += 256) c.drawImage(this.grain, x, y); }
    c.restore(); if (o.stamp) { c.save(); c.scale(k, k); c.font = '600 30px sans-serif'; c.fillStyle = 'rgba(0,0,0,.6)'; const tw = c.measureText(o.stamp).width; c.fillRect(20, 20, tw + 32, 52); c.fillStyle = '#fff'; c.fillText(o.stamp, 36, 56); c.restore(); }
  }
  private acc = canvas(2, 2);
  /** Finished-quality frame: adds motion blur where things move fast. */
  final(c: Ctx, frame: number, o: { stamp?: string; samples?: number } = {}) {
    const t = frame / FPS, n = this.busy(t) ? (o.samples ?? 4) : 1; if (n === 1) return this.draw(c, t, o); const { width: w, height: h } = c.canvas; if (this.acc.width !== w || this.acc.height !== h) { this.acc.width = w; this.acc.height = h; } const a = this.acc.getContext('2d')!; const base = this.at(t), i0 = this.spans[base].start;
    for (let j = 0; j < n; j++) { let tt = t + ((j / n) * 0.55) / FPS; tt = Math.max(tt, i0); if (this.at(tt) !== base) tt = t; this.draw(a, tt, o); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 / (j + 1); c.drawImage(this.acc, 0, 0); c.restore(); }
  }
  /** Screen boxes the claims panel and tests need: is every scene's text inside the safe area? */
  dispose() { this.built.forEach((b) => b.kit.dispose()); this.built = []; }
}
