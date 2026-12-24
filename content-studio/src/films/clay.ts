import * as THREE from 'three';
/** Scale-model props. Rule of the channel: everything is clay except the thing being measured. */
export const CLAY = 0xe9eded;
export const clay = new THREE.MeshStandardMaterial({ color: CLAY, roughness: 0.95 });
export const clayDark = new THREE.MeshStandardMaterial({ color: 0xbfc8cb, roughness: 0.95 });
const sh = <T extends THREE.Object3D>(o: T) => { o.traverse(m => { m.castShadow = true; m.receiveShadow = true; }); return o; };
const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, m = clay) => {
  const g = new THREE.Group(), d = b.clone().sub(a), L = d.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 20), m);
  c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(c);
  for (const [p, r] of [[a, r0], [b, r1]] as const) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); s.position.copy(p); g.add(s); }
  return g;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A jointed mannequin, authored at 1.75 m and scaled to `height`. Faces +z. */
export function person(height = 1.75, opts: { backpack?: boolean; stride?: number; armUp?: number } = {}) {
  const g = new THREE.Group(), s = opts.stride ?? 0.05, up = opts.armUp ?? 0;
  const prof: [number, number][] = [[0, .83], [.07, .835], [.13, .87], [.157, .96], [.15, 1.06], [.132, 1.16], [.15, 1.28], [.172, 1.38], [.165, 1.44], [.10, 1.485], [.055, 1.50], [.05, 1.56], [0, 1.56]];
  const curve = new THREE.CatmullRomCurve3(prof.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  const torso = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(40).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), 32), clay);
  torso.scale.z = .62; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 28, 20), clay); head.scale.set(.82, 1.14, .95); head.position.set(0, 1.636, .012); g.add(head);
  for (const sx of [-1, 1]) {
    const z = sx * s, hip = V(sx * .085, .92, 0), knee = V(sx * .09, .49, z * .7 + .012), ank = V(sx * .092, .075, z);
    g.add(limb(hip, knee, .078, .052), limb(knee, ank, .052, .034));
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(.038, .15, 6, 14), clay); foot.rotation.x = Math.PI / 2; foot.scale.y = 1; foot.position.set(sx * .095, .038, z + .055); g.add(foot);
    const sho = V(sx * .172, 1.41, 0), raise = sx === 1 ? up : 0;
    const el = V(sx * (.215 + raise * .1), 1.13 + raise * .3, -z * .5 + raise * .06), wr = V(sx * (.222 + raise * .02), .87 + raise * .85, -z * .9 + .05 + raise * .12);
    g.add(limb(sho, el, .048, .038), limb(el, wr, .038, .027));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.037, 16, 12), clay); hand.scale.set(.7, 1.35, .9); hand.position.copy(wr).add(V(0, raise ? .045 : -.05, .005)); g.add(hand);
  }
  if (opts.backpack) {
    const b = new THREE.Mesh(roundedBox(.30, .44, .17, .06), clayDark); b.position.set(0, 1.2, -.19); g.add(b);
    const p = new THREE.Mesh(roundedBox(.23, .19, .06, .025), clayDark); p.position.set(0, 1.1, -.295); g.add(p);
  }
  g.scale.setScalar(height / 1.75); return sh(g);
}
export function roundedBox(w: number, h: number, d: number, r: number) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2, false); s.absarc(-x, y, r, Math.PI / 2, Math.PI, false); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI, false); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI, false);
  const b = Math.min(r * .6, d * .3), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b * .6, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = clay) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

/** Seven-storey corner building, 3.2 m floors. */
export function building(floors = 7, bays = 4, deep = 4) {
  const g = new THREE.Group(), fh = 3.2, bw = 3.3, W = bays * bw, D = deep * bw, H = floors * fh;
  g.add(box(W - .5, H, D - .5, 0, H / 2, 0, clayDark));
  for (let f = 0; f <= floors; f++) g.add(box(W + (f === floors ? .7 : .12), f === floors ? .5 : .5, D + (f === floors ? .7 : .12), 0, f === floors ? H + .1 : f * fh + .05, 0));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i <= bays; i++) for (const z of [-D / 2, D / 2]) g.add(box(f ? .95 : .6, fh, .35, -W / 2 + i * bw, f * fh + fh / 2, z));
    for (let i = 0; i <= deep; i++) for (const x of [-W / 2, W / 2]) g.add(box(.35, fh, f ? .95 : .6, x, f * fh + fh / 2, -D / 2 + i * bw));
    if (f) for (let i = 0; i < bays; i++) for (const z of [-D / 2, D / 2]) g.add(box(.09, fh, .12, -W / 2 + (i + .5) * bw, f * fh + fh / 2, z * .985));
  }
  return sh(g);
}
export function tree(h: number, seed = 1) {
  const g = new THREE.Group(); g.add(limb(V(0, 0, 0), V(0, h * .5, 0), h * .02, h * .014));
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, r = i ? h * .16 : 0; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (.17 + .06 * Math.sin(seed * 3 + i * 1.7)), 3), clay); s.position.set(Math.cos(a) * r, h * (.6 + .07 * (i % 4)), Math.sin(a) * r); g.add(s); }
  return sh(g);
}
export function bus() {
  const g = new THREE.Group(), b = new THREE.Mesh(roundedBox(12, 2.75, 2.5, .28), clay); b.position.y = 1.75; g.add(b);
  for (let i = 0; i < 7; i++) for (const z of [-1.27, 1.27]) g.add(box(1.42, .95, .04, -4.9 + i * 1.62, 2.15, z, clayDark));
  g.add(box(.05, 1.3, 2.1, 6.0, 2.1, 0, clayDark));
  for (const x of [-3.6, 3.9]) for (const z of [-1.08, 1.08]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .32, 24), clayDark); w.rotation.x = Math.PI / 2; w.position.set(x, .5, z); g.add(w); }
  return sh(g);
}
export function lamp(h = 8) { const g = new THREE.Group(); g.add(limb(V(0, 0, 0), V(0, h, 0), .09, .05), limb(V(0, h, 0), V(1.3, h + .25, 0), .05, .05)); g.add(box(.7, .1, .28, 1.5, h + .22, 0)); return sh(g); }
export function goal() {
  const g = new THREE.Group(), r = .06, W = 7.32, H = 2.44;
  g.add(limb(V(0, 0, -W / 2), V(0, H, -W / 2), r, r), limb(V(0, 0, W / 2), V(0, H, W / 2), r, r), limb(V(0, H, -W / 2), V(0, H, W / 2), r, r));
  for (const z of [-W / 2, W / 2]) g.add(limb(V(0, H, z), V(-1.6, 0, z), .03, .03)); g.add(limb(V(-1.6, 0, -W / 2), V(-1.6, 0, W / 2), .03, .03));
  return sh(g);
}
