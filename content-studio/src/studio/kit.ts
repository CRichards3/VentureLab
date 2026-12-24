/** Modelling kit: coloured, bevelled parts merged into single meshes, procedural surfaces, people and street furniture. Units are metres unless a film says otherwise. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
type C = THREE.ColorRepresentation;
interface Put { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }

/** Collects parts with their own colours and merges them into one geometry, so a detailed model is one draw call. */
export class Parts {
  list: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: C, p: Put = {}) {
    let q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), new THREE.Vector3(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)));
    const c = new THREE.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(q); return this;
  }
  /** Box with its base at y. */
  box(w: number, h: number, d: number, color: C, p: Put = {}, bevel = Math.min(w, h, d) * .06) { return this.add(bevel > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), color, { ...p, y: (p.y ?? 0) + (p.rx || p.rz ? 0 : h / 2) }); }
  /** Cylinder with its base at y. */
  cyl(r0: number, r1: number, h: number, color: C, p: Put = {}, seg = 28) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, { ...p, y: (p.y ?? 0) + (p.rx || p.rz ? 0 : h / 2) }); }
  ball(r: number, color: C, p: Put = {}, seg = 20) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), color, p); }
  pill(r: number, len: number, color: C, p: Put = {}, seg = 12) { return this.add(new THREE.CapsuleGeometry(r, len, 5, seg), color, p); }
  turn(pts: [number, number][], color: C, p: Put = {}, seg = 40) { return this.add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg), color, p); }
  join(o: Parts, p: Put = {}) { const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), new THREE.Vector3(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)); for (const g of o.list) { const q = g.clone(); q.applyMatrix4(m); this.list.push(q); } return this; }
  geometry() { const need = this.list.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }); return mergeGeometries(need)!; }
  mesh(o: THREE.MeshStandardMaterialParameters = {}, cast = true) { const m = new THREE.Mesh(this.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, ...o })); m.castShadow = cast; m.receiveShadow = true; return m; }
}

/* ---------- surfaces ---------- */
export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: { srgb?: boolean; repeat?: [number, number] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: false })!, w, h);
  const t = new THREE.CanvasTexture(c); if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.repeat) t.repeat.set(...o.repeat); return t;
}
/** Tileable value noise, 0..1. */
export function noise2(size: number, cells: number, octaves = 4, seed = 1, gain = .5) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++, amp *= gain, cells *= 2) {
    tot += amp; const g = (x: number, y: number) => hash((x % cells + cells) % cells * 17.13 + ((y % cells + cells) % cells) * 91.7 + seed * 13.1 + o * 71);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const fx = x / size * cells, fy = y / size * cells, x0 = Math.floor(fx), y0 = Math.floor(fy); let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); out[y * size + x] += amp * ((g(x0, y0) * (1 - u) + g(x0 + 1, y0) * u) * (1 - v) + (g(x0, y0 + 1) * (1 - u) + g(x0 + 1, y0 + 1) * u) * v); }
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
export function noiseTexture(size: number, map: (n: number, i: number) => [number, number, number], cells = 8, octaves = 5, seed = 1, o: { srgb?: boolean; repeat?: [number, number]; gain?: number } = {}) {
  const n = noise2(size, cells, octaves, seed, o.gain); return canvasTexture(size, size, c => { const d = c.createImageData(size, size); for (let i = 0; i < n.length; i++) { const [r, g, b] = map(n[i], i); d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); }, o);
}
export const mixRGB = (a: number[], b: number[], k: number): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Concrete, asphalt, plaster, soil: a two-tone mottled surface with matching bump. */
export function mottled(a: number[], b: number[], o: { cells?: number; seed?: number; repeat?: [number, number]; rough?: number; bump?: number; speck?: number; size?: number; gain?: number } = {}) {
  const size = o.size ?? 512, sp = o.speck ?? 0;
  const map = noiseTexture(size, (n, i) => { const s = sp ? (hash(i * 1.37) - .5) * sp : 0; return mixRGB(a, b, Math.min(1, Math.max(0, (n - .5) * 1.9 + .5 + s))); }, o.cells ?? 6, 6, o.seed ?? 1, { repeat: o.repeat, gain: o.gain ?? .6 });
  const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? .9 }); if (o.bump) { m.bumpMap = noiseTexture(size, (n, i) => { const v = 255 * Math.min(1, Math.max(0, n + (sp ? (hash(i * 1.37) - .5) * sp : 0))); return [v, v, v]; }, (o.cells ?? 6) * 3, 5, (o.seed ?? 1) + 3, { srgb: false, repeat: o.repeat }); m.bumpScale = o.bump; } return m;
}

/* ---------- people ---------- */
export interface Body { h?: number; shirt?: C; legs?: C; skin?: C; hair?: C; shoes?: C; walk?: number; arms?: number; bag?: C; long?: boolean; seg?: number }
/** A clothed adult with natural proportions (7.5 heads). Detailed enough for mid shots, light enough for crowds. */
export function human(o: Body = {}): Parts {
  const p = new Parts(), h = (o.h ?? 1.7) / 1.7, s = o.seg ?? 10, sh = o.shirt ?? '#d8d3c8', lg = o.legs ?? '#2f3b4c', sk = o.skin ?? '#c98f6b', ha = o.hair ?? '#2b1d14', so = o.shoes ?? '#1d1d1f', w = o.walk ?? 0, ar = o.arms ?? w * .8;
  for (const k of [-1, 1]) { const a = w * k * .5; p.pill(.075, .36, lg, { x: k * .092, y: .68, z: Math.sin(a) * .2, rx: -a }, s); p.pill(.056, .34, lg, { x: k * .096, y: .285, z: Math.sin(a) * .5 - Math.abs(a) * .06 * (k * Math.sign(w || 1) < 0 ? 1 : 0), rx: -a * .8 }, s); p.box(.10, .075, .26, so, { x: k * .1, y: 0, z: Math.sin(a) * .68 + .035 }, .03);
    const b = -ar * k * .5; p.pill(.05, .24, sh, { x: k * .235, y: 1.235, z: Math.sin(b) * .12, rx: -b, rz: k * .13 }, s); p.pill(.038, .22, o.long === false ? sk : sh, { x: k * .272, y: .985, z: Math.sin(b) * .36 + .025, rx: -b - .18, rz: k * .05 }, s); p.ball(.042, sk, { x: k * .28, y: .825, z: Math.sin(b) * .5 + .055, sy: 1.25, sx: .8 }, s); }
  p.add(new THREE.SphereGeometry(1, s + 4, s), lg, { y: .93, sx: .165, sy: .13, sz: .115 });
  p.turn([[.148, 0], [.158, .06], [.150, .2], [.172, .36], [.188, .46], [.15, .535], [.07, .575], [0, .58]], sh, { y: .885, sz: .66 }, s + 8);
  p.cyl(.05, .047, .1, sk, { y: 1.44 }, s); p.add(new THREE.SphereGeometry(1, s + 6, s + 2), sk, { y: 1.595, z: .012, sx: .078, sy: .112, sz: .094 }); p.add(new THREE.SphereGeometry(1, s + 6, s + 2, 0, 6.3, 0, 1.75), ha, { y: 1.612, z: -.008, sx: .086, sy: .108, sz: .101, rx: -.28 });
  if (o.bag) p.box(.27, .4, .15, o.bag, { y: 1.02, z: -.19 }, .06);
  const q = new Parts(); return q.join(p, { sx: h, sy: h, sz: h });
}
export const SKINS = ['#f0c9a8', '#d9a47c', '#b97c55', '#8a5638', '#5d3824'], HAIRS = ['#1c1410', '#3a2517', '#6b4423', '#a8763e', '#8c8c8c'], SHIRTS = ['#c8452f', '#e2b23a', '#3f7cac', '#e9e4d8', '#4a5d52', '#25303b', '#d98e73', '#7a9e7e', '#b8b2a7', '#5b4b7a'], TROUSERS = ['#2b3547', '#3b3a38', '#6d6455', '#1d2126', '#4c5a6b', '#8a7a62'];
const pick = <T,>(a: T[], n: number) => a[Math.floor(hash(n) * a.length)];
export const randomHuman = (n: number, o: Body = {}) => human({ h: 1.58 + .28 * hash(n + 5), shirt: pick(SHIRTS, n * 3 + 1), legs: pick(TROUSERS, n * 5 + 2), skin: pick(SKINS, n * 7 + 3), hair: pick(HAIRS, n * 11 + 4), walk: (hash(n * 13) - .3) * 1.1, long: hash(n * 17) > .4, ...(hash(n * 19) > .75 ? { bag: pick(SHIRTS, n * 23) } : {}), ...o });

/* ---------- street ---------- */
export function car(color: C = '#b9382c', lite = false): { body: THREE.Mesh; glass: THREE.Mesh; group: THREE.Group } {
  // 4.5 m long hatchback: side profile extruded, then narrowed at the roof.
  const s = new THREE.Shape(); s.moveTo(-2.2, .32); s.lineTo(-2.24, .62); s.quadraticCurveTo(-2.22, .86, -1.95, .92); s.lineTo(-1.0, 1.0); s.quadraticCurveTo(-.35, 1.46, .1, 1.48); s.lineTo(1.1, 1.46); s.quadraticCurveTo(1.75, 1.36, 2.0, .98); s.quadraticCurveTo(2.24, .9, 2.24, .6); s.lineTo(2.2, .32); s.closePath();
  const shell = new THREE.ExtrudeGeometry(s, { depth: 1.56, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 4 : 10 }); shell.translate(0, 0, -.78);
  const pa = shell.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > .95) pa.setZ(i, pa.getZ(i) * (1 - (y - .95) * .34)); } shell.computeVertexNormals();
  const b = new Parts(); b.add(shell, color);
  for (const x of [-1.38, 1.4]) for (const z of [-.8, .8]) { b.add(new THREE.CylinderGeometry(.33, .33, .22, lite ? 10 : 26), '#17181a', { x, y: .33, z, rx: Math.PI / 2 }); b.add(new THREE.CylinderGeometry(.2, .2, .235, lite ? 8 : 18), '#a9adb2', { x, y: .33, z, rx: Math.PI / 2 }); }
  for (const z of [-.6, .6]) { b.box(.05, .13, .34, '#f4f0e2', { x: -2.27, y: .64, z }, lite ? 0 : .02); b.box(.05, .13, .3, '#8e1712', { x: 2.27, y: .68, z }, lite ? 0 : .02); } b.box(.06, .12, 1.3, '#1b1c1e', { x: -2.27, y: .38 }, .02);
  const g = new Parts(), win = (pts: [number, number][], z: number) => { const w = new THREE.Shape(); pts.forEach((q, i) => (i ? w.lineTo(...q) : w.moveTo(...q))); const e = new THREE.ShapeGeometry(w); g.add(e, '#1a2329', { z, ry: 0 }); g.add(e, '#1a2329', { z: -z, ry: Math.PI, sx: -1 }); };
  // side glass sits just proud of the shell
  const side = (pts: [number, number][]) => { const w = new THREE.Shape(); pts.forEach((q, i) => (i ? w.lineTo(...q) : w.moveTo(...q))); for (const k of [1, -1]) { const e = new THREE.ExtrudeGeometry(w, { depth: .02, bevelEnabled: false }); const a = e.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); a.setZ(i, k * ((.88 + .012) * (1 - (y - .95) * .34) + a.getZ(i))); } e.computeVertexNormals(); g.add(e, '#1a2329'); } }; void win;
  side([[-.85, 1.02], [-.3, 1.38], [.38, 1.41], [.38, 1.02]]); side([[.46, 1.02], [.46, 1.41], [1.1, 1.38], [1.6, 1.04]]);
  g.add(new THREE.PlaneGeometry(1.3, .62), '#1a2329', { x: -.72, y: 1.22, ry: -Math.PI / 2, rx: 0, rz: 0 });
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .3, side: THREE.DoubleSide }), body = b.mesh({ roughness: .28, metalness: .15 }), glass = new THREE.Mesh(g.geometry(), gm); g.list.length && (glass.castShadow = false); const group = new THREE.Group(); group.add(body, glass); return { body, glass, group };
}
export function tree(h = 7, seed = 1, leaf = '#5f7f3a'): Parts {
  const p = new Parts(), base = new THREE.Color(leaf); p.cyl(h * .022, h * .012, h * .55, '#5a4433', {}, 10);
  for (let i = 0; i < 46; i++) { const a = hash(i + seed * 7) * 6.28, r = h * .25 * Math.sqrt(hash(i * 3 + seed)), y = h * (.5 + .4 * hash(i * 5 + seed * 3)), k = h * (.055 + .06 * hash(i * 9 + seed)); const g = new THREE.IcosahedronGeometry(k, 1), v = g.attributes.position; for (let j = 0; j < v.count; j++) { const n = 1 + .22 * (hash(Math.round(v.getX(j) * 40 / k) + Math.round(v.getY(j) * 40 / k) * 57 + Math.round(v.getZ(j) * 40 / k) * 131 + i) - .5); v.setXYZ(j, v.getX(j) * n, v.getY(j) * n * .85, v.getZ(j) * n); } g.computeVertexNormals(); p.add(g, base.clone().offsetHSL((hash(i + seed) - .5) * .03, 0, (hash(i * 2 + seed) - .5) * .09), { x: Math.cos(a) * r, y, z: Math.sin(a) * r }); }
  return p;
}
export function streetLamp(h = 6): Parts { const p = new Parts(); p.cyl(.11, .09, .5, '#2a2f33', {}, 14); p.cyl(.055, .045, h - .5, '#2a2f33', { y: .5 }, 12); p.pill(.04, 1.1, '#2a2f33', { x: .55, y: h, rz: Math.PI / 2 - .12 }); p.box(.5, .07, .2, '#2a2f33', { x: 1.2, y: h + .02 }, .02); return p; }
export function bench(): Parts { const p = new Parts(); for (let i = 0; i < 4; i++) p.box(1.7, .035, .095, '#a26a3c', { y: .43, z: -.17 + i * .115 }, .01); for (let i = 0; i < 3; i++) p.box(1.7, .095, .035, '#a26a3c', { y: .55 + i * .125, z: -.255 - i * .02 }, .01); for (const x of [-.7, .7]) { p.box(.05, .43, .05, '#23282b', { x, z: .17 }, .01); p.box(.05, .92, .05, '#23282b', { x, z: -.29 }, .01); p.box(.05, .05, .5, '#23282b', { x, y: .39, z: -.05 }, .01); } return p; }
/** Office block with recessed windows; returns body and glass (light the glass at night). */
export function block(w: number, h: number, d: number, o: { floors?: number; bays?: number; color?: C; seed?: number; shop?: boolean } = {}) {
  const body = new Parts(), glass = new Parts(), fl = o.floors ?? Math.max(1, Math.round(h / 3.4)), fh = h / fl, col = new THREE.Color(o.color ?? '#b9a48c'), dark = col.clone().multiplyScalar(.8), trim = col.clone().offsetHSL(0, -.05, .1);
  body.box(w, h, d, col, {}, .08); body.box(w + .5, .5, d + .5, trim, { y: h - .1 }, .1); body.box(w + .24, .3, d + .24, trim, { y: fh * 1.0 }, .05);
  for (const [span, off, ry] of [[w, d / 2, 0], [d, w / 2, Math.PI / 2], [w, d / 2, Math.PI], [d, w / 2, -Math.PI / 2]] as const) { const n = o.bays ?? Math.max(2, Math.round(span / 3)), bw = span / n; for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const u = -span / 2 + (i + .5) * bw, y = f * fh + fh * .24, ww = bw * (f ? .52 : .74), hh = fh * (f ? .56 : .62), sn = Math.sin(ry), cs = Math.cos(ry), at = (k: number) => ({ x: u * cs + (off + k) * sn, z: -u * sn + (off + k) * cs, ry }); const lit = hash(i * 7 + f * 31 + ry * 11 + (o.seed ?? 0) * 17); glass.box(ww, hh, .04, new THREE.Color().setHSL(.56, .25, .10 + .10 * lit), { ...at(.012), y }, 0); body.box(ww + .22, .1, .2, trim, { ...at(.08), y: y - .1 }, 0); body.box(ww + .16, .1, .12, dark, { ...at(.04), y: y + hh }, 0); body.box(.06, hh, .08, dark, { ...at(.03), y }, 0); } }
  return { body, glass };
}
