/** Shop Math's toy town: paper cups, painted peg people and shopfronts. Shared by every episode of the channel. */
import * as THREE from 'three';
import { BRAND } from '../../src/studio/brand.ts';
import { canvasTexture, hash, Parts } from '../../src/studio/kit.ts';
const B = BRAND['shop-math'], V = (x: number, y: number) => new THREE.Vector2(x, y);

/** Takeaway cup, 1 unit tall plus lid. `fine` adds the rolled rim, base recess and a sip hole step. */
export function cupGeometry(seg = 32, fine = false) {
  const lathe = (p: [number, number][]) => new THREE.LatheGeometry(p.map(q => V(...q)), seg);
  const body = lathe(fine ? [[.0, .05], [.285, .05], [.290, 0], [.302, 0], [.306, .02], [.405, .985], [.412, 1.0], [.424, 1.004], [.428, 1.016], [.42, 1.028], [.405, 1.024], [.395, .99], [.292, .07], [0, .07]] : [[0, 0], [.30, 0], [.306, .02], [.412, 1.02]]);
  const sleeve = lathe(fine ? [[.330, .27], [.346, .27], [.352, .285], [.397, .735], [.395, .75], [.382, .75]] : [[.334, .27], [.350, .27], [.397, .74], [.380, .74]]);
  { const a = sleeve.attributes.position, u = sleeve.attributes.uv; for (let i = 0; i < a.count; i++) u.setY(i, (a.getY(i) - .27) / .48); }
  const lid = lathe(fine ? [[.440, .985], [.449, .99], [.452, 1.01], [.449, 1.045], [.436, 1.052], [.424, 1.058], [.412, 1.075], [.398, 1.158], [.392, 1.170], [.380, 1.175], [.366, 1.170], [.360, 1.150], [.355, 1.135], [.340, 1.128], [0, 1.128]] : [[.42, .985], [.449, .99], [.449, 1.045], [.420, 1.06], [.398, 1.165], [.366, 1.17], [.355, 1.13], [0, 1.128]]);
  if (fine) { const p = new Parts().add(lid, '#fff').box(.12, .02, .05, '#000', { x: 0, y: 1.128, z: .25 }, .009); const g = p.geometry(); g.deleteAttribute('color'); return { body, sleeve, lid: g }; }
  return { body, sleeve, lid };
}
export function pegPerson(o: { shirt?: string; apron?: string; hair?: string; skin?: string; h?: number } = {}) {
  const p = new Parts(), sk = o.skin ?? '#d9a47c', sh = o.shirt ?? '#c8452f'; p.turn([[0, 0], [.44, 0], [.5, .05], [.52, .2], [.49, .9], [.42, 1.5], [.30, 1.78], [.18, 1.9], [0, 1.92]], sh, {}, 40);
  if (o.apron) { const a = new THREE.LatheGeometry([V(.512, .06), V(.533, .2), V(.503, .9), V(.45, 1.36)], 28, -.95, 1.9); p.add(a, o.apron, {}); p.box(.36, .2, .03, new THREE.Color(o.apron).multiplyScalar(.86), { y: .62, z: .505, rx: 0 }, .02); }
  p.ball(.43, sk, { y: 2.26 }, 32); p.add(new THREE.SphereGeometry(.455, 32, 20, 0, 6.3, 0, 1.45), o.hair ?? '#2b1d14', { y: 2.28, rx: -.32 }); for (const s of [-1, 1]) { p.ball(.036, '#1a1512', { x: s * .13, y: 2.27, z: .41 }, 12); p.ball(.045, new THREE.Color(sk).lerp(new THREE.Color('#e2705a'), .5), { x: s * .22, y: 2.17, z: .345, sz: .3 }, 12); p.pill(.10, .62, sh, { x: s * .50, y: 1.18, z: .05, rz: s * .22 }); p.ball(.115, sk, { x: s * .58, y: .80, z: .07 }, 16); }
  const m = p.mesh({ roughness: .38 }); const g = new THREE.Group(); g.add(m); g.scale.setScalar(o.h ?? 1.05); return g;
}
export interface Shopfront { group: THREE.Group; lights(k: number): void; cheer(k: number): void }
/** A small shopfront: tiled base, big window, open door in the middle, striped awning, hanging lamps and a roof sign. */
export function cafe(o: { name: string; w?: number; wall?: string; stripe?: string }): Shopfront {
  const g = new THREE.Group(), w = o.w ?? 13, h = 6.2, wall = o.wall ?? '#1f5a45', st = o.stripe ?? '#dd4a33', p = new Parts(), trim = '#f3ead6', dk = new THREE.Color(wall).multiplyScalar(.62);
  for (const s of [-1, 1]) { p.box(w / 2 - 1.3, 1.25, .3, wall, { x: s * (w / 4 + .65), z: 0 }, .04); for (let i = 0; i < 3; i++) p.box(1.35, .75, .06, dk, { x: s * (2.35 + i * 1.68), y: .25, z: .16 }, .02); p.box(.34, h, .5, wall, { x: s * (w / 2 - .1), z: 0 }, .05); p.box(.26, 4.4, .4, wall, { x: s * 1.42, z: 0 }, .04); p.box(w / 2 - 1.3, .14, .5, trim, { x: s * (w / 4 + .65), y: 1.25, z: .05 }, .03); p.box(.10, 2.9, .14, trim, { x: s * 4.05, y: 1.39 }, .02); p.box(w / 2 - 1.4, .10, .14, trim, { x: s * (w / 4 + .7), y: 3.45 }, .02); }
  p.box(w + .1, 2.0, .42, wall, { y: 4.3 }, .05); p.box(w + .7, .3, .9, trim, { y: 6.2 }, .06); p.box(w + .3, .18, .7, dk, { y: 6.05 }, .03); p.box(w, .1, 5, '#caa06c', { y: .0, z: -2.6 }, 0);
  p.box(w, h, .2, '#e8c79a', { z: -5 }, 0); for (const s of [-1, 1]) p.box(.2, h, 5, '#e0bb8a', { x: s * (w / 2 - .1), z: -2.5 }, 0); p.box(w, .2, 5, '#f0dcc0', { y: h - .2, z: -2.5 }, 0);
  // counter, machine, shelves
  p.box(4.6, 1.5, .9, '#7a4a28', { x: -3.6, y: .1, z: -2.9 }, .05); p.box(4.8, .12, 1.05, '#efe6d6', { x: -3.6, y: 1.6, z: -2.9 }, .03); p.box(1.7, .95, .7, '#b9bec2', { x: -3.9, y: 1.72, z: -2.95 }, .1); p.box(1.8, .12, .8, '#c8452f', { x: -3.9, y: 2.67, z: -2.95 }, .04); for (const x of [-4.35, -3.5]) p.cyl(.07, .07, .3, '#2a2a2a', { x, y: 1.95, z: -2.55 }, 12);
  for (let r = 0; r < 2; r++) { p.box(4.8, .1, .5, '#7a4a28', { x: -3.6, y: 3.0 + r * 1.0, z: -4.7 }, .02); for (let i = 0; i < 11; i++) p.cyl(.13, .15, .3 + .2 * hash(i + r * 20), ['#c8452f', '#e8a92c', '#f3ead6', '#3f7cac'][Math.floor(hash(i * 3 + r) * 4)], { x: -5.7 + i * .42, y: 3.1 + r * 1.0, z: -4.65 }, 12); }
  for (const x of [2.7, 5.0]) { p.cyl(.5, .5, .08, '#7a4a28', { x, y: 1.5, z: -2.2 }, 24); p.cyl(.06, .06, 1.5, '#2a2a2a', { x, z: -2.2 }, 10); p.cyl(.28, .3, .1, '#c8452f', { x: x - .75, y: 1.0, z: -2.2 }, 18); p.cyl(.05, .05, 1.0, '#2a2a2a', { x: x - .75, z: -2.2 }, 8); }
  for (const s of [-1, 1]) { p.cyl(.36, .46, .8, '#b8653f', { x: s * 2.2, z: .75 }, 20); for (let i = 0; i < 9; i++) p.ball(.2 + .1 * hash(i), new THREE.Color('#5f7f3a').offsetHSL(0, 0, (hash(i * 3) - .5) * .1), { x: s * 2.2 + (hash(i * 5) - .5) * .6, y: 1.0 + .5 * hash(i * 7), z: .75 + (hash(i * 9) - .5) * .5 }, 10); }
  g.add(p.mesh({ roughness: .62 }));
  // awning
  const n = 14, aw = new Parts(); for (let i = 0; i < n; i++) { const c = i % 2 ? trim : st, x = -w / 2 + (i + .5) * w / n; aw.box(w / n + .005, .07, 1.75, c, { x, y: 4.38, z: .95, rx: .42 }, 0); aw.add(new THREE.CylinderGeometry(w / n / 2, w / n / 2, .06, 20, 1, false, Math.PI / 2, Math.PI), c, { x, y: 4.03, z: 1.76, rx: Math.PI / 2, ry: 0, rz: 0 }); aw.box(w / n + .005, .26, .06, c, { x, y: 3.98, z: 1.76 }, 0); } g.add(aw.mesh({ roughness: .8, side: THREE.DoubleSide }));
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fc4cf, roughness: .06, transparent: true, opacity: .16 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 2 - 1.6, 2.85), glass); m.position.set(s * (w / 4 + .65), 2.83, .02); g.add(m); }
  const signT = canvasTexture(2048, 320, (c, W, H) => { c.fillStyle = '#fdf6e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 270px ${B.font}`; (c as any).letterSpacing = '26px'; c.fillText(o.name, W / 2 + 10, H / 2 + 14, W - 60); });
  const sign = new THREE.MeshStandardMaterial({ map: signT, transparent: true, emissive: 0xffe0a8, emissiveMap: signT, emissiveIntensity: .05, roughness: .5 }), sm = new THREE.Mesh(new THREE.PlaneGeometry(w * .72, w * .72 * 320 / 2048), sign); sm.position.set(0, 5.3, .23); g.add(sm);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), 9), cords = new Parts(), m = new THREE.Matrix4(); for (let i = 0; i < 9; i++) { const x = -5.6 + i * 1.4; m.setPosition(x, 3.62, -1.4); bulbs.setMatrixAt(i, m); cords.cyl(.012, .012, 2.3, '#222', { x, y: 3.7, z: -1.4 }, 6); } g.add(bulbs, cords.mesh({}, false));
  const inside = [new THREE.PointLight(0xffb866, 0, 16, 1.3), new THREE.PointLight(0xffb866, 0, 16, 1.3)]; inside[0].position.set(-3.6, 4.2, -1.8); inside[1].position.set(3.6, 4.2, -1.8); g.add(...inside); let base = 0, ch = 0; const apply = () => { const e = base * (1 + ch * .5); inside.forEach(l => { l.intensity = 6 + 34 * e; }); (bulbs.material as THREE.MeshBasicMaterial).color.setRGB(.7 + 5 * e, .6 + 3.4 * e, .45 + 1.7 * e); sign.emissiveIntensity = .06 + 1.5 * e; };
  return { group: g, lights: k => { base = k; apply(); }, cheer: k => { ch = k; apply(); } };
}
/** The channel's till display: a dark panel with a label, one big number, and a small count on the right. */
export function till(h: import('../../src/studio/hud.ts').Hud, o: { label: string; value: string; right?: string; unit?: string; color?: string; alpha?: number; pop?: number }) {
  const a = o.alpha ?? 1; if (a <= 0) return; const c = h.c, z = 1 + .06 * (o.pop ?? 0), st = { font: B.font, weight: 800, stretch: 'condensed', shadow: .3 }; c.save(); c.translate(512, 390); c.scale(z, z); c.translate(-512, -390);
  h.scrim(0, 700, '10,16,22', .34 * a); c.save(); c.globalAlpha = a * .88; c.fillStyle = '#0f1d18'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 30; c.beginPath(); c.roundRect(54, 262, 916, 252, 22); c.fill(); c.restore();
  h.text(o.label, 84, 322, { ...st, size: 46, weight: 700, color: '#fdf6e6', alpha: a * .92, track: .04, fit: 850 }); h.text(o.value, 78, 474, { ...st, size: 178, fit: o.right ? 610 : 850, color: o.color ?? '#fdf6e6', alpha: a });
  if (o.right) { h.text(o.right, 936, 440, { ...st, size: 118, fit: 220, align: 'right', color: '#fdf6e6', alpha: a }); if (o.unit) h.text(o.unit, 936, 492, { ...st, size: 46, weight: 700, align: 'right', color: '#fdf6e6', alpha: a * .92 }); } c.restore();
}
