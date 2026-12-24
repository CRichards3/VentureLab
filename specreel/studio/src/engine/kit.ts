import * as T from 'three';
import type { Frame } from './layout';
import type { Palette } from './palette';
import { Product, blobTex, type ProductOpt } from './product';
import type { Shot } from './photo';
import type { Ctx, Face } from './type';
import type { Meta } from './directions/meta';
import type { Look, Project, Pt, Rect, Scene } from './types';

/** One scene of an ad: `gl` poses the 3D set, `back` draws type behind the product, `ink` draws type over everything. */
export interface Runner { gl(t: number): void; back?(c: Ctx, t: number): void; ink?(c: Ctx, t: number): void }
/** Joins two finished pictures. p runs 0..1. a is leaving, b is arriving. */
export interface Trans { dur: number; draw(c: Ctx, a: CanvasImageSource, b: CanvasImageSource, p: number, f: Frame): void }
export interface Theme { bg: string; bg2: string; ink: string; soft: string; accent: string; onAccent: string; [k: string]: string }
export interface Direction extends Meta {
  /** Fonts to wait for before drawing. */ faces: Face[];
  theme(p: Palette, look: Look): Theme;
  scene(k: Kit): Runner;
  transition(i: number, from: Scene, to: Scene, th: Theme): Trans;
  grain: number; vignette: number;
}
export interface Aim { box: Rect; /** stand the product on the bottom of the box instead of centring it */ foot?: boolean; yaw?: number; pitch?: number; fov?: number; roll?: number; zoom?: number; /** size and centre of what must fit, defaults to product 0 */ w?: number; h?: number; cx?: number; cy?: number; cz?: number; dx?: number; dy?: number }
export const PRODUCT_LAYER = 1;

export class Kit {
  readonly scene3 = new T.Scene(); readonly cam = new T.PerspectiveCamera(28, 1, 0.05, 60); readonly products: Product[] = [];
  constructor(readonly f: Frame, readonly s: Scene, readonly project: Project, private shots: Map<string, Shot>, readonly th: Theme, readonly d: number, readonly beat: number, readonly rnd: () => number, readonly index: number, readonly logo: HTMLImageElement | null) { this.cam.layers.enableAll(); }
  shot(i = 0): Shot { const id = this.s.photoIds.filter((x) => x !== '@logo'); return this.shots.get(id[i] ?? id[0]) ?? [...this.shots.values()][0]; }
  shotById(id?: string): Shot | undefined { return id ? this.shots.get(id) : undefined; }
  add<X extends T.Object3D>(o: X, x = 0, y = 0, z = 0): X { o.position.set(x, y, z); this.scene3.add(o); return o; }
  /** Puts a photo into the set. */
  product(shot: Shot = this.shot(0), o: ProductOpt = {}): Product { const p = new Product(shot, o); p.mesh.layers.set(PRODUCT_LAYER); this.products.push(p); this.scene3.add(p); return p; }
  mat(color: string, o: { emissive?: string; side?: T.Side } = {}) { return new T.MeshLambertMaterial({ color, ...(o.emissive ? { emissive: o.emissive } : {}), side: o.side ?? T.FrontSide }); }
  mesh(g: T.BufferGeometry, color: string | T.Material, o: { cast?: boolean; receive?: boolean } = {}) { const m = new T.Mesh(g, typeof color === 'string' ? this.mat(color) : color); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; return m; }
  /** Room light plus one key light. Balanced so that a fully lit surface shows its own colour. */
  light(o: { key?: number; from?: [number, number, number]; color?: string; sky?: string; ground?: string; reach?: number; soft?: number } = {}) {
    const key = o.key ?? 0.45, hemi = new T.HemisphereLight(o.sky ?? '#ffffff', o.ground ?? '#e4e0dc', (1 - key * 0.8) * Math.PI); this.scene3.add(hemi);
    const l = new T.DirectionalLight(o.color ?? '#ffffff', key * Math.PI), [x, y, z] = o.from ?? [-2.4, 4, 3.2], R = o.reach ?? 3; l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(1536, 1536); Object.assign(l.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.1, far: 16 }); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.radius = o.soft ?? 5; this.scene3.add(l, l.target); return { hemi, key: l };
  }
  /** Patterned light: a window, leaves or blinds thrown across the set. */
  gobo(kind: GoboKind, o: { from?: [number, number, number]; to?: [number, number, number]; power?: number; color?: string; angle?: number } = {}) { const s = new T.SpotLight(o.color ?? '#ffffff', (o.power ?? 0.5) * Math.PI, 0, o.angle ?? 0.5, 0.25, 0); s.position.set(...(o.from ?? [-3, 3.6, 3])); s.target.position.set(...(o.to ?? [0.2, 0.5, -1])); s.map = goboTex(kind); s.castShadow = true; s.shadow.mapSize.set(512, 512); s.shadow.bias = -0.002; this.scene3.add(s, s.target); return s; }
  /** Seamless paper backdrop: floor that curves up into a wall. */
  cyc(color: string, o: { back?: number; r?: number; y?: number } = {}) { const back = o.back ?? -1.7, r = o.r ?? 0.9, pts: [number, number][] = [[7, 0]]; for (let i = 0; i <= 18; i++) { const a = (i / 18) * (Math.PI / 2); pts.push([back + r - Math.sin(a) * r, r - Math.cos(a) * r]); } pts.push([back, 12]); const g = new T.BufferGeometry(), v: number[] = [], ix: number[] = []; pts.forEach(([z, y], i) => { v.push(-16, y, z, 16, y, z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = this.mesh(g, color, { cast: false }); m.position.y = o.y ?? 0; this.scene3.add(m); return m; }
  floor(color: string | T.Material, y = 0) { const m = this.mesh(new T.PlaneGeometry(60, 60), color, { cast: false }); m.rotation.x = -Math.PI / 2; m.position.y = y; this.scene3.add(m); return m; }
  wall(color: string | T.Material, z = -1.6) { const m = this.mesh(new T.PlaneGeometry(60, 40), color, { cast: false }); m.position.z = z; this.scene3.add(m); return m; }
  /** Soft additive glow sprite. */
  glow(color: string, size: number, a = 0.6) { const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false })); m.renderOrder = 4; this.scene3.add(m); return m; }
  /** Places the camera so the subject exactly fits a rectangle on screen. Uses lens shift, so uprights stay upright. */
  aim(a: Aim) {
    const p = this.products[0], w = a.w ?? p?.W ?? 1, h = a.h ?? p?.H ?? 1, base = p ? p.position : new T.Vector3(), cx = (a.cx ?? base.x), cy = (a.cy ?? base.y + h / 2), cz = a.cz ?? base.z; const { W, H } = this.f, fov = a.fov ?? 24, z = a.zoom ?? 1, fit = Math.min(a.box.w / w, a.box.h / h), ppu = fit * z;
    const dist = H / 2 / (Math.tan((fov * Math.PI) / 360) * ppu), yaw = a.yaw ?? 0, pit = a.pitch ?? 0.1; const c = this.cam; c.fov = fov; c.aspect = W / H; c.near = Math.max(0.05, dist - 6); c.far = dist + 40; c.position.set(cx + dist * Math.sin(yaw) * Math.cos(pit), cy + dist * Math.sin(pit), cz + dist * Math.cos(yaw) * Math.cos(pit)); c.up.set(0, 1, 0); c.lookAt(cx, cy, cz); if (a.roll) c.rotateZ(a.roll);
    const sx = a.box.x + a.box.w / 2 + (a.dx ?? 0), sy = (a.foot ? a.box.y + a.box.h - (h * fit) / 2 : a.box.y + a.box.h / 2) + (a.dy ?? 0); c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[8] = -((sx - W / 2) / (W / 2)); e[9] = (sy - H / 2) / (H / 2); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
    return { ppu, rect: { x: sx - (w * ppu) / 2, y: sy - (h * ppu) / 2, w: w * ppu, h: h * ppu } as Rect };
  }
  /** World point -> design pixels. */
  px(v: T.Vector3): Pt { const q = v.clone().project(this.cam); return { x: ((q.x + 1) / 2) * this.f.W, y: ((1 - q.y) / 2) * this.f.H }; }
  dispose() { this.products.forEach((p) => p.dispose()); this.scene3.traverse((o) => { if (o instanceof T.Mesh && !(o.parent instanceof Product)) { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: T.Material) => m?.dispose()); } }); }
}
export type GoboKind = 'window' | 'leaves' | 'blinds' | 'soft';
const gobos = new Map<string, T.CanvasTexture>();
export function goboTex(kind: GoboKind) {
  const hit = gobos.get(kind); if (hit) return hit; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff';
  if (kind === 'window') { for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(112 + i * 150, 60 + j * 134, 136, 120); } else if (kind === 'blinds') for (let j = 0; j < 11; j++) x.fillRect(70, 40 + j * 40, 372, 21); else if (kind === 'soft') { const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  else { x.fillRect(30, 30, S - 60, S - 60); x.fillStyle = '#000'; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let b = 0; b < 7; b++) { const bx = r() * S, by = -20 + r() * 80, a = 0.9 + r() * 1.3; for (let i = 0; i < 17; i++) { const u = i * 27, lx = bx + Math.cos(a) * u, ly = by + Math.sin(a) * u, side = i % 2 ? 1 : -1; x.save(); x.translate(lx, ly); x.rotate(a + side * 0.9); x.beginPath(); x.ellipse(24, 0, 27, 8.5, 0, 0, 7); x.fill(); x.restore(); } } }
  // soften by repeated down/up scaling: works in every browser, unlike canvas filters
  const soft = kind === 'leaves' ? 3 : kind === 'soft' ? 1 : 2, t = document.createElement('canvas'); t.width = t.height = S >> soft; const tx = t.getContext('2d')!; for (let i = 0; i < 3; i++) { tx.drawImage(c, 0, 0, t.width, t.height); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, S, S); }
  const e = new T.CanvasTexture(c); e.colorSpace = T.SRGBColorSpace; gobos.set(kind, e); return e;
}
let _g: T.CanvasTexture | null = null; export function glowTex() { if (!_g) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 12; i++) { const t = i / 12, v = Math.round(255 * (1 - t) ** 2.4); g.addColorStop(t, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 256, 256); _g = new T.CanvasTexture(c); } return _g; }
export { blobTex };
