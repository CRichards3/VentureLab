import * as THREE from 'three';
import { BRAND } from '../../src/studio/brand.ts';
import type { Hud } from '../../src/studio/hud.ts';
import { canvasTexture, hash, Parts, tree } from '../../src/studio/kit.ts';
import { eye, follow, go, inOut, land, lerp, prog, spring, sway, type Move } from '../../src/studio/motion.ts';
import type { Shoot } from '../../src/studio/scene.ts';
import type { Stage } from '../../src/studio/stage.ts';
import { cafe, cupGeometry, pegPerson } from '../_kit/shop.ts';
import { HOOK_LAND, LAND, T } from './episode.ts';
import { balance, BILLS, BREAK_EVEN, COLS, CUM, DAY, LEFT, ROWS, WITH_OWNER } from './facts.ts';

/* A cross-section of a street. One unit is one cup across; the pit is exactly 13 cups wide and 20 deep. */
const B = BRAND['shop-math'], PX = .93, PY = 1.175, PW = COLS * PX, PH = ROWS * PY, ZC = -.62, HX = 300;
const money = (n: number) => (n < 0 ? '−$' : '+$') + Math.abs(n).toFixed(2);
const slot = (i: number): [number, number, number] => i < BREAK_EVEN ? [((i % COLS) - (COLS - 1) / 2) * PX, -PH + Math.floor(i / COLS) * PY, ZC] : (() => { const j = i - BREAK_EVEN; return [((j % COLS) - (COLS - 1) / 2) * PX, Math.floor(j / COLS) * PY, ZC] as [number, number, number]; })();

export default async function make(stage: Stage): Promise<Shoot> {
  const { scene } = stage; stage.look = { ...stage.look, exposure: 1.0, saturation: 1.1, contrast: 1.07, vignette: .3 };
  scene.environment = stage.environment(s => { s.background = new THREE.Color(.42, .46, .5); const card = (x: number, y: number, z: number, w: number, h: number, c: [number, number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; card(-6, 6, 5, 5, 7, [7, 6.2, 5.2]); card(7, 3, 3, 2, 8, [3, 3.4, 4]); card(0, 9, 0, 9, 9, [1.8, 2, 2.3]); card(0, -7, 0, 14, 14, [.35, .26, .2]); });

  /* ---- sky and skyline ---- */
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, y0: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), new THREE.ShaderMaterial({ uniforms: skyU, depthWrite: false, vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform vec3 top,bot; varying float y; void main(){ gl_FragColor=vec4(mix(bot,top,smoothstep(-4.,34.,y)),1.); }' })); sky.position.set(0, 60, -90); scene.add(sky);
  const farMat = new THREE.MeshBasicMaterial({ color: 0x888888 }), far = new Parts(); for (let i = 0; i < 26; i++) far.box(4 + 4 * hash(i), 7 + 15 * hash(i * 3 + 1), 4, '#fff', { x: -62 + i * 5, y: -2, z: -55 - 8 * hash(i * 7) }, 0); const farM = new THREE.Mesh(far.geometry(), farMat); scene.add(farM);
  const winM = new THREE.MeshBasicMaterial({ color: 0 }), wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .5), winM, 520); { const m = new THREE.Matrix4(); let n = 0; for (let i = 0; i < 26 && n < 520; i++) { const w = 4 + 4 * hash(i), hh = 7 + 15 * hash(i * 3 + 1); for (let r = 0; r < hh - 2; r += 1.25) for (let k = -w / 2 + .6; k < w / 2 - .3; k += .95) if (hash(i * 97 + r * 13 + k * 7) > .62 && n < 520) { m.setPosition(-62 + i * 5 + k, r - .8, -55 - 8 * hash(i * 7) + 2.05); wins.setMatrixAt(n++, m); } } wins.count = n; wins.frustumCulled = false; scene.add(wins); }

  /* ---- the ground, cut open ---- */
  const soilTex = canvasTexture(1024, 2048, (c, w, h) => {
    const bands: [number, string][] = [[0, '#4a3527'], [.05, '#7a573b'], [.22, '#926a45'], [.40, '#7d6350'], [.60, '#6b5a50'], [.80, '#59504d'], [1, '#4a4648']];
    for (let i = 0; i < bands.length - 1; i++) { c.fillStyle = bands[i][1]; c.beginPath(); c.moveTo(0, h); c.lineTo(0, bands[i][0] * h); for (let x = 0; x <= w; x += 16) c.lineTo(x, bands[i][0] * h + (i ? 14 * Math.sin(x * .0123 + i * 2) + 9 * Math.sin(x * .0368 + i) : 0)); c.lineTo(w, h); c.fill(); }
    for (let i = 0; i < 70000; i++) { const x = hash(i) * w, y = hash(i + .5) * h, r = .6 + 2.6 * hash(i * 3); c.fillStyle = hash(i * 7) > .5 ? `rgba(255,225,190,${.16 * hash(i * 5)})` : `rgba(20,10,5,${.30 * hash(i * 5)})`; c.fillRect(x, y, r * 2.4, r); }
    for (let i = 0; i < 420; i++) { const x = hash(i * 1.7) * w, y = (.04 + .96 * hash(i * 2.3)) * h, r = 2.5 + 13 * Math.pow(hash(i * 3.1), 4); c.save(); c.translate(x, y); c.rotate(hash(i) * 3); c.scale(1, .62 + .2 * hash(i * 9)); c.fillStyle = 'rgba(25,14,8,.4)'; c.beginPath(); c.arc(1.5, 3, r, 0, 7); c.fill(); const g = 70 + 62 * hash(i * 4); c.fillStyle = `rgb(${g + 16},${g + 4},${g - 10})`; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,245,225,.22)'; c.beginPath(); c.arc(-r * .25, -r * .3, r * .5, 0, 7); c.fill(); c.restore(); }
  });
  const depth = PH + 26, soil = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 });
  const uvw = (g: THREE.BufferGeometry, x: number) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + x) / 26 + .5, 1 + (p.getY(i) - depth / 2) / depth); return g; };
  for (const s of [-1, 1]) { const w = 40, x = s * (PW / 2 + .34 + w / 2), m = new THREE.Mesh(uvw(new THREE.BoxGeometry(w, depth, 12), x), soil); m.position.set(x, -depth / 2 - .02, -6); m.receiveShadow = m.castShadow = true; scene.add(m); }
  { const under = new THREE.Mesh(uvw(new THREE.BoxGeometry(PW + .7, 25, 12), 0), soil); { const u = under.geometry.attributes.uv, p = under.geometry.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 26 + .5, (p.getY(i) + 12.5) / depth); } under.position.set(0, -PH - .35 - 12.5, -6); under.receiveShadow = true; scene.add(under); }
  // Concrete lining, with a depth mark for every $100.
  const wallMap = canvasTexture(1024, 2048, (c, w, h) => { c.fillStyle = '#8d8f88'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = hash(i) * w, y = hash(i * 1.9) * h, r = 90 + 260 * hash(i * 3), g = c.createRadialGradient(x, y, 0, x, y, r), k = hash(i * 7) > .5 ? '255,250,235' : '40,42,40'; g.addColorStop(0, `rgba(${k},.055)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); } for (let i = 0; i < 60000; i++) { c.fillStyle = hash(i * 7) > .5 ? 'rgba(255,255,250,.07)' : 'rgba(20,22,20,.10)'; c.fillRect(hash(i) * w, hash(i + .5) * h, 1 + 2 * hash(i * 3), 1 + 2 * hash(i * 9)); }
    for (let i = 0; i < 60; i++) { const x = hash(i * 4.3) * w, y = hash(i * 2.9) * h, l = 60 + 260 * hash(i * 8); const g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(45,42,36,.13)'); g.addColorStop(1, 'rgba(45,42,36,0)'); c.fillStyle = g; c.fillRect(x, y, 3 + 9 * hash(i * 6), l); }
    for (let y = 0; y <= h; y += h / 7) { c.fillStyle = 'rgba(30,32,30,.42)'; c.fillRect(0, y - 2, w, 5); c.fillStyle = 'rgba(255,255,245,.16)'; c.fillRect(0, y + 3, w, 3); } for (let i = 0; i <= 3; i++) { const x = i * w / 3; c.fillStyle = 'rgba(30,32,30,.42)'; c.fillRect(x - 2, 0, 5, h); } for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) { c.fillStyle = 'rgba(25,26,24,.55)'; c.beginPath(); c.arc((i + .5) * w / 6, (j + .5) * h / 14, 6, 0, 7); c.fill(); } });
  const conc = new THREE.MeshStandardMaterial({ map: wallMap, roughness: .92 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PW + .1, PH + .4), conc); back.position.set(0, -PH / 2 - .1, -1.25); back.receiveShadow = true; scene.add(back);
  const lining = new Parts(); for (const s of [-1, 1]) lining.box(.34, PH + .35, 1.5, '#b9b8ae', { x: s * (PW / 2 + .17), y: -PH - .35, z: -.7 }, .03); lining.box(PW + .68, .35, 1.5, '#a9a89e', { y: -PH - .35, z: -.7 }, .03); scene.add(lining.mesh({ roughness: .85 }));
  const marks = new Parts(); for (let d = 100; d < DAY; d += 100) { const y = -PH * d / DAY; marks.box(1.1, .07, .02, '#e9e6d8', { x: -PW / 2 + .6, y, z: -1.235 }, 0).box(1.1, .07, .02, '#e9e6d8', { x: PW / 2 - .6, y, z: -1.235 }, 0); } scene.add(marks.mesh({}, false));
  const depthLabel = canvasTexture(256, 1024, (c) => { c.clearRect(0, 0, 256, 1024); c.fillStyle = '#e9e6d8'; c.textAlign = 'right'; c.textBaseline = 'middle'; (c as any).fontStretch = 'condensed'; c.font = `800 40px ${B.font}`; for (let d = 100; d < DAY; d += 100) c.fillText('−$' + d, 240, 1024 * d / DAY - 22); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(PH / 4, PH), new THREE.MeshStandardMaterial({ map: depthLabel, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(PW / 2 - PH / 8 + .1, -PH / 2, -1.23); m.receiveShadow = true; scene.add(m); }
  // Pavement
  const pave = new Parts(); for (let i = -9; i < 9; i++) for (let j = 0; j < 3; j++) pave.box(2.36, .22, 1.5, new THREE.Color('#b8b1a2').offsetHSL(0, 0, (hash(i * 7 + j) - .5) * .06), { x: (i + .5) * 2.4, y: -.2, z: -2.05 - j * 1.54 }, .05); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) pave.box(2.36, .24, 1.3, '#9d978a', { x: s * (PW / 2 + .34 + 1.2 + i * 2.4), y: -.2, z: -.62 }, .05); pave.box(80, .2, 8, '#7d8a5c', { y: -.24, z: -10 }, 0); scene.add(pave.mesh({ roughness: .95 }));

  /* ---- the shop ---- */
  const shop = cafe({ name: 'COFFEE', w: 13.4 }); shop.group.position.set(0, 0, -5.2); scene.add(shop.group);
  for (const [x, z, h, s] of [[-9.6, -4.4, 8.5, 3], [10.2, -5.4, 9.5, 5]] as const) { const t = tree(h, s, '#6f8a45').mesh({ roughness: .95 }); t.position.set(x, 0, z); scene.add(t); }
  const owner = pegPerson({ shirt: '#1f5a45', apron: '#f3ead6', hair: '#3a2517', skin: '#c98f6b' }); scene.add(owner);

  /* ---- cups ---- */
  const N = WITH_OWNER, g = cupGeometry(26), mk = (geo: THREE.BufferGeometry, m: THREE.Material) => { const i = new THREE.InstancedMesh(geo, m, N); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; scene.add(i); return i; };
  const paper = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: .62 }), tint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6 }), lidM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .32 });
  const body = mk(g.body, paper), sleeve = mk(g.sleeve, tint), lid = mk(g.lid, lidM);
  for (let i = 0; i < N; i++) { const b = CUM.findIndex(c => i < c), c = new THREE.Color(b < 0 ? '#2fbf71' : BILLS[b].color); sleeve.setColorAt(i, c); lid.setColorAt(i, b === 4 ? c.clone().lerp(new THREE.Color('#5b6b78'), .35) : c.clone().multiplyScalar(.86)); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const put = (i: number, x: number, y: number, z: number, rx = 0, rz = 0, sq = 1, ry = 0) => { p3.set(x, y, z); q.setFromEuler(e3.set(rx, ry, rz)); s3.set(1 + (1 - sq) * .5, sq, 1 + (1 - sq) * .5); m4.compose(p3, q, s3); body.setMatrixAt(i, m4); sleeve.setMatrixAt(i, m4); lid.setMatrixAt(i, m4); };
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  let fall200 = -1;
  function cups(t: number, at: (i: number) => number, flight: (i: number) => number) {
    for (let i = 0; i < N; i++) {
      const l = at(i), f = flight(i), [x, y, z] = slot(i), ry = hash(i) * 6;
      if (t < l - f) { body.setMatrixAt(i, HIDE); sleeve.setMatrixAt(i, HIDE); lid.setMatrixAt(i, HIDE); continue; }
      if (t < l) { const k = (t - l + f) / f, sx = (hash(i + 3) - .5) * 1.2, a = 1 - k, top = 2.4 + .8 * hash(i + 8), hz = Math.min(1, k * 2.2), h = land(hz, 0, 1); // out of the door, over the edge, down
        const y1 = lerp(1.2, top, Math.sin(Math.min(1, k * 2.6) * 1.57)), yy = k < .34 ? y1 : lerp(top, y, Math.pow((k - .34) / .66, 1.75)); put(i, lerp(sx, x, h), yy, lerp(-4.6, z, h), a * (hash(i + 5) - .5) * 7, a * (hash(i + 6) - .5) * 7, 1, ry); }
      else { const b = prog(t, l, l + .22), hop = b < 1 ? .10 * Math.sin(b * Math.PI) * (1 - b) : 0, sq = 1 - .13 * Math.sin(Math.min(1, (t - l) / .1) * Math.PI); put(i, x, y + hop, z, 0, 0, sq, ry); }
    }
    if (fall200 >= 0 && fall200 < HOOK_LAND(199)) { const k = 1 - fall200 / HOOK_LAND(199); put(199, C200[0] - .25 * k, C200[1] + drop200(fall200), C200[2], .55 * k, -.5 * k, 1, hash(199) * 6 + k * 2.5); }
    for (const m of [body, sleeve, lid]) m.instanceMatrix.needsUpdate = true;
  }

  /* ---- one coffee, taken apart ---- */
  const G = cupGeometry(96, true), hero = new THREE.Group(); hero.position.x = HX; scene.add(hero); const add = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; hero.add(o); return o; };
  const kraft = canvasTexture(1024, 256, (c, w, h) => { c.fillStyle = '#bf8c54'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = hash(i) > .5 ? 'rgba(80,45,15,.10)' : 'rgba(255,230,190,.12)'; c.fillRect(hash(i * 2) * w, hash(i * 3) * h, 2 + 9 * hash(i * 5), 1); } for (let x = 0; x < w; x += 9) { c.fillStyle = 'rgba(70,38,12,.13)'; c.fillRect(x, 0, 3, h); } c.fillStyle = '#17392c'; for (const x of [256, 768]) { c.beginPath(); c.arc(x, 128, 88, 0, 7); c.fill(); } c.fillStyle = '#fdf6e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 62px ${B.font}`; (c as any).fontStretch = 'condensed'; for (const x of [256, 768]) { c.fillText('SHOP', x, 100); c.fillText('MATH', x, 160); } });
  const hBody = add(G.body, new THREE.MeshStandardMaterial({ color: 0xf7f1e4, roughness: .5, side: THREE.DoubleSide })), hSleeve = add(G.sleeve, new THREE.MeshStandardMaterial({ map: kraft, roughness: .85 })), hLid = add(G.lid, new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: .28 }));
  const liquid = new THREE.Group(); { const l = new THREE.Mesh(new THREE.CylinderGeometry(.385, .31, .72, 72), new THREE.MeshStandardMaterial({ color: 0x2a1208, roughness: .12 })); l.position.y = .52; const crema = new THREE.Mesh(new THREE.CylinderGeometry(.387, .385, .035, 72), new THREE.MeshStandardMaterial({ color: 0xb9743a, roughness: .35 })); crema.position.y = .895; l.castShadow = crema.castShadow = true; liquid.add(l, crema); hero.add(liquid); }
  const beanG = (() => { const s = new THREE.SphereGeometry(.075, 20, 14); const a = s.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, x * 1.35, y * .72 - (y > 0 && Math.abs(z) < .02 ? .018 : 0), z); } s.computeVertexNormals(); return s; })(), beans = new THREE.InstancedMesh(beanG, new THREE.MeshStandardMaterial({ color: 0x4a2410, roughness: .38 }), 34); beans.castShadow = true; beans.frustumCulled = false; hero.add(beans);
  const cardTex = canvasTexture(1024, 640, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b6ea3'); gr.addColorStop(1, '#174266'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(820, 120, 420, 0, 7); c.fill(); c.fillStyle = '#e4c069'; c.beginPath(); c.roundRect(90, 220, 150, 116, 18); c.fill(); c.strokeStyle = '#a3823a'; c.lineWidth = 5; c.strokeRect(140, 220, 50, 116); c.fillStyle = '#eaf3fa'; c.font = `700 62px ${B.mono}`; c.fillText('0000 0000 0000 0000', 90, 450); c.font = `800 54px ${B.font}`; c.fillText('SAMPLE CARD', 90, 560); });
  const cardG = new Parts().box(1.5, .94, .022, '#fff', {}, .01).geometry(); { const p = cardG.attributes.position, u = cardG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.5 + .5, p.getY(i) / .94); } const card = new THREE.Mesh(cardG, new THREE.MeshStandardMaterial({ map: cardTex, roughness: .3 })); card.castShadow = true; hero.add(card);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x174a38, roughness: 1 })); backdrop.position.set(HX, 0, -5); backdrop.receiveShadow = true; scene.add(backdrop);

  /* ---- light through the day: 0 dawn, .5 noon, 1 dusk ---- */
  const DAYK = [ // k, sky top, sky bottom, sun colour, sun power, az, el, dome colour, dome power, env, far colour
    [0, '#3d5f8f', '#f6b98c', '#ffb37a', 3.0, -1.15, .42, '#9db7dd', 1.15, .34, '#8f8aa0'],
    [.3, '#3f8fd0', '#cfe6f2', '#fff0d8', 4.0, -.75, .82, '#bcd8f0', 1.45, .42, '#a9c0cf'],
    [.6, '#3b88c9', '#d9e8ea', '#fff3df', 4.1, -.2, .95, '#bcd8f0', 1.45, .42, '#aabfcb'],
    [.82, '#5a6fa8', '#ffc37d', '#ffc184', 3.7, .55, .62, '#b7bfe0', 1.2, .36, '#a78f95'],
    [1, '#141f42', '#c8677a', '#ffae8a', 1.75, .62, .8, '#8a9ade', 1.5, .30, '#3c3a5e'],
  ] as [number, string, string, string, number, number, number, string, number, number, string][];
  const cA = new THREE.Color(), cB = new THREE.Color();
  function daylight(k: number) { let i = 1; while (i < DAYK.length - 1 && k > DAYK[i][0]) i++; const a = DAYK[i - 1], b = DAYK[i], f = prog(k, a[0], b[0]), mix = (x: string, y: string) => cA.set(x).lerp(cB.set(y), f); skyU.top.value.copy(mix(a[1], b[1])); skyU.bot.value.copy(mix(a[2], b[2])); stage.sun.color = mix(a[3], b[3]).clone(); stage.sun.power = lerp(a[4], b[4], f); stage.sun.az = lerp(a[5], b[5], f); stage.sun.el = lerp(a[6], b[6], f); stage.sun.size = .05; stage.dome.color = mix(a[7], b[7]).clone(); stage.dome.power = lerp(a[8], b[8], f); stage.dome.env = lerp(a[9], b[9], f); farMat.color.copy(mix(a[10], b[10])); shop.lights(prog(k, .78, .98)); const e = prog(k, .84, 1); winM.color.copy(farMat.color).lerp(cB.set('#ffd08a').multiplyScalar(1.1), e * .8); }

  /** A street view `h` units tall, framed so the roof sits just under the numbers. */
  const full = (h: number, az: number, el: number, o: object = {}) => ({ x: .3, y: 6.7 - .185 * h, z: 0, d: h * 2.166, az, el, ...o });
  const C200 = slot(199), drop200 = (t: number) => 9 * (1 - Math.pow(prog(t, -.25, HOOK_LAND(199)), 1.7));
  const moves: Move[] = [
    { t: 0, shot: { x: C200[0] + .1, y: C200[1] + .9, z: C200[2], d: 11, az: .42, el: .20 }, drift: { d: -1.0, az: -.05 } },
    { t: 1.12, in: 1.45, shot: full(29, .26, .10, { x: .5 }), drift: { d: -.5, az: -.02 } },
    { t: 2.75, in: 1.7, shot: full(44, .10, .06), drift: { d: .4 } },
    { t: T.hero, shot: { x: HX, y: .60, z: 0, d: 6.4, az: .42, el: .14 }, drift: { az: -.09, d: .50 } },
    { t: T.goods - .25, in: 1.0, shot: { x: HX, y: .66, z: 0, d: 12.2, az: .16, el: .08 }, drift: { az: -.03 } },
    { t: T.goods + 1.4, in: 1.0, shot: { x: HX, y: .58, z: 0, d: 7.9, az: .06, el: .10 }, drift: { az: -.03 } },
    { t: T.dawn, shot: full(25, .34, .13) },
    { t: T.dawn + .8, in: 3.0, shot: { x: .2, y: -PH + 3.3, z: 0, d: 42, az: .16, el: .07 }, drift: { d: -.35 } },
    { t: T.fill[0] + .3, in: 2.6, shot: { x: .1, y: -PH + 4.6, z: 0, d: 50, az: .06, el: .06 } },
    { t: T.fill[1] + .2, in: 5.4, shot: full(43, -.15, .07), drift: { az: -.006 } },
    { t: T.fill[2] + .3, in: 4.6, shot: full(32, .10, .08) },
    { t: T.tense, in: 2.4, shot: { x: 4.3, y: -.35, z: 0, d: 22, az: .26, el: .20 }, drift: { d: -1.0, az: .012 } },
    { t: T.last + .12, in: 1.4, shot: full(24, .20, .10), drift: { d: .4 } },
    { t: 39.84, in: 2.0, shot: { x: .9, y: 1.55, z: -3, d: 24, az: .10, el: .07 }, drift: { d: -.8 } }, // lean in on the owner
    { t: T.owner - .1, in: 1.6, shot: full(27, -.12, .09, { x: 3.1 }), drift: { az: .012 } },
    { t: T.stack + .2, in: 3.6, shot: full(31, .14, .08, { x: 2.2 }), drift: { az: .01 } },
    { t: T.stackEnd + .4, in: 2.8, shot: full(46, .08, .06, { x: 1.0, y: 6.7 - .165 * 46 }), drift: { d: -.3, az: -.008 } },
  ];
  const sway0 = (t: number) => sway(t, .003);

  function pose(t: number, v: string) {
    const opening = t < T.hero, hook = v === 'main' && opening, inHero = t >= T.hero && t < T.dawn; let s = follow(moves, t);
    if (hook) { moves[0].shot.y = C200[1] + .9 + .93 * drop200(t); s = follow(moves, t); }
    if (opening && v === 'guess') s = follow([{ t: 0, shot: full(24, .3, .1) }, { t: .9, in: 2.2, shot: full(42, .12, .06), drift: { d: -.5 } }], t);
    if (opening && v === 'nothing') s = follow([{ t: 0, shot: { x: .1, y: -7, z: -.62, d: 21, az: .02, el: 1.22 }, drift: { d: -.5 } }, { t: 1.1, in: 2.2, shot: full(42, .14, .07), drift: { d: -.5 } }], t);
    if (v === 'thumb') s = full(41, .14, .07);
    const [wx, wy] = sway0(t), [ex, ey, ez] = eye(s); stage.aim(ex + wx * s.d, ey + wy * s.d, ez, s.x, s.y, s.z, 26); stage.cam.near = Math.max(.1, s.d * .1); stage.cam.far = s.d + 220;
    stage.shiftY = inHero ? -.13 : 0; stage.shiftX = 0; stage.lens.focus = s.d; stage.lens.aperture = inHero ? .05 : s.d * .0022; stage.lens.shutter = .55;
    hero.visible = backdrop.visible = inHero; const street = !inHero; for (const o of [sky, farM, wins, back, lid, body, sleeve, shop.group]) o.visible = street;
    if (inHero) return poseHero(t);
    stage.look.exposure = 1; const day = opening ? .97 : t < T.fill[0] ? .02 : t < T.owner ? lerp(.04, 1, go(t, T.fill[0], T.fillEnd[4] + 1)) : 1; daylight(day);
    const r = Math.min(26, s.d * .30 + 3); stage.focusArea = { x: s.x, y: s.y + (s.d > 50 ? 0 : 0), z: -2, r };
    fall200 = hook ? Math.max(0, t) : -1; if (opening) cups(t, i => (v === 'main' ? HOOK_LAND(i) : v === 'thumb' ? -9 : i === 0 ? (v === 'guess' ? 2.3 : 1.9) : i === 1 && v === 'nothing' ? 4.1 : 99), i => (v === 'main' ? (i === 199 ? 1.5 : .7) : 1.5));
    else cups(t, i => (v === 'thumb' ? (i < BREAK_EVEN - 1 ? -9 : 99) : LAND[i]), i => (i === BREAK_EVEN - 1 ? .85 : i >= BREAK_EVEN ? .5 : i >= 57 && i < 221 ? .5 : .55));
    // The owner waits in the doorway, comes out at the end and looks up as the pile grows.
    const w = go(t, T.owner - .2, T.owner + 1.2) * (opening ? 0 : 1); owner.position.set(lerp(0, 7.9, w), Math.abs(Math.sin(w * 15)) * .12 * (w < 1 ? 1 : 0), lerp(-6.4, -1.4, go(w, 0, .6))); owner.rotation.y = lerp(0, -.5, w); owner.visible = !opening;
    shop.cheer(opening ? 0 : prog(t, T.last, T.last + .3));
  }
  function poseHero(t: number) {
    const burst = go(t, T.goods - .3, T.goods + .55) * (1 - go(t, T.goods + 1.5, T.goods + 2.3)), out = go(t, T.dawn - .55, T.dawn), a = t * .5 + 2.7 - 2.6 * Math.pow(1 - prog(t, T.hero, T.hero + 1.5), 3);
    hero.rotation.y = 0; { const k = prog(t, T.hero - .02, T.hero + .30), b = prog(t, T.hero + .30, T.hero + .62); hero.position.y = 3.4 * (1 - k * k) + .22 * Math.sin(b * Math.PI) * (1 - b * .5); const q = .10 * Math.sin(prog(t, T.hero + .29, T.hero + .45) * Math.PI); hero.scale.set(1 + q * .6, 1 - q, 1 + q * .6); } hero.position.y += -Math.pow(out, 2) * 6 + .02 * Math.sin(t * 1.4);
    hBody.position.y = -burst * .95; hBody.rotation.y = hLid.rotation.y = a; hSleeve.position.y = -burst * .32; hSleeve.rotation.y = a + burst * .7; liquid.position.y = burst * .28; hLid.position.y = burst * 1.0; hLid.rotation.z = burst * .20; hLid.rotation.x = burst * .16;
    for (let i = 0; i < 34; i++) { const h1 = hash(i), h2 = hash(i + 40), h3 = hash(i + 80), an = h1 * 6.28 + t * .35, r = (.45 + .45 * h2) * (.3 + .7 * burst), y = 1.42 + (h3 - .5) * .55 + .03 * Math.sin(t * 2 + i); m4.compose(p3.set(Math.cos(an) * r, lerp(.8, y, burst), Math.sin(an) * r * .7), q.setFromEuler(e3.set(h1 * 6 + t, h2 * 6 + t * .7, h3 * 6)), s3.setScalar(burst > .02 ? Math.min(1, burst * 1.4) : 0)); beans.setMatrixAt(i, m4); } beans.instanceMatrix.needsUpdate = true;
    const c = go(t, T.fee - .15, T.fee + .4), c2 = go(t, T.fee + .95, T.fee + 1.6); card.visible = c > 0 && c2 < 1; card.position.set(lerp(-3.4, -.62, c) - c2 * 3.4, .80 + .02 * Math.sin(t * 3), .75); card.rotation.set(-.10, .34, -.10); card.scale.setScalar(.66);
    stage.sun = { az: -.75, el: .75, color: '#ffe9cf', power: 3.6, size: .11 }; stage.dome = { color: '#cfe6dc', power: .85, env: .75 }; stage.focusArea = { x: HX, y: .6, z: 0, r: 4.4 };
  }

  /* ---- flat graphics ---- */
  const num = { font: B.font, weight: 800, stretch: 'condensed', shadow: .4 };
  function ledger(h: Hud, t: number, n: number, bal: number, a: number, label = 'TODAY') {
    if (a <= 0) return; const up = bal >= 0; h.scrim(0, 700, '10,16,22', .40 * a); { const c = h.c, big = label === 'BREAK-EVEN'; c.save(); c.globalAlpha = a * .86; c.fillStyle = '#0f1d18'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 30; c.beginPath(); c.roundRect(54, big ? 236 : 262, 916, big ? 278 : 252, 22); c.fill(); c.restore(); } h.text(label, 84, 322, { ...num, size: label === 'BREAK-EVEN' ? 84 : 46, weight: label === 'BREAK-EVEN' ? 800 : 700, color: label === 'BREAK-EVEN' ? B.gain : '#fdf6e6', alpha: a * .92, track: .04 });
    h.text(money(bal), 78, 474, { ...num, size: 178, fit: 610, color: up ? B.gain : B.loss, alpha: a }); const cx = 936; h.text(String(n), cx, 440, { ...num, size: 118, align: 'right', color: '#fdf6e6', alpha: a }); h.text(n === 1 ? 'cup' : 'cups', cx, 492, { ...num, size: 46, weight: 700, align: 'right', color: '#fdf6e6', alpha: a * .92 });
  }
  /** A paper ticket pinned to the pit at the level where its bill is paid. */
  function ticket(h: Hud, t: number, b: number, t0: number, a: number, y: number) {
    const k = land(t, t0, t0 + .5) * a; if (k <= .01) return; const [x0] = stage.toScreen(-PW / 2, 0, 0), c = h.c, w = 372, hh = 76, x = Math.max(72, x0 - 36) - (1 - k) * 480, bill = BILLS[b];
    if (y < 520 || y > 1700) return; if (y > 1180) y = y < 1290 ? lerp(1180, 1490, (y - 1180) / 110) : Math.max(1490, y); c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = '#fdf6e6'; c.beginPath(); c.moveTo(x, y - hh / 2); c.lineTo(x + w, y - hh / 2); for (let i = 1; i <= 8; i++) c.lineTo(x + w - (i % 2 ? 9 : 0), y - hh / 2 + hh * i / 8); c.lineTo(x, y + hh / 2); c.closePath(); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = bill.color; c.fillRect(x, y - hh / 2, 20, hh); c.restore();
    h.text(bill.name, x + 36, y + 14, { font: B.mono, size: 40, weight: 700, color: '#1c1c1a', free: true }); h.text('$' + Math.round(bill.month / 30), x + w - 26, y + 14, { font: B.mono, size: 40, weight: 700, color: '#1c1c1a', align: 'right', free: true });
  }
  function overlay(h: Hud, t: number, v: string) {
    if (t < T.hero) {
      if (v === 'main') { const n = Array.from({ length: 6 }, (_, i) => 198 + i).filter(i => HOOK_LAND(i) <= t).length + 198, hit = t > 2.9 ? 2.9 : HOOK_LAND(199), k = spring(t, hit, .5); h.c.save(); const z = 1 + (hit > 2 ? .09 : .05) * (t > hit ? 1 - k : 0); h.c.translate(540, 420); h.c.scale(z, z); h.c.translate(-540, -420); ledger(h, t, n, balance(n), 1, t < 0 ? '' : 'TODAY SO FAR'); h.c.restore(); }
      if (v === 'guess') { ledger(h, t, t > 2.3 ? 1 : 0, balance(t > 2.3 ? 1 : 0), 1, 'TODAY SO FAR'); const a = inOut(t, 2.7, 9, .2); if (a > 0) h.text('?', 540, 1120, { ...num, size: 520, align: 'center', alpha: a, color: '#fdf6e6', free: true }); }
      if (v === 'nothing') { h.scrim(0, 640, '10,16,22', .55); h.text('259 cups', 80, 440, { ...num, size: 170, fit: 850, color: '#fdf6e6' }); const a = prog(t, 2.5, 2.7); h.text('$0.00 for the shop', 84, 540, { ...num, size: 78, color: B.loss, alpha: a }); }
      if (v === 'thumb') { h.scrim(0, 700, '10,16,22', .7); }
      return;
    }
    if (t < T.dawn) {
      const cut1 = go(t, T.goods + .7, T.goods + 1.3), cut2 = go(t, T.fee + .4, T.fee + .9), val = 3.79 - .9 * cut1 - .25 * cut2, fin = t > T.left, k = fin ? spring(t, T.left, .5) : spring(t, T.hero + .30, .45), z = .85 + .15 * k; h.c.save(); h.c.translate(540, 380); h.c.scale(z, z); h.c.translate(-540, -380);
      h.text('$' + val.toFixed(2), 540, 440, { ...num, size: 236, align: 'center', color: fin ? B.accent : '#fdf6e6', alpha: prog(t, T.hero + .30, T.hero + .40) }); h.c.restore(); const a1 = inOut(t, T.goods - .1, T.fee - .15, .2, .15), a2 = inOut(t, T.fee, T.left - .05, .2, .1), sub = { ...num, size: 56, weight: 700, align: 'center' as const };
      h.text(fin ? 'left from each cup' : 'one regular coffee', 540, 512, { ...sub, color: '#fdf6e6', alpha: fin ? prog(t, T.left, T.left + .15) : inOut(t, T.hero + .1, T.goods - .1, .2, .1) });
      h.text('−90¢  beans, milk, cup', 540, 512, { ...sub, color: '#ff8f76', alpha: a1 }); h.text('−25¢  card fee (2.6% + 15¢)', 540, 512, { ...sub, color: '#ff8f76', alpha: a2 });
      return;
    }
    if (v === 'thumb') { h.scrim(0, 700, '10,16,22', .7); return; }
    const n = LAND.filter(l => l <= t).length;
    if (t < T.fill[0]) { const d = go(t, T.dawn + .7, T.deep + 1.1); ledger(h, t, 0, -DAY * d, prog(t, T.dawn + .5, T.dawn + .9), '6 AM. NOT ONE SOLD.'); return; }
    const bal = n > BREAK_EVEN && t >= T.stack ? balance(n) : balance(n);
    ledger(h, t, n, bal, 1, n === 0 ? '6 AM. NOT ONE SOLD.' : t > T.even - .5 && t < T.owner ? 'BREAK-EVEN' : t < T.stack ? 'TODAY SO FAR' : 'WHAT THE OWNER KEEPS TODAY');
    const ta = 1 - go(t, T.tense - .1, T.tense + .5) + go(t, T.stackEnd + 1.6, T.stackEnd + 2.4); { const ys = BILLS.map((_, b) => stage.toScreen(-PW / 2, ((b ? CUM[b - 1] : 0) + CUM[b]) / 2 / COLS * PY - PH, 0)[1]); for (let b = BILLS.length - 1; b > 0; b--) if (t > T.fill[b]) ys[b - 1] = lerp(ys[b - 1], Math.max(ys[b - 1], ys[b] + 88), land(t, T.fill[b], T.fill[b] + .4)); BILLS.forEach((_, b) => ticket(h, t, b, T.fill[b], Math.min(1, ta), ys[b])); }
    const gap = inOut(t, T.tense + 1.3, T.last - .05, .3, .1); if (gap > 0) { const [gx, gy] = stage.toScreen(...slot(BREAK_EVEN - 1)), [, g2] = stage.toScreen(slot(259)[0], slot(259)[1] + PY, ZC), r = (gy - g2) * (.62 + .05 * Math.sin(t * 6)), c = h.c; c.save(); c.globalAlpha = gap; c.strokeStyle = B.accent; c.lineWidth = 8; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 12; c.setLineDash([26, 18]); c.lineDashOffset = -t * 40; c.beginPath(); c.arc(gx, (gy + g2) / 2, r, 0, 7); c.stroke(); c.restore(); }
    const note = Math.max(inOut(t, T.fill[0] + .3, T.fillEnd[0] + .6), inOut(t, T.ask + .1, T.end + 9, .4)); h.text(t > T.ask ? 'Example shop, open 30 days a month. Price and card' : 'Example shop. Bills shown per day.', 84, 560, { ...num, size: 32, weight: 600, color: '#fdf6e6', alpha: note }); if (t > T.ask) h.text('rate are published; the other costs are assumptions.', 84, 598, { ...num, size: 32, weight: 600, color: '#fdf6e6', alpha: note });
  }
  void LEFT; return { pose, overlay, samples: 8 };
}
