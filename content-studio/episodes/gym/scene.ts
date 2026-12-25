import * as THREE from 'three';
import { BRAND } from '../../src/studio/brand.ts';
import type { Hud } from '../../src/studio/hud.ts';
import { canvasTexture, hash, noiseTexture, Parts, SHIRTS, SKINS, tree } from '../../src/studio/kit.ts';
import { clamp01, eye, follow, go, inOut, lerp, prog, smooth, spring, sway, type Move } from '../../src/studio/motion.ts';
import type { Shoot } from '../../src/studio/scene.ts';
import type { Stage } from '../../src/studio/stage.ts';
import { till } from '../_kit/shop.ts';
import { T } from './episode.ts';
import { ALONE, DAILY, GAP, GYMS, LINE_MILES, MEMBERS, MONTH, PRICE, ROOM, WAITING } from './facts.ts';

/* Metres. The gym is 43 m square (20,000 sq ft) with its front at +z. Every member is one figure. */
const B = BRAND['shop-math'], W = 43.1, N = MEMBERS, ROWN = 98, ROWD = 1.07, LOT = 28, GX = 49, GZ = 49, ORANGE = '#ef6a2e';
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

export default function make(stage: Stage): Shoot {
  const { scene } = stage; stage.look = { ...stage.look, exposure: 1.02, contrast: 1.08, saturation: 1.1, vignette: .24, grain: .02, bloom: .10 };
  scene.environment = stage.environment(s => { s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.MeshBasicMaterial({ color: '#b9d2e4', side: THREE.BackSide }))); const f = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: '#b9a98c' })); f.rotation.x = -Math.PI / 2; f.position.y = -6; s.add(f); const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 10, 8) })); sun.position.set(-22, 28, 20); s.add(sun); }, .03);
  scene.background = new THREE.Color('#bfd8e6'); scene.fog = new THREE.Fog(0xbfd8e6, 500, 1500);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: .8, ...o });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), std({ map: noiseTexture(512, (v, i) => { const k = 206 + 14 * v + 10 * (hash(i * 1.3) - .5); return [k, k - 14, k - 40]; }, 9, 6, 4, { repeat: [70, 70] }), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground);
  const lotT = canvasTexture(1024, 1024, (c, w, h) => { c.fillStyle = '#8c8f90'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60000; i++) { c.fillStyle = hash(i * 7) > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; c.fillRect(hash(i) * w, hash(i + .5) * h, 2, 2); } c.fillStyle = 'rgba(245,240,225,.75)'; for (let r = 0; r < 4; r++) for (let i = 0; i <= 24; i++) c.fillRect(i * w / 24 - 2, 60 + r * 250, 4, 130); });
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(74, 86), std({ map: lotT, roughness: .95 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, -.02, 24 + 43); lot.receiveShadow = true; scene.add(lot);
  const green = new Parts(); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (44 + 26 * hash(i * 3)), z = -40 + 160 * hash(i * 7); green.join(tree(7 + 4 * hash(i), i, '#6a9440'), { x, z }); } const trees = green.mesh({ roughness: 1 }); scene.add(trees);

  /* ---- the building, roof off ---- */
  const floorT = canvasTexture(1024, 1024, (c, w, h) => { c.fillStyle = '#38474d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40000; i++) { c.fillStyle = `rgba(${hash(i * 3) > .5 ? '255,255,255' : '0,0,0'},.05)`; c.fillRect(hash(i) * w, hash(i + .5) * h, 3, 3); } c.fillStyle = ORANGE; c.fillRect(470, 0, 84, h); c.fillStyle = '#fdf6e6'; c.fillRect(462, 0, 6, h); c.fillRect(556, 0, 6, h); });
  const shell = () => { const g = new THREE.Group(), p = new Parts(), H = 4.6, wall = '#f3ead6'; p.box(W, H, .5, wall, { z: -W / 2 }, .05); for (const s of [-1, 1]) { p.box(.5, H, W, wall, { x: s * W / 2 }, .05); p.box(.56, .5, W + .5, ORANGE, { x: s * W / 2, y: H }, .04); p.box(W / 2 - 4, .9, .4, wall, { x: s * (W / 4 + 2), z: W / 2 }, .04); for (let i = 0; i < 5; i++) p.box(.22, H, .3, '#2c3a40', { x: s * (4 + i * 4.35), z: W / 2 }, .02); } p.box(W + .5, .5, .56, ORANGE, { y: H, z: -W / 2 }, .04).box(W + .5, .6, .6, ORANGE, { y: H - .1, z: W / 2 }, .04); const m = p.mesh({ roughness: .75 }), f = new THREE.Mesh(new THREE.BoxGeometry(W, .12, W), std({ map: floorT, roughness: .7 })); f.position.y = 0; f.receiveShadow = true; g.add(m, f); return g; };
  const kit = new Parts(); for (let r = 0; r < 3; r++) for (let i = 0; i < 17; i++) { const s = i % 2 ? 1 : -1, x = s * (4.6 + Math.floor(i / 2) * 1.95), z = -17 + r * 4.6; kit.box(.85, .22, 1.9, '#20272b', { x, y: .06, z }, 0).box(.08, 1.25, .08, '#b9bec2', { x: x - .36, y: .2, z: z - .8 }, 0).box(.08, 1.25, .08, '#b9bec2', { x: x + .36, y: .2, z: z - .8 }, 0).box(.82, .34, .1, ORANGE, { x, y: 1.35, z: z - .82 }, 0); } for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, x = s * (6 + Math.floor(i / 2) * 2.4), z = 4 + (i % 3) * 4.4; kit.box(.5, .42, 1.5, '#b3422b', { x, y: .06, z }, 0).box(1.9, .07, .07, '#c9cdd0', { x, y: 1.25, z: z - .55 }, 0); for (const k of [-1, 1]) kit.cyl(.28, .28, .12, '#17191a', { x: x + k * .85, y: 1.28, z: z - .55, rz: Math.PI / 2 }, 9); }
  const gyms = Array.from({ length: GYMS }, (_, i) => { const g = shell(), k = kit.mesh({ roughness: .5 }); g.add(k); const c = i === 0 ? 0 : 1 + (i - 1); const col = [0, -1, 1][c % 3], row = Math.floor(c / 3); g.position.set(col * GX, 0, row * GZ); scene.add(g); return { g, x: col * GX, z: row * GZ }; });
  // the sign: one face says $15, the other $272
  const face = (price: string) => canvasTexture(1536, 768, (c, w, h) => { c.fillStyle = '#17392c'; c.fillRect(0, 0, w, h); c.strokeStyle = ORANGE; c.lineWidth = 34; c.strokeRect(17, 17, w - 34, h - 34); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fdf6e6'; c.font = `800 250px ${B.font}`; c.fillText('GYM', w / 2, 270); c.fillStyle = B.accent; c.font = `800 370px ${B.font}`; (c as any).fontStretch = 'condensed'; c.fillText(price, w / 2, 590); c.fillStyle = '#fdf6e6'; c.font = `700 96px ${B.font}`; c.fillText('a month', w / 2, 696); });
  const fm = (p: string) => { const t = face(p); return new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }); }, side = std({ color: 0x17392c }), board = new THREE.Mesh(new THREE.BoxGeometry(15, 7.5, .5), [side, side, side, side, fm('$' + PRICE), fm('$' + Math.floor(ALONE))]); board.position.set(0, 10.0, W / 2 + .3); board.castShadow = true; scene.add(board); const posts = new Parts().cyl(.18, .18, 2.0, '#2c3a40', { x: -5, y: 4.6, z: W / 2 + .3 }).cyl(.18, .18, 2.0, '#2c3a40', { x: 5, y: 4.6, z: W / 2 + .3 }).mesh(); scene.add(posts);

  /* ---- everyone ---- */
  const inside = (k: number, seed: number): [number, number] => { const c = k % 20, r = Math.floor(k / 20) % 21; return [(c - 9.5) * 2.03 + (hash(seed) - .5) * .9, (r - 9.8) * 1.98 + (hash(seed + .5) - .5) * .9]; };
  const queue = (i: number): [number, number, number] => { const k = i - ROOM, r = Math.floor(k / ROWN), c = k % ROWN, d = r % 2 ? 1 : -1; return [d * (c - (ROWN - 1) / 2) * GAP, LOT + r * ROWD, d > 0 ? -Math.PI / 2 : Math.PI / 2]; };
  const lathe = (p: [number, number][], s: number) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), s), bodyHi = lathe([[0, .02], [.21, .02], [.235, .12], [.225, .55], [.24, 1.0], [.19, 1.26], [.09, 1.36], [0, 1.38]], 12), bodyLo = lathe([[.22, .02], [.235, 1.0], [.10, 1.36]], 5), headHi = new THREE.SphereGeometry(.185, 13, 9).translate(0, 1.53, 0), headLo = new THREE.SphereGeometry(.19, 5, 4).translate(0, 1.53, 0);
  const im = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, std({ roughness: .7 }), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const where = Array.from({ length: N }, (_, i) => { if (i < ROOM) { const [x, z] = inside(i, i); return Math.abs(x) < 9; } const [x, z] = queue(i); return z > 27 && z < 62 && Math.abs(x - 1) < 10; }), slotOf = new Int32Array(N), HI = where.filter(Boolean).length; { let a = 0, b = 0; where.forEach((w, i) => { slotOf[i] = w ? a++ : b++; }); }
  const bh = im(bodyHi, HI), hh = im(headHi, HI), bl = im(bodyLo, N - HI), hl = im(headLo, N - HI); hl.castShadow = false; const pal = ['#c8452f', '#fdf6e6', '#3f7cac', '#e8a92c', '#2f6b52', '#25303b', '#e58a6f', '#7f9fb5'];
  for (let i = 0; i < N; i++) { const c = new THREE.Color(pal[Math.floor(hash(i * 3 + 1) * 8)]).offsetHSL(0, 0, (hash(i * 5) - .5) * .08), s = new THREE.Color(SKINS[Math.floor(hash(i * 7 + 2) * SKINS.length)]); const j = slotOf[i]; if (where[i]) { bh.setColorAt(j, c); hh.setColorAt(j, s); } else { bl.setColorAt(j, c); hl.setColorAt(j, s); } } void SHIRTS;
  /** Where the people who do not fit stand: in front of the last row of gyms. */
  const WAIT = { x: 0, z: 5 * GZ + W / 2 + 13 };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), GONE = new THREE.Matrix4().makeScale(0, 0, 0), stays = (i: number) => hash(i * 11 + 4) < DAILY;
  function crowd(t: number, still: boolean) {
    for (let i = 0; i < N; i++) {
      const first = i < ROOM; let x: number, z: number, ry: number, y = 0, s = 1; const [ix, iz] = inside(i, i), h1 = hash(i * 13);
      if (first) { x = ix; z = iz; ry = h1 * 6.28; } else [x, z, ry] = queue(i);
      if (t > T.build && t < T.pay - .1) { const w = i - GYMS * ROOM, gy = w < 0 ? gyms[Math.floor(i / ROOM)] : WAIT, [gx, gz] = w < 0 ? inside(i % ROOM, i) : [(w % 12 - 5.5) * 1.7, Math.floor(w / 12) * 1.9], st = T.build + .15 + 1.0 * hash(i * 17), k = smooth(prog(t, st, st + 1.4)); if (!first) { x = lerp(x, gy.x + gx, k); z = lerp(z, gy.z + gz, k); y = Math.sin(k * Math.PI) * 7 + Math.abs(Math.sin(k * 30)) * .1; ry = lerp(ry, w < 0 ? h1 * 6.28 : Math.PI, k); }
        if (!stays(i)) { const a = T.home + (T.homeEnd - T.home - .4) * hash(i * 19), f = prog(t, a, a + .35); if (f >= 1) { put(i, GONE); continue; } y += f * f * 5; s = 1 - f * f; } }
      if (t >= T.pay - .1 && t < T.only + 3) { const inn = go(t, T.pay - .1 + .5 * h1, T.pay + .3 + .5 * h1); if (!stays(i) || !first) s = inn; if (!first) { const a = T.only + .55 * hash(i * 19), f = prog(t, a, a + .4); if (f >= 1) { put(i, GONE); continue; } y += f * f * 6; s *= 1 - f * f; } }
      if (t >= T.only + 3 && !first) { const f = go(t, T.back + .3 * h1, T.back + .5 + .3 * h1); if (f <= 0) { put(i, GONE); continue; } s = f; }
      const pay = t > T.pay && t < T.payEnd + .3 ? prog(t, throwAt(i), throwAt(i) + .25) : 0, re = first && t > T.refill && t < T.refillEnd ? Math.abs(Math.sin((t - T.refill) * 11 + h1 * 6)) * .5 : 0; y += Math.sin(pay * Math.PI) * .5 + re;
      const bob = still ? 0 : .025 * Math.sin(t * (3 + 2 * h1) + i), run = first && iz < -6 ? Math.abs(Math.sin(t * 9 + i)) * .09 : 0; s3.set(s * (1 - bob), s * (.93 + .14 * hash(i * 23)) * (1 + bob), s * (1 - bob)); p3.set(x, y + run + (first || t > T.build ? .06 : 0), z); m4.compose(p3, q.setFromEuler(e3.set(0, ry + .25 * Math.sin(t * .7 + i), 0)), s3); put(i, m4);
    }
    for (const m of [bh, hh, bl, hl]) m.instanceMatrix.needsUpdate = true;
  }
  function put(i: number, m: THREE.Matrix4) { const j = slotOf[i]; if (where[i]) { bh.setMatrixAt(j, m); hh.setMatrixAt(j, m); } else { bl.setMatrixAt(j, m); hl.setMatrixAt(j, m); } }

  /* ---- one coin is $15 ---- */
  const SX = 25.8, SZ = 33, CN = 9, CR = .62, CH = .22, coinG = new THREE.CylinderGeometry(CR, CR, CH * .94, 14), coins = new THREE.InstancedMesh(coinG, new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: .34, metalness: .55 }), N); coins.castShadow = coins.receiveShadow = true; coins.frustumCulled = false; scene.add(coins);
  const rank = Array.from({ length: N }, (_, i) => i).sort((a, b) => hash(a * 29 + 3) - hash(b * 29 + 3)), order = new Int32Array(N); rank.forEach((i, k) => { order[i] = k; });
  const throwAt = (i: number) => T.pay + .7 + (T.payEnd - T.pay - 1.5) * Math.pow(order[i] / N, .85), slot = (k: number): [number, number, number] => { const l = Math.floor(k / (CN * CN)), c = k % (CN * CN); return [SX + (c % CN - (CN - 1) / 2) * CR * 2.04, .05 + (l + .5) * CH, SZ + (Math.floor(c / CN) - (CN - 1) / 2) * CR * 2.04]; };
  let paid = 0;
  function money(t: number) {
    paid = 0; const on = t > T.pay && t < T.back + 1.2; coins.visible = on; if (!on) return;
    for (let i = 0; i < N; i++) { const k = order[i], [cx, cy, cz] = slot(k); let a: number, from: number;
      if (t < T.only) { a = throwAt(i); from = i; } else { a = T.refill + (T.refillEnd - T.refill - .8) * k / N; from = i % ROOM; }
      let x = cx, y = cy, z = cz, s = 1, tilt = 0; const f = t > T.only && k < ROOM ? 1 : prog(t, a, a + .8);
      if (t < T.only || t >= T.refill) { if (f <= 0) { coins.setMatrixAt(k, GONE); continue; } if (f < 1) { const [ix, iz] = from < ROOM ? inside(from, from) : [0, 0], [px, pz] = from < ROOM ? [ix, iz] : queue(from); x = lerp(px, cx, f); z = lerp(pz, cz, f); y = lerp(1.6, cy, f) + Math.sin(f * Math.PI) * (12 + 6 * hash(i)); tilt = (1 - f) * 12; s = Math.min(1, f * 5); } else paid++; }
      else if (k < ROOM) paid++; else { const f2 = prog(t, T.only + .3 + .7 * (1 - k / N), T.only + .8 + .7 * (1 - k / N)); if (f2 >= 1) { coins.setMatrixAt(k, GONE); continue; } y = cy - f2 * f2 * cy * 1.0; s = 1 - f2; paid += f2 > .5 ? 0 : 1; }
      m4.compose(p3.set(x, y, z), q.setFromEuler(e3.set(tilt, 0, tilt * .7)), s3.setScalar(s)); coins.setMatrixAt(k, m4); }
    coins.instanceMatrix.needsUpdate = true;
  }

  const moves: Move[] = [
    { t: 0, shot: { x: 1, y: 4.4, z: 36, d: 25, az: .16, el: .10 } },
    { t: T.up, in: 2.8, zoom: true, shot: { x: 0, y: 6, z: 34, d: 325, az: .20, el: .66 }, drift: { az: .02, d: -3 } },
    { t: T.in, in: 2.2, zoom: true, shot: { x: 0, y: 3, z: -4, d: 156, az: -.16, el: .78 }, drift: { az: -.02, d: -2 } },
    { t: T.line - .1, in: 2.2, shot: { x: 0, y: 4, z: 52, d: 325, az: -.20, el: .86 }, drift: { az: .02 } },
    { t: T.build - .1, in: 2.6, shot: { x: 0, y: 10, z: 126, d: 720, az: .22, el: .92 }, drift: { az: .012, d: -4 } },
    { t: T.build + 1.9, in: 1.3, zoom: true, shot: { x: 0, y: 2, z: WAIT.z + 2, d: 118, az: .16, el: .52 }, drift: { az: -.012, d: -2 } },
    { t: T.home + .1, in: 2.6, zoom: true, shot: { x: 0, y: 2, z: 40, d: 330, az: .10, el: .80 }, drift: { az: -.01 } },
    { t: T.pay - .3, in: 1.8, shot: { x: 11, y: 9, z: 36, d: 205, az: .34, el: .42 }, drift: { az: -.022, d: 2 } },
    { t: T.only - .1, in: 2.4, shot: { x: 12.5, y: 5, z: 24, d: 176, az: .20, el: .34 }, drift: { az: -.015 } },
    { t: T.back - .5, in: 2.4, shot: { x: 0, y: 5.2, z: 26, d: 47, az: Math.PI + .12, el: .11 }, drift: { az: -.012, d: .5 } },
    { t: 40.8, in: 2.6, shot: { x: 1, y: 4.4, z: 36, d: 25, az: Math.PI * 2 + .16, el: .10 } },
  ];
  function pose(t: number, v: string) {
    if (v === 'price' && t < T.in) t = t < 2.6 ? lerp(T.refill + .9, T.refillEnd + .3, prog(t, -.1, 2.1)) + t * .05 : 24.4 + (t - 2.6) * .2;
    const s = follow(moves, t), [wx, wy] = sway(t, .0022), [ex, ey, ez] = eye(s); stage.aim(ex + wx * s.d, Math.max(1.5, ey + wy * s.d), ez, s.x, s.y, s.z, 26); stage.cam.near = Math.max(1, s.d * .1); stage.cam.far = s.d + 1500; stage.lens.focus = s.d; stage.lens.aperture = s.d < 60 ? s.d * .003 : 0; stage.lens.shutter = .5;
    stage.sun = { az: -.75, el: .80, color: '#fff0d8', power: 4.0, size: .03 }; stage.dome = { color: '#bcd6ee', power: 1.25, env: .5 }; stage.focusArea = { x: s.x, y: 2, z: s.z, r: Math.max(26, Math.min(200, s.d * .30)) };
    gyms.forEach(({ g }, i) => { const a = T.build + .05 + i * .10, k = i ? spring(t, a, .6) * (1 - go(t, T.pay - 1.1 + .02 * i, T.pay - .4 + .02 * i)) : 1; g.visible = k > .002; g.scale.set(1, Math.max(.002, k), 1); if (i) g.position.y = -.06 * (1 - k); });
    const rows = 1 - go(t, T.build - .2, T.build + .5) + go(t, T.pay - .8, T.pay - .2); lot.visible = rows > .5; trees.visible = t < T.build - .1 || t > T.pay - .4;
    const flip = go(t, T.refillEnd - .55, T.refillEnd + .1) - go(t, T.back + 4.2, T.back + 4.3); board.rotation.y = Math.PI * flip; crowd(t, false); money(t);
  }
  function overlay(h: Hud, t: number, v: string) {
    if (v === 'price' && t < T.in) { const two = t > 2.6; till(h, { label: two ? 'WHAT IT COSTS' : 'WHAT IT SHOULD COST', value: two ? '$15' : '$' + Math.round(lerp(15, 272, prog(t, 0, 1.7))), right: 'a month', color: two ? B.gain : B.loss, pop: two ? 1 - spring(t, 2.6, .4) : 0 }); return; }
    const note = (s: string, a: number) => { if (a <= 0) return; const c = h.c, w = Math.min(850, h.width(s, { font: B.font, weight: 600, stretch: 'condensed', size: 34 })); c.save(); c.globalAlpha = a * .8; c.fillStyle = '#0f1d18'; c.beginPath(); c.roundRect(54, 526, w + 60, 52, 14); c.fill(); c.restore(); h.text(s, 84, 564, { font: B.font, weight: 600, stretch: 'condensed', size: 34, color: '#fdf6e6', alpha: a, fit: 850 }); };
    if (t < T.in + .5) { till(h, { label: 'MEMBERS OF ONE GYM', value: '7,260', alpha: prog(t, .2, .4) * (1 - prog(t, T.in + .3, T.in + .5)), pop: 1 - spring(t, .2, .4) }); note('An average Planet Fitness club, September 2026', inOut(t, 1.2, T.in + .4)); return; }
    if (t < T.line + .3) { till(h, { label: 'ROOM FOR, AT ONCE', value: '400', alpha: prog(t, T.in + .5, T.in + .7) * (1 - prog(t, T.line + .1, T.line + .3)), color: B.accent }); note('Illustrative: 20,000 sq ft, at 50 sq ft a person', inOut(t, T.in + 1, T.line + .2)); return; }
    if (t < T.build + .2) { const k = smooth(prog(t, T.line + .3, T.line + 2.7)); till(h, { label: 'LENGTH OF THE LINE', value: `${(LINE_MILES * k).toFixed(1)} miles`, alpha: prog(t, T.line + .3, T.line + .5) * (1 - prog(t, T.build, T.build + .2)) }); note('6,860 people, two feet apart', inOut(t, T.line + 1, T.build + .1)); return; }
    if (t < T.home - .3) { const n = 1 + gyms.filter((_, i) => i && t > T.build + .2 + i * .10).length; const w = t > T.build + 2.3; till(h, { label: w ? `${GYMS} GYMS, ${(GYMS * ROOM).toLocaleString('en-US')} PEOPLE INSIDE` : 'GYMS, WITH 400 IN EACH', value: w ? `${WAITING} waiting` : String(n), color: w ? B.loss : undefined, pop: w ? 1 - spring(t, T.build + 2.3, .4) : 0, alpha: prog(t, T.build + .2, T.build + .4) * (1 - prog(t, T.home - .5, T.home - .3)) }); return; }
    if (t < T.pay - .1) { const k = prog(t, T.home + .1, T.homeEnd); till(h, { label: 'GOING ON AN AVERAGE DAY', value: `${Math.round(lerp(100, DAILY * 100, k))}%`, alpha: prog(t, T.home - .3, T.home - .1) * (1 - prog(t, T.pay - .3, T.pay - .1)), color: k >= 1 ? B.loss : undefined }); note('US average, all gyms: 78.5 days a year each', inOut(t, T.home + .5, T.pay - .2)); return; }
    if (t < T.back + .1) { const a = prog(t, T.pay + .1, T.pay + .3) * (1 - prog(t, T.back - .1, T.back + .1)), who = t < T.only ? 7260 : Math.round(lerp(7260, 400, clamp01((t - T.only - .1) / .8))), done = t >= T.refillEnd && t < T.back; const val = t > T.payEnd - .4 && t < T.only || done ? MONTH : paid * PRICE; till(h, { label: done ? 'SAME MONEY. $272 EACH.' : 'MONEY IN, A MONTH', value: usd(val), right: who.toLocaleString('en-US'), unit: 'members', alpha: a, color: t > T.only && !done ? B.loss : B.gain, pop: done ? 1 - spring(t, T.refillEnd, .4) : 0 }); note('If everyone has the $15 plan. One coin is $15.', inOut(t, T.pay + 1, T.only)); }
  }
  return { pose, overlay, samples: 8 };
}
