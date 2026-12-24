import '@fontsource/courier-prime/400.css'; import '@fontsource/courier-prime/700.css'; import '@fontsource-variable/big-shoulders/index.css';
import * as THREE from 'three';
import type { Film, Caption } from '../engine/film';
import { clamp01, easeInOut, easeOut, hash, lerp, prog, settle, window01 } from '../engine/time';
import { wrap } from '../engine/type';
import { BREAK_EVEN, CARD, COSTS, cupsPerDay, INGREDIENTS, LEFT, PRICE } from './coffee-facts';

/* Style: a painted tin shop counter and a till receipt. Cups are the currency: each one is coloured by the bill it pays. */
const W = 1080, H = 1920, D = 26, GREEN = 0x1f5a45, F = '"Big Shoulders Variable"', R = '"Courier Prime"';
const CUM = cupsPerDay(), N = BREAK_EVEN + 1, COLS = 13;
const T = { one: 2.8, bills: 8.2, each: 2.35, sum: 20.2, owner: 21.6 };
const captions: Caption[] = [
  { t0: .1, t1: 2.6, text: 'How many coffees before the owner gets paid?' },
  { t0: 2.9, t1: 5.3, text: 'A regular coffee sells for about three seventy-nine.' },
  { t0: 5.4, t1: 8.0, text: 'After beans, cup and card fee, $2.78 is left.' },
  { t0: 8.3, t1: 10.6, text: `The first ${CUM[0]} cups every day pay the rent.` },
  { t0: 10.7, t1: 13.0, text: `The next ${CUM[1] - CUM[0]} pay the staff.` },
  { t0: 13.1, t1: 17.6, text: 'Then power. Then insurance and repairs.' },
  { t0: 17.8, t1: 20.0, text: 'Then the loan on the espresso machine.' },
  { t0: 20.3, t1: 22.4, text: `That’s ${BREAK_EVEN} cups. Every single day.` },
  { t0: 22.6, t1: 25.7, text: `Number ${N} is the first one for the owner.` },
];
let gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, parts: THREE.InstancedMesh[], sleeve: THREE.InstancedMesh, hero: THREE.Group, bell: THREE.Group;
const V = (x: number, y: number) => new THREE.Vector2(x, y);
const geo = () => { const body = new THREE.LatheGeometry([V(0, 0), V(.30, 0), V(.31, .02), V(.415, 1.02), V(.40, 1.02)], 40), lid = new THREE.LatheGeometry([V(.44, 1.0), V(.445, 1.05), V(.42, 1.07), V(.40, 1.17), V(.37, 1.175), V(.36, 1.13), V(0, 1.13)], 40), sl = new THREE.LatheGeometry([V(.338, .28), V(.350, .28), V(.392, .74), V(.380, .74)], 40); return { body, lid, sl }; };
async function init() {
  await Promise.all([document.fonts.load(`900 60px ${F}`), document.fonts.load(`700 60px ${F}`), document.fonts.load(`400 30px ${R}`), document.fonts.load(`700 30px ${R}`)]);
  gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(GREEN); cam = new THREE.PerspectiveCamera(22, W / H, .1, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2f6b54, 1.7)); sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x2a7359, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const g = geo(), white = new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: .55 }), lidM = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .45 }), lidW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }), slM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 });
  const inst = (ge: THREE.BufferGeometry, m: THREE.Material) => { const i = new THREE.InstancedMesh(ge, m, N); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; scene.add(i); return i; };
  parts = [inst(g.body, white), inst(g.lid, lidW)]; sleeve = inst(g.sl, slM);
  let b = 0; for (let i = 0; i < N; i++) { while (b < CUM.length && i >= CUM[b]) b++; const c = new THREE.Color(b < CUM.length ? COSTS[b].col : '#ffffff'); sleeve.setColorAt(i, c); parts[1].setColorAt(i, c); }
  hero = new THREE.Group(); const hs = new THREE.Mesh(g.sl, new THREE.MeshStandardMaterial({ color: 0xc89b5a, roughness: .85 })); hero.add(new THREE.Mesh(g.body, white), new THREE.Mesh(g.lid, lidM), hs); hero.traverse(o => { o.castShadow = o.receiveShadow = true; }); scene.add(hero);
  bell = new THREE.Group(); scene.add(bell);
}
const pos = (i: number) => [(i % COLS - (COLS - 1) / 2) * .98, 0, (Math.floor(i / COLS) - 9) * .98] as const;
/** When cup i lands: each bill gets its own beat, cups fall faster inside bigger bills. */
function landing(i: number) { let b = 0; while (b < CUM.length && i >= CUM[b]) b++; if (b >= CUM.length) return T.owner + .5; const lo = b ? CUM[b - 1] : 0, n = CUM[b] - lo; return T.bills + b * T.each + .15 + (i - lo) / n * 1.55; }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e3 = new THREE.Euler();

function draw(ctx: CanvasRenderingContext2D, t: number) {
  const k = easeInOut(prog(t, T.bills - .7, T.bills + .5)), many = t > T.bills - .7; hero.visible = !many || k < .55;
  hero.position.set(0, 0, 0); hero.rotation.y = t * .5; hero.scale.setScalar(1 - easeInOut(prog(t, T.bills - .7, T.bills - .2)) * .999);
  const back = easeInOut(prog(t, T.owner - .2, T.owner + 1.4)), last = pos(N - 1);
  const dist = lerp(lerp(9.5, 74, k), 24, back), tx = lerp(lerp(.0, 3.1, k), last[0] + 1.3, back), ty = lerp(lerp(.62, 0, k), .6, back), tz = lerp(lerp(0, -.6, k), last[2] - .4, back), el = lerp(lerp(.24, .70, k), .60, back), az = lerp(lerp(.3, .30, k), .34, back) + .01 * Math.sin(t * .6);
  cam.position.set(tx + Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix();
  const r = lerp(lerp(2.4, 14, k), 9, back); sun.position.set(tx - r * .8, r * 2, tz + r * .9); sun.target.position.set(tx, 0, tz); const o = sun.shadow.camera; o.left = o.bottom = -r; o.right = o.top = r; o.near = .1; o.far = r * 5; o.updateProjectionMatrix(); sun.shadow.normalBias = r * .0015; sun.shadow.bias = -.0005;
  for (let i = 0; i < N; i++) { const [x, , z] = pos(i), l = landing(i), d = prog(t, l - .42, l), up = d <= 0 ? 0 : 1, sq = 1 - .12 * Math.sin(Math.PI * prog(t, l, l + .16)); p3.set(x, (1 - easeOut(d) * 1) * 5.5 * (1 - d * .2), z); e3.set(0, hash(i) * 6, (1 - d) * (hash(i + 9) - .5) * .5); m4.compose(p3, q.setFromEuler(e3), s3.set(up || .0001, (up || .0001) * sq, up || .0001)); for (const m of [...parts, sleeve]) m.setMatrixAt(i, m4); }
  for (const m of [...parts, sleeve]) { m.visible = many; m.instanceMatrix.needsUpdate = true; }
  gl.render(scene, cam); ctx.drawImage(gl.domElement, 0, 0);

  // The pull-in pushes cups up behind the counter: fade the top to floor green so the digits stay readable.
  if (back) { const g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(58,124,94,1)'); g.addColorStop(.7, 'rgba(58,124,94,.96)'); g.addColorStop(1, 'rgba(58,124,94,0)'); ctx.globalAlpha = Math.min(1, back * 4); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 640); ctx.globalAlpha = 1; }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const white = '#fbf8ef';
  const a1 = window01(t, -1, T.one, .1, .25); if (a1) { ctx.globalAlpha = a1; ctx.fillStyle = white; ctx.font = `900 122px ${F}`; ['How many coffees', 'before the owner', 'gets paid?'].forEach((l, i) => ctx.fillText(l, 66, 330 + i * 122)); ctx.globalAlpha = 1; }
  const a2 = window01(t, T.one + .1, T.bills - .1, .25, .25); if (a2) { ctx.globalAlpha = a2; const spent = easeInOut(prog(t, 5.4, 6.8)); const v = lerp(PRICE, LEFT, spent); ctx.fillStyle = white; ctx.font = `900 270px ${F}`; ctx.fillText('$' + v.toFixed(2), 60, 470); ctx.font = `700 60px ${F}`; ctx.fillText(spent < .02 ? 'one regular coffee' : 'left from each cup', 70, 550); ctx.globalAlpha = 1; }
  const count = Array.from({ length: N }, (_, i) => landing(i)).filter(l => l <= t).length; const a3 = prog(t, T.bills, T.bills + .3); if (a3) { ctx.globalAlpha = a3; ctx.fillStyle = white; ctx.font = `900 270px ${F}`; ctx.fillText(String(count), 60, 440); const w = ctx.measureText(String(count)).width; ctx.font = `800 64px ${F}`; ctx.fillText('cups', 60 + w + 24, 372); ctx.fillText('today', 60 + w + 24, 436); ctx.globalAlpha = 1; }
  receipt(ctx, t);
  const c = captions.find(c => t >= c.t0 && t < c.t1 + .1); if (c) { ctx.font = `800 68px ${F}`; ctx.fillStyle = white; const L = wrap(ctx, c.text, 820); L.forEach((l, i) => { const y = 1440 + i * 76; ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1b4a39'; ctx.strokeText(l, 70, y); ctx.fillText(l, 70, y); }); }
}
function receipt(ctx: CanvasRenderingContext2D, t: number) {
  const lines: { at: number; l: string; r?: string; col?: string; b?: boolean }[] = [
    { at: T.one + .3, l: '1 COFFEE', r: PRICE.toFixed(2), b: true }, { at: 5.4, l: 'beans, cup', r: '-' + INGREDIENTS.toFixed(2) }, { at: 5.9, l: 'card fee', r: '-' + CARD.toFixed(2) }, { at: 6.5, l: 'LEFT', r: LEFT.toFixed(2), b: true },
    ...COSTS.map((c, i) => ({ at: T.bills + i * T.each + .2, l: ['RENT', 'WAGES', 'POWER', 'REPAIRS', 'LOAN'][i], r: '$' + c.month.toLocaleString('en-US'), col: c.col, b: true })),
    { at: T.sum, l: 'CUPS/DAY', r: String(BREAK_EVEN), b: true },
  ];
  const n = lines.filter(l => t >= l.at); if (!n.length) return; const cur = n[n.length - 1], pk = easeOut(prog(t, cur.at, cur.at + .28)), lh = 62, x = 676, w = 330, top = 560, h = 54 + (n.length - 1 + pk) * lh;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fillStyle = '#fdfbf4'; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w, top); ctx.lineTo(x + w, top + h); for (let i = 0; i < 15; i++) ctx.lineTo(x + w - (i + .5) * w / 15, top + h + (i % 2 ? 0 : 10)); ctx.lineTo(x, top + h); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, h + 4); ctx.clip(); ctx.textBaseline = 'alphabetic';
  n.forEach((l, i) => { const y = top + h - 26 - (n.length - 1 - i) * lh; ctx.fillStyle = '#1a1a1a'; ctx.font = `${l.b ? 700 : 400} 31px ${R}`; ctx.textAlign = 'left'; const ox = l.col ? 32 : 0; if (l.col) { ctx.fillStyle = l.col; ctx.fillRect(x + 20, y - 21, 22, 22); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.strokeRect(x + 20, y - 21, 22, 22); ctx.fillStyle = '#1a1a1a'; } ctx.fillText(l.l, x + 20 + ox, y); ctx.textAlign = 'right'; ctx.fillText(l.r ?? '', x + w - 20, y); if (l.l === 'LEFT' || l.l === 'CUPS/DAY') { ctx.fillRect(x + 20, y - 38, w - 40, 2); } });
  ctx.restore();
  const a = prog(t, T.owner + .8, T.owner + 1.2); if (a) { ctx.globalAlpha = a; ctx.textAlign = 'left'; ctx.fillStyle = '#fbf8ef'; ctx.font = `400 25px ${R}`; ['Example shop, not an average. Bills are per month.', 'Coffee price: Toast median, Oct 2026. Costs: our assumptions.'].forEach((l, i) => ctx.fillText(l, 70, 1640 + i * 34)); ctx.globalAlpha = 1; }
  void clamp01; void settle;
}
export const film: Film = { id: 'shop-math', title: 'How many coffees before the owner gets paid?', duration: D, fps: 30, W, H, captions, sources: ['https://pos.toasttab.com/blog/data/coffee-prices (vendor data, seen in search results)', 'Cost assumptions: src/films/coffee-facts.ts'], init, draw };
