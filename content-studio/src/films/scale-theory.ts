import * as THREE from 'three';
import type { Film, Caption } from '../engine/film';
import { SAFE } from '../engine/film';
import { clamp01, easeInOut, easeOut, expLerp, hash, lerp, prog, settle, track, window01 } from '../engine/time';
import { fitLine, setFont, wrap } from '../engine/type';
import { bus, clayDark, goal, lamp, person, building, tree } from './clay';
import { cubeSide, feetInches, pitchDepth, PITCH, spentCubes, WOMAN, yearsToSpend } from './scale-facts';

const W = 1080, H = 1920, D = 62;
const INK = '#14191b', MONEY = 0xffc21a;
const M = cubeSide(1e6), B = cubeSide(1e9), T = cubeSide(1e12), N = 10;

/* ---- cues (seconds) ---- */
const C = { million: 0, weight: 5.2, billion: 11, trillion: 20.4, build: 22.2, pitch: 31.6, rise: 37.6, spend: 44, gone: 46.2, all: 51.2, end: 55.4 };

const captions: Caption[] = [
  { t0: 0.1, t1: 2.3, text: 'How big is a trillion dollars?' },
  { t0: 2.4, t1: 5.0, text: 'Start with one million. You could carry it.' },
  { t0: 5.3, t1: 7.4, text: 'Ten thousand hundred-dollar bills.' },
  { t0: 7.6, t1: 9.6, text: 'About twenty-two pounds.' },
  { t0: 11.0, t1: 13.4, text: 'A billion is a thousand of those.' },
  { t0: 13.9, t1: 17.4, text: 'A thousand times the money, but only ten times as wide.' },
  { t0: 17.7, t1: 20.1, text: 'Seven foot four, on every side.' },
  { t0: 20.5, t1: 23.0, text: 'And a trillion is a thousand of those.' },
  { t0: 27.0, t1: 30.9, text: 'Seventy-three feet, on every side.' },
  { t0: 31.8, t1: 34.0, text: 'Spread a billion over a soccer pitch' },
  { t0: 34.1, t1: 36.8, text: 'and it’s thinner than two millimetres.' },
  { t0: 37.3, t1: 39.0, text: 'Now spread a trillion.' },
  { t0: 40.4, t1: 43.2, text: 'It comes up to here.' },
  { t0: 44.1, t1: 47.0, text: 'Spend a million dollars a day for eighty years' },
  { t0: 47.4, t1: 50.6, text: 'and this is all you’d get through.' },
  { t0: 51.2, t1: 55.0, text: 'Finishing the rest takes more than twenty-six centuries.' },
  { t0: 55.7, t1: 57.7, text: 'A million is a backpack.' },
  { t0: 57.9, t1: 59.7, text: 'A billion is a shed.' },
  { t0: 59.9, t1: 61.9, text: 'A trillion is a building.' },
];

let gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight;
let million: THREE.Group, bundles: THREE.Mesh[], billion: THREE.Group, cells: THREE.InstancedMesh, city: THREE.Group, pitch: THREE.Group, slab: THREE.Mesh, street: THREE.Group, hero: THREE.Group, heroPitch: THREE.Group;
let order: { i: number; x: number; y: number; z: number; rank: number }[] = [];
let ground: THREE.Mesh, moneyMat: THREE.MeshStandardMaterial[];

/** Paper-edge texture: fine horizontal striations, strap bands. Deliberately no banknote artwork. */
function edgeTexture(rows: number, bands: number, px = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, px, px);
  for (let i = 0; i < px / 2; i++) { const v = hash(i * 3 + rows); x.fillStyle = `rgba(150,88,0,${.02 + .13 * v})`; x.fillRect(0, i * 2, px, 1); }
  const rh = px / rows;
  for (let r = 0; r < rows; r++) { x.fillStyle = 'rgba(96,60,0,.55)'; x.fillRect(0, r * rh, px, Math.max(2, rh * .035)); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, r * rh + Math.max(2, rh * .035), px, Math.max(1, rh * .03)); }
  for (let b = 0; b < bands; b++) { const bw = px / bands, cx = (b + .5) * bw, w = bw * .2; x.fillStyle = 'rgba(255,251,238,.93)'; x.fillRect(cx - w / 2, 0, w, px); x.fillStyle = 'rgba(96,60,0,.28)'; x.fillRect(cx - w / 2 - 2, 0, 3, px); x.fillRect(cx + w / 2, 0, 3, px); for (let r = 0; r < rows; r++) { x.fillStyle = 'rgba(96,60,0,.4)'; x.fillRect(cx - w / 2, r * rh, w, Math.max(2, rh * .03)); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const mm = (map?: THREE.Texture, k = 1) => new THREE.MeshStandardMaterial({ color: new THREE.Color(MONEY).multiplyScalar(k), map: map ?? null, roughness: .8, emissive: new THREE.Color(0xff9d00), emissiveIntensity: .13 });
const shadow = <O extends THREE.Object3D>(o: O) => { o.traverse(m => { m.castShadow = m.receiveShadow = true; }); return o; };

async function init() {
  gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(W, H, false);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xd5dcdf); scene.fog = new THREE.Fog(0xd5dcdf, 10, 40);
  cam = new THREE.PerspectiveCamera(30, W / H, .05, 2000);
  hemi = new THREE.HemisphereLight(0xffffff, 0xc3ccd0, 1.95); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff4e2, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; scene.add(sun, sun.target);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0xd3dadd, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const side = edgeTexture(10, 1), end = edgeTexture(10, 0), top = edgeTexture(1, 1);
  // One million: 10 bundles of 1,000 notes, 2 columns × 5 layers, same volume as the cube.
  million = new THREE.Group(); bundles = [];
  const bw = M / 2, bh = M / 5;
  for (let i = 0; i < 10; i++) {
    const s = edgeTexture(10, 1, 512);
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw * .985, bh * .97, M * .985), [mm(s), mm(s), mm(top), mm(top), mm(end), mm(end)]);
    m.userData.home = new THREE.Vector3((i % 2 - .5) * bw, (Math.floor(i / 2) + .5) * bh, 0); bundles.push(m); million.add(m);
  }
  scene.add(shadow(million));
  // One billion: a cube with one texture tile per bundle layer.
  const tile = (u: number, v: number, bands: number) => { const t = edgeTexture(5, bands, 1024); t.repeat.set(u, v); return t; };
  moneyMat = [mm(tile(10, 4, 2)), mm(tile(10, 4, 2)), mm(tile(10, 10, 1), 1), mm(), mm(tile(10, 4, 0)), mm(tile(10, 4, 0))];
  billion = new THREE.Group(); billion.add(new THREE.Mesh(new THREE.BoxGeometry(B, B, B), moneyMat)); billion.children[0].position.y = B / 2; scene.add(shadow(billion));
  // One trillion: 1,000 of those cubes.
  cells = new THREE.InstancedMesh(new THREE.BoxGeometry(B * .965, B * .965, B * .965), moneyMat.map(m => { const n = m.clone(); return n; }), N * N * N); cells.castShadow = cells.receiveShadow = true; cells.frustumCulled = false; scene.add(cells);
  order = Array.from({ length: 1000 }, (_, i) => { const x = i % 10, y = Math.floor(i / 100), z = Math.floor(i / 10) % 10; return { i, x, y, z, rank: 0 }; });
  [...order].sort((a, b) => a.y - b.y || (hash(a.i) - hash(b.i))).forEach((o, k) => { o.rank = k; });

  hero = person(1.75, { backpack: true, stride: .06 }); scene.add(hero);
  street = new THREE.Group(); const bl = building(7, 4, 5); bl.position.set(-T / 2 - 15, 0, -6); street.add(bl);
  const bl2 = building(5, 5, 4); bl2.position.set(T / 2 + 24, 0, -16); street.add(bl2);
  const bs = bus(); bs.position.set(-6, 0, T / 2 + 13); street.add(bs);
  [[-15, T / 2 + 5, 6.5], [21, T / 2 - 3, 8], [-20, T / 2 + 13, 6], [27, T / 2 - 9, 7.5]].forEach(([x, z, h], i) => { const t = tree(h, i + 1); t.position.set(x, 0, z); street.add(t); });
  for (const x of [-22, -4, 26]) { const l = lamp(); l.position.set(x, 0, T / 2 + 9.3); street.add(l); }
  for (let i = 0; i < 26; i++) { const p = person(1.6 + .25 * hash(i), { stride: .2 * hash(i + 9) - .1 }); p.position.set(-24 + 48 * hash(i * 7 + 1), 0, T / 2 + 2.6 + 6 * hash(i * 13 + 2)); p.rotation.y = 6.28 * hash(i * 5); street.add(p); }
  scene.add(street);

  // Pitch
  pitch = new THREE.Group(); const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), turf = new THREE.Mesh(new THREE.BoxGeometry(PITCH.l + 8, .04, PITCH.w + 8), clayDark); turf.position.y = -.015; turf.receiveShadow = true; pitch.add(turf);
  const ln = (w: number, d: number, x: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); m.receiveShadow = true; pitch.add(m); };
  const L2 = PITCH.l / 2, W2 = PITCH.w / 2, q = .3;
  ln(PITCH.l, q, 0, -W2); ln(PITCH.l, q, 0, W2); ln(q, PITCH.w, -L2, 0); ln(q, PITCH.w, L2, 0); ln(q, PITCH.w, 0, 0);
  for (const s of [-1, 1]) { ln(q, 40.3, s * (L2 - 16.5), 0); ln(16.5, q, s * (L2 - 8.25), -20.15); ln(16.5, q, s * (L2 - 8.25), 20.15); ln(q, 18.3, s * (L2 - 5.5), 0); ln(5.5, q, s * (L2 - 2.75), -9.16); ln(5.5, q, s * (L2 - 2.75), 9.16); const g = goal(); g.position.x = s * L2; if (s > 0) g.rotation.y = Math.PI; pitch.add(g); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(9, 9.3, 64), lineMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .012; pitch.add(ring);
  const st = edgeTexture(14, 0, 1024); st.repeat.set(60, 1); const st2 = edgeTexture(14, 0, 1024); st2.repeat.set(40, 1);
  slab = new THREE.Mesh(new THREE.BoxGeometry(PITCH.l, 1, PITCH.w), [mm(st2), mm(st2), mm(), mm(), mm(st), mm(st)]); slab.castShadow = slab.receiveShadow = true; pitch.add(slab);
  heroPitch = person(WOMAN, { stride: .04 }); pitch.add(heroPitch);
  pitch.position.set(0, 0, 400); scene.add(pitch);
}

/* ---- camera ---- */
interface Shot { tx: number; ty: number; tz: number; dist: number; az: number; el: number; fov?: number }
const mixShot = (a: Shot, b: Shot, k: number): Shot => ({ tx: lerp(a.tx, b.tx, k), ty: expLerp(a.ty, b.ty, k), tz: lerp(a.tz, b.tz, k), dist: expLerp(a.dist, b.dist, k), az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k) });
function aim(s: Shot, drift = 0, aspect = W / H, shiftY = 0) {
  cam.fov = 30; cam.aspect = aspect; const az = s.az + drift, ce = Math.cos(s.el);
  cam.position.set(s.tx + Math.sin(az) * ce * s.dist, s.ty + Math.sin(s.el) * s.dist, s.tz + Math.cos(az) * ce * s.dist);
  cam.lookAt(s.tx, s.ty, s.tz); cam.near = s.dist * .02; cam.far = s.dist * 60; cam.updateProjectionMatrix();
  if (shiftY) { cam.projectionMatrix.elements[9] += shiftY; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  (scene.fog as THREE.Fog).near = s.dist * 1.7; (scene.fog as THREE.Fog).far = s.dist * 5.5;
  const r = s.dist * .62; sun.position.set(s.tx - r * .9, s.ty + r * 1.9, s.tz + r * 1.1); sun.target.position.set(s.tx, s.ty * .6, s.tz);
  const o = sun.shadow.camera; o.left = o.bottom = -r; o.right = o.top = r; o.near = .1 * r; o.far = 6 * r; o.updateProjectionMatrix(); sun.shadow.bias = -.0004; sun.shadow.normalBias = r * .0011;
}
const S = {
  hook: { tx: .03, ty: M * .50, tz: 0, dist: 1.45, az: .62, el: .30 },
  carry: { tx: .24, ty: .80, tz: 0, dist: 7.6, az: .36, el: .07 },
  billion: { tx: .42, ty: 1.08, tz: 0, dist: 15.2, az: .52, el: .10 },
  trillion: { tx: 1.2, ty: 9.4, tz: 0, dist: 132, az: .56, el: .10 },
} satisfies Record<string, Shot>;
const P = (tx: number, ty: number, tz: number, dist: number, az: number, el: number): Shot => ({ tx, ty, tz: 400 + tz, dist, az, el });

const project = (x: number, y: number, z: number, w = W, h = H, ox = 0, oy = 0) => { const v = new THREE.Vector3(x, y, z).project(cam); return [ox + (v.x + 1) / 2 * w, oy + (1 - v.y) / 2 * h] as const; };

/* ---- overlay ---- */
function dimension(ctx: CanvasRenderingContext2D, a: readonly [number, number], b: readonly [number, number], label: string, sub: string, k: number, sideX = 1) {
  if (k <= 0) return; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, e = easeInOut(clamp01(k * 1.4));
  const mx = a[0] + dx / 2, my = a[1] + dy / 2, h = L / 2 * e;
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(mx - ux * h, my - uy * h); ctx.lineTo(mx + ux * h, my + uy * h);
  for (const s of [-1, 1]) { const px = mx + s * ux * h, py = my + s * uy * h; ctx.moveTo(px - nx * 17, py - ny * 17); ctx.lineTo(px + nx * 17, py + ny * 17); } ctx.stroke();
  const al = clamp01((k - .45) * 3); if (!al) return; ctx.save(); ctx.globalAlpha *= al; ctx.fillStyle = INK; ctx.textAlign = sideX > 0 ? 'left' : sideX < 0 ? 'right' : 'center'; ctx.textBaseline = 'alphabetic';
  const vertical = Math.abs(dy) > Math.abs(dx), lx = mx + (vertical ? 30 * sideX : 0), ly = my + (vertical ? 6 : 66);
  setFont(ctx, 50, 800, 'semi-condensed'); ctx.fillText(label, lx, ly); setFont(ctx, 34, 550, 'normal'); ctx.fillText(sub, lx, ly + 44); ctx.restore();
}
/** The number always fills the frame: as zeros arrive, the letterforms condense to make room. */
function bigNumber(ctx: CanvasRenderingContext2D, text: string, alpha: number, y = 372) {
  if (alpha <= 0) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; fitLine(ctx, text, 70, y, 940, 168, 900); ctx.restore();
}
function note(ctx: CanvasRenderingContext2D, text: string, alpha: number, y = 436) {
  if (alpha <= 0) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; setFont(ctx, 42, 600); ctx.fillText(text, 72, y); ctx.restore();
}
function caption(ctx: CanvasRenderingContext2D, t: number) {
  ctx.globalAlpha = 1; const c = captions.find(c => t >= c.t0 && t < c.t1 + .15); if (!c) return;
  setFont(ctx, 62, 800, 'semi-condensed'); const lines = wrap(ctx, c.text, 840), lh = 78, y0 = SAFE.bottom - 70; let n = 0; const words = c.text.split(' ').length;
  const shown = clamp01((t - c.t0) / Math.max(.6, (c.t1 - c.t0) * .72)) * words + .8;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  lines.forEach((ln, i) => {
    const w = ctx.measureText(ln).width, y = y0 + i * lh; ctx.fillStyle = INK; ctx.fillRect(70 - 18, y - 60, w + 36, lh + .5);
    let x = 70; for (const word of ln.split(' ')) { ctx.fillStyle = n < shown ? '#fff' : 'rgba(255,255,255,.42)'; ctx.fillText(word, x, y); x += ctx.measureText(word + ' ').width; n++; }
  });
}
const commas = (n: number) => { const s = '0'.repeat(n); const lead = (n % 3); let out = s.slice(0, lead); for (let i = lead; i < n; i += 3) out += ',' + s.slice(i, i + 3); return out; };

const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), eul = new THREE.Euler();
function setCells(t: number, mode: 'build' | 'spend' | 'full', removed = 0) {
  const c0 = -T / 2 + B / 2;
  for (const o of order) {
    let s = 1; v3.set(c0 + o.x * B, B / 2 + o.y * B, c0 + o.z * B); eul.set(0, 0, 0);
    if (mode === 'build') {
      const st = C.build + 4.0 * Math.pow(o.rank / 1000, .62), k = prog(t, st, st + .75), e = settle(easeOut(k));
      v3.y += (1 - e) * (3.5 + 2.5 * hash(o.i + 3)); if (k < .35) s = Math.max(.0001, easeOut(k / .35)); v3.x += (1 - e) * 6 * (hash(o.i) - .5); eul.y = (1 - e) * 1.2 * (hash(o.i + 1) - .5);
    } else if (mode === 'spend') {
      // Top layer first, front rows first, so what is missing is visible.
      const key = (9 - o.y) * 100 + (9 - o.z) * 10 + o.x, k = clamp01((removed - key)); if (k >= 1) s = .0001; else if (k > 0) { s = 1 - easeInOut(k) * .999; v3.y -= (1 - s) * B / 2; }
    }
    m4.compose(v3, q4.setFromEuler(eul), s === 1 ? one : new THREE.Vector3(s, s, s)); cells.setMatrixAt(o.i, m4);
  }
  cells.instanceMatrix.needsUpdate = true;
}

const show = (o: { mil?: boolean; bil?: boolean; tri?: boolean; street?: boolean; pitch?: boolean; hero?: boolean }) => { million.visible = !!o.mil; billion.visible = !!o.bil; cells.visible = !!o.tri; street.visible = !!o.street; pitch.visible = !!o.pitch; hero.visible = !!o.hero; };
const setMillion = (t: number, spread: number) => bundles.forEach((m, i) => { const h = m.userData.home as THREE.Vector3, L = Math.floor(i / 2); m.position.set(h.x * (1 + spread * .55), h.y + spread * L * .058, h.z); m.rotation.y = spread * (hash(i) - .5) * .25; });

function draw(ctx: CanvasRenderingContext2D, t: number) {
  const col = (c: number) => { (scene.background as THREE.Color).set(c); (scene.fog as THREE.Fog).color.set(c); };
  col(0xd5dcdf); ground.visible = true; gl.setScissorTest(false); gl.setViewport(0, 0, W, H);

  street.children[0].visible = true;
  if (t >= C.end) return drawEnd(ctx, t);

  if (t < C.pitch) {
    const k1 = easeInOut(prog(t, 2.5, 4.4)), k2 = easeInOut(prog(t, C.billion - .1, C.billion + 2.0)), k3 = easeInOut(prog(t, C.trillion + .4, C.trillion + 3.4));
    let s = mixShot(S.hook, S.carry, k1); s = mixShot(s, S.billion, k2); s = mixShot(s, S.trillion, k3);
    const isT = t > C.build - .2; show({ mil: t < C.billion + 1.6 || t < C.trillion + 1.5, bil: t > C.billion + .3 && t < C.build + .05, tri: isT, street: t > C.trillion + .6, hero: t > 2.45 });
    // props step aside as the money grows
    const heroX = track([{ t: 0, v: .56 }, { t: C.billion, v: .56 }, { t: C.billion + 1.6, v: B / 2 + .75 }, { t: C.trillion, v: B / 2 + .75 }, { t: C.trillion + 2.4, v: T / 2 + 2.4 }], t);
    hero.position.set(heroX, 0, track([{ t: 0, v: .05 }, { t: C.billion, v: .05 }, { t: C.billion + 1.6, v: B / 2 - .2 }, { t: C.trillion, v: B / 2 - .2 }, { t: C.trillion + 2.4, v: T / 2 + 1.6 }], t)); hero.rotation.y = .25;
    const spread = easeInOut(prog(t, C.weight + .1, C.weight + 1)) * (1 - easeInOut(prog(t, 9.6, 10.6))); setMillion(t, spread);
    million.position.set(-track([{ t: C.billion, v: 0 }, { t: C.billion + 1.6, v: B / 2 + .32 }], t), 0, track([{ t: C.billion, v: 0 }, { t: C.billion + 1.6, v: B / 2 - .1 }], t)); million.rotation.y = .12 + .06 * Math.sin(t * .6);
    million.rotation.y *= 1 - k2;
    const gk = prog(t, C.billion + .5, C.billion + 2.2), g = settle(easeOut(gk)); billion.scale.set(1, Math.max(.001, g), 1);
    if (isT) setCells(t, 'build'); billion.position.set(0, 0, 0);
    aim(s, .012 * t + .10 * Math.sin(t * .22), W / H);
    gl.render(scene, cam); ctx.drawImage(gl.domElement, 0, 0);

    const n1 = t < C.billion ? 6 : 0;
    if (t < 2.35) { const a = window01(t, -1, 2.35, .1, .25); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; fitLine(ctx, 'How big is', 70, 330, 600, 142, 900); fitLine(ctx, 'a trillion?', 66, 520, 945, 196, 900); ctx.restore(); }
    else if (n1) { bigNumber(ctx, '$1,000,000', prog(t, 4.0, 4.3)); note(ctx, 'in $100 bills, packed tight', prog(t, 4.2, 4.5)); }
    else if (t < C.trillion) { bigNumber(ctx, '$1' + commas(Math.round(6 + 3 * prog(t, C.billion, C.billion + .9))), 1); note(ctx, '1,000 × one million', prog(t, C.billion + .9, C.billion + 1.3)); }
    else { bigNumber(ctx, '$1' + commas(Math.round(9 + 3 * prog(t, C.trillion, C.trillion + 1))), 1); note(ctx, '1,000 × one billion', prog(t, C.trillion + 1, C.trillion + 1.4)); }

    const kd = window01(t, 3.7, 5.3, .8, .2); if (kd > 0) { const hw = M / 2; const p = million.position; dimension(ctx, project(p.x - hw - .06, 0, p.z + hw), project(p.x - hw - .06, M, p.z + hw), '22 cm', '8.8 inches', kd, -1); }
    if (t > C.weight + .9 && t < 10) { const a = window01(t, C.weight + .9, 9.9, .35, .3); ctx.save(); ctx.globalAlpha = a; const [bx, by] = project(million.position.x, M * 2.35, 0); ctx.fillStyle = INK; ctx.textAlign = 'center'; setFont(ctx, 50, 800, 'semi-condensed'); ctx.fillText('10,000 bills', bx, by - 70); setFont(ctx, 38, 550); ctx.fillText('10 kg · 22 lb', bx, by - 22); ctx.restore(); }
    const kb = window01(t, C.billion + 2.4, C.trillion + .3, .9, .25); if (kb > 0) { const h = B / 2; dimension(ctx, project(h + .02, 0, h + .02), project(h + .02, B, h + .02), '2.24 m', feetInches(B), kb, -1); }
    const kt = window01(t, C.build + 4.5, C.pitch + .5, .9, .25); if (kt > 0) { const h = T / 2; dimension(ctx, project(h + 1.2, 0, h), project(h + 1.2, T, h), '22.4 m', '73.6 ft', kt, 1); }
  } else if (t < C.spend) {
    show({ pitch: true }); const L2 = PITCH.l / 2, W2 = PITCH.w / 2;
    const wide = P(4, 3, 0, 300, 1.36, .52), low = P(L2 - .1, .92, W2 + .1, 9.6, 1.0, .125);
    const k = easeInOut(prog(t, C.rise - 1.0, C.rise + 1.7)); aim(mixShot(wide, low, k), .02 * (t - C.pitch) * (1 - k) + .012 * (t - C.rise) * k, W / H);
    const d1 = pitchDepth(1e9), d2 = pitchDepth(1e12), carpet = easeInOut(prog(t, C.pitch + .7, C.pitch + 2.4)), up = easeInOut(prog(t, C.rise + .9, C.rise + 3.0));
    slab.visible = carpet > 0; const depth = Math.max(.02, lerp(d1, d2, up)); slab.scale.set(Math.max(.001, carpet), depth, 1); slab.position.set(-PITCH.l / 2 * (1 - carpet), depth / 2 + .012, 0);
    const mats = slab.material as THREE.MeshStandardMaterial[]; for (const i of [0, 1, 4, 5]) if (mats[i].map) mats[i].map!.repeat.y = Math.max(.02, depth / d2);
    heroPitch.position.set(L2 + .62, 0, W2 - .75); heroPitch.rotation.y = 1.1;
    gl.render(scene, cam); ctx.drawImage(gl.domElement, 0, 0);
    bigNumber(ctx, '$1' + commas(Math.round(9 + 3 * prog(t, C.rise - .3, C.rise + .6))), prog(t, C.pitch, C.pitch + .3));
    note(ctx, 'spread over one soccer pitch', prog(t, C.pitch + .3, C.pitch + .7));
    const ka = window01(t, C.pitch + 2.4, C.rise - .6, .4, .2); if (ka > 0) { ctx.save(); ctx.globalAlpha = ka; ctx.fillStyle = INK; ctx.textAlign = 'left'; setFont(ctx, 92, 850, 'semi-condensed'); ctx.fillText('1.6 mm deep', 70, 560); ctx.restore(); }
    const kr = window01(t, C.rise + 3.0, C.spend + .5, .8, .2); if (kr > 0) dimension(ctx, project(L2, .01, 400 + W2 + .16), project(L2, d2 + .01, 400 + W2 + .16), '1.58 m', '5 ft 2 in deep', kr, -1);
  } else {
    show({ tri: true, street: true, hero: true }); hero.position.set(T / 2 + 2.4, 0, T / 2 + 1.6);
    const y80 = 80 * easeInOut(prog(t, C.gone, C.gone + 3.2)), total = yearsToSpend(1e12), k2 = prog(t, C.all, C.end - .7), years = k2 > 0 ? expLerp(80, total, easeInOut(k2)) : y80;
    setCells(t, 'spend', Math.min(1000, spentCubes(years)));
    const near: Shot = { tx: 1, ty: 13.2, tz: 0, dist: 138, az: .60, el: .34 }, far: Shot = { ...S.trillion, el: .34, ty: 13.0, dist: 138, az: .66 }; aim(mixShot(near, far, easeInOut(prog(t, C.all, C.all + 2))), .016 * (t - C.spend));
    gl.render(scene, cam); ctx.drawImage(gl.domElement, 0, 0);
    ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; const a = prog(t, C.spend, C.spend + .35); ctx.save(); ctx.globalAlpha = a; const yr = Math.round(years).toLocaleString('en-US'); setFont(ctx, 190, 900, 'semi-condensed'); ctx.fillText(yr, 66, 372); const w = ctx.measureText(yr).width; setFont(ctx, 76, 800, 'semi-condensed'); ctx.fillText(Math.round(years) === 1 ? 'year' : 'years', 66 + w + 24, 372); ctx.restore(); note(ctx, 'of spending $1 million every day', prog(t, C.spend + .3, C.spend + .7));
    const kl = window01(t, C.gone + 3.0, C.all + .1, .35, .25); if (kl > 0) { ctx.save(); ctx.globalAlpha = kl; setFont(ctx, 50, 800, 'semi-condensed'); ctx.fillStyle = INK; ctx.fillText('$29 billion spent. $971 billion to go.', 72, 508); ctx.restore(); }
  }
  caption(ctx, t);
}

function drawEnd(ctx: CanvasRenderingContext2D, t: number) {
  const rows = [
    { at: C.end, big: 'A backpack', num: '$1 million', set: () => { show({ mil: true, hero: true }); setMillion(t, 0); million.position.set(-.1, 0, 0); million.rotation.y = .2; hero.position.set(.42, 0, -.1); hero.rotation.y = .25; }, shot: { tx: -.42, ty: .86, tz: .1, dist: 4.3, az: .4, el: .1 } as Shot },
    { at: C.end + 2.2, big: 'A shed', num: '$1 billion', set: () => { show({ bil: true, hero: true }); billion.scale.setScalar(1); hero.position.set(B / 2 + .75, 0, B / 2 - .2); }, shot: { tx: -.62, ty: 1.22, tz: .7, dist: 6.6, az: .5, el: .12 } as Shot },
    { at: C.end + 4.2, big: 'A building', num: '$1 trillion', set: () => { show({ tri: true, street: true, hero: true }); street.children[0].visible = false; setCells(t, 'full'); hero.position.set(T / 2 + 2.4, 0, T / 2 + 1.6); }, shot: { tx: -15.5, ty: 13, tz: 8, dist: 74, az: .5, el: .1 } as Shot },
  ];
  ctx.fillStyle = '#d5dcdf'; ctx.fillRect(0, 0, W, H); const top = 190, h = 430, gap = 10;
  gl.setScissorTest(true);
  rows.forEach((r, i) => {
    const k = easeOut(prog(t, r.at, r.at + .55)); if (k <= 0) return; r.set(); aim(r.shot, .02 * (t - r.at), W / h);
    gl.setViewport(0, 0, W, h); gl.setScissor(0, 0, W, h); gl.render(scene, cam);
    const y = top + i * (h + gap); ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip(); ctx.drawImage(gl.domElement, 0, H - h, W, h, (1 - k) * W * .25, y, W, h); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp01(k * 2 - .8); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; setFont(ctx, 40, 600); ctx.fillText(r.num, 70, y + 74); setFont(ctx, 84, 900, 'semi-condensed'); ctx.fillText(r.big, 68, y + 156); ctx.restore();
  });
  gl.setScissorTest(false);
  const a = prog(t, C.end + 4.6, C.end + 5.2); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.textAlign = 'left'; setFont(ctx, 27, 550); ['Note size: US Bureau of Engraving and Printing. Pitch 105 × 68 m: FIFA.', 'Assumes new $100 notes packed with no gaps. Animation: original 3D.'].forEach((l, i) => ctx.fillText(l, 70, top + 3 * (h + gap) + 52 + i * 38)); ctx.restore(); }
}

export const film: Film = { id: 'scale-theory', title: 'How big is a trillion?', duration: D, fps: 30, W, H, captions, sources: ['channels/PILOT_FACTS.md'], init, draw };
