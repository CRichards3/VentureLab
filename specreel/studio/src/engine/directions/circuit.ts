import * as T from 'three';
import { inkOn, mix, rgba } from '../color';
import { clamp, ease, lerp, seg } from '../easing';
import { PRODUCT_LAYER, type Direction, type Kit, type Runner, type Trans } from '../kit';
import { inset, split, type Frame } from '../layout';
import { apart, lch, toLch } from '../palette';
import type { Product } from '../product';
import { drift } from '../rng';
import { block, paint, rrect, type Block, type Ctx, type Face } from '../type';
import type { Pt, Rect } from '../types';
import { DIRS } from './meta';
import { button, cover, logo, slot, Tr, valueUnit, was } from './parts';

const D: Face = { family: 'Sora', weight: 300, track: -0.05, lead: 1.04, cap: 0.73 }, B: Face = { family: 'Sora', weight: 400, track: -0.012, lead: 1.3, cap: 0.73 }, M: Face = { family: 'Sora', weight: 600, track: -0.015, lead: 1.2, cap: 0.73 };

// ---- the room: black fluted glass lit only by the tubes standing in it ------
const N = 8;
const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const WORLD = 'varying vec3 vW; varying vec2 vL; void main(){ vL=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const DITHER = 'float dz(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5; }';
/** Wall behind the product. Below y=0 it is its own reflection in the floor, so floor and wall always agree. */
const ROOM = `varying vec3 vW; uniform vec4 uA[${N}]; uniform vec3 uB[${N}],uC[${N}]; uniform vec3 uBase; uniform float uKind; ${DITHER}
void main(){ vec3 p=vW; float under=step(p.y,0.), dep=max(0.,-p.y); p.y=abs(p.y); vec3 n=vec3(0.,0.,1.); float gap=1.;
 if(uKind<1.5){ float u=uKind<.5?p.x/.17:p.y/.23; float f=fract(u)*2.-1.; float s=f*.86; n=uKind<.5?vec3(s,0.,sqrt(1.-s*s)):vec3(0.,s,sqrt(1.-s*s)); gap=1.-.75*smoothstep(.86,1.,abs(f)); }
 vec3 V=normalize(cameraPosition-vW), c=vec3(0.);
 for(int i=0;i<${N};i++){ if(uA[i].w<=0.) continue; vec3 a=uA[i].xyz, ab=uB[i]-a; float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-4),0.,1.); vec3 L=a+ab*h-p; float d2=dot(L,L); L*=inversesqrt(d2); float dif=max(dot(n,L),0.), sp=pow(max(dot(n,normalize(L+V)),0.),34.); c+=uC[i]*uA[i].w*(dif*.34/(d2+.32)+sp*.75/(d2*d2*.55+.5)+.05/(d2+.6)); }
 c=uBase+c*gap; c=1.-exp(-c*1.05); c*=mix(1.,.40*exp(-dep*.75),under); c+=dz(gl_FragCoord.xy)/255.*1.6; gl_FragColor=vec4(c,1.); }`;
/** A tube or panel of light, drawn from its exact outline: white-hot core, coloured bloom. uFill > 0 makes it a lit panel. */
const LAMP = `varying vec3 vW; varying vec2 vL; uniform vec2 uH; uniform float uR,uT,uP,uI,uFill,uM,uSoft; uniform vec3 uCol; ${DITHER}
void main(){ vec2 q=abs(vL)-uH+uR; float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-uR, d=abs(sd); float ang=abs(atan(vL.x,-vL.y))/3.14159265; float on=uP>=1.?1.:smoothstep(uP+.004,uP-.05,ang); float tip=uP>=1.||uP<=0.?0.:exp(-pow((ang-uP+.02)*26.,2.));
 float under=step(vW.y,0.), dep=max(0.,-vW.y), t=uT+dep*.012, px=fwidth(sd)*.8+dep*.01+uSoft; float core=1.-smoothstep(t-px,t+px,d); float o=max(0.,d-t); float bloom=exp(-o*26.)*.62+exp(-o*7.)*.26+exp(-o*2.6)*.10; vec2 e=(uH+uM-abs(vL))/uM; bloom*=smoothstep(0.,.8,min(e.x,e.y));
 vec3 c=mix(uCol,vec3(1.),.86)*core*1.1+uCol*bloom*(1.-core); c*=on+tip*.6; float in_=smoothstep(.012,-.012,sd); c+=in_*uFill*mix(uCol,vec3(1.),.10+.32*smoothstep(-1.,1.,vL.y/uH.y))*(.50+.5*smoothstep(-1.2,1.,vL.y/uH.y));
 c*=uI*mix(1.,.42*exp(-dep*1.15),under); c=1.-exp(-c*1.5); c+=dz(gl_FragCoord.xy)/255.; gl_FragColor=vec4(max(c,0.),0.); }`;
/** Light spilling round the edge of the product from behind, so a black product still stands clear of a black room. */
const RIM = `varying vec3 vW; varying vec2 vL; uniform sampler2D map; uniform vec2 uS,uO; uniform float uI,uSp; uniform vec3 uCol;
float al(vec2 p){ vec2 u=p/uS+vec2(.5,0.); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.; return texture2D(map,u).a; }
void main(){ float a=0.,b=0.; for(int i=0;i<16;i++){ float g=float(i)*2.39996, r=sqrt((float(i)+.5)/16.); vec2 o=vec2(cos(g),sin(g))*r; a+=al(vL+o*uSp*.16-uO*.3); b+=al(vL+o*uSp-uO); } a/=16.; b/=16.; float k=(a*.75+b*b*.8)*uI; k*=smoothstep(-.02,.18,vL.y); gl_FragColor=vec4(uCol*k,0.); }`;
const ADD = { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthWrite: false, depthTest: false, side: T.DoubleSide } as const;

interface Pose { x?: number; y?: number; z?: number; /** half width and height; a line has one of them at 0 */ hw: number; hh: number; r?: number; roll?: number; power: number; /** how much of the outline is drawn, from the bottom middle both ways */ draw?: number; thick?: number; fill?: number; soft?: number }
class Rig {
  private a = Array.from({ length: N }, () => new T.Vector4()); private b = Array.from({ length: N }, () => new T.Vector3()); private c: T.Vector3[]; private used = 0; private rims: T.ShaderMaterial[] = [];
  constructor(private k: Kit, private hue: string, z = -1.55) {
    this.c = Array.from({ length: N }, () => rgb(hue)); const m = new T.Mesh(new T.PlaneGeometry(40, 24), new T.ShaderMaterial({ vertexShader: WORLD, fragmentShader: ROOM, uniforms: { uA: { value: this.a }, uB: { value: this.b }, uC: { value: this.c }, uBase: { value: rgb(k.th.bg) }, uKind: { value: [0, 2, 1][k.s.variant % 3] } } })); m.position.z = z; m.renderOrder = -5; k.scene3.add(m); k.scene3.background = new T.Color(k.th.bg);
  }
  /** Adds a lamp. Returns the function that poses it, its mirror image in the floor and the light it throws on the wall. */
  lamp(o: { segs?: 1 | 4; color?: string; front?: boolean; order?: number } = {}) {
    const n = o.segs ?? 1, at = this.used, col = o.color ?? this.hue; this.used += n; for (let i = 0; i < n; i++) if (at + i < N) this.c[at + i].copy(rgb(col));
    const mk = (flip: boolean) => { const u = { uH: { value: new T.Vector2() }, uR: { value: 0 }, uT: { value: 0.01 }, uP: { value: 1 }, uI: { value: 0 }, uFill: { value: 0 }, uM: { value: 0.9 }, uSoft: { value: 0 }, uCol: { value: rgb(col) } }; const g = new T.PlaneGeometry(1, 1), m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: WORLD.replace('position.xy', 'position.xy*vec2(1.)'), fragmentShader: LAMP, uniforms: u, ...ADD })); m.renderOrder = o.order ?? (o.front ? 30 : 4); if (o.front) m.layers.set(PRODUCT_LAYER); m.frustumCulled = false; const G = new T.Group(); if (flip) G.scale.y = -1; G.add(m); this.k.scene3.add(G); return { m, u, g }; }; const both = [mk(false), mk(true)];
    return (q: Pose) => {
      const x = q.x ?? 0, y = q.y ?? 0.5, z = q.z ?? -0.5, roll = q.roll ?? 0, P = Math.max(0, q.power), dr = q.draw ?? 1, M = 0.9; for (const { m, u, g } of both) { m.visible = P > 0.002 && dr > 0; const X = q.hw + M, Y = q.hh + M, p = g.attributes.position as T.BufferAttribute; p.setXY(0, -X, Y); p.setXY(1, X, Y); p.setXY(2, -X, -Y); p.setXY(3, X, -Y); p.needsUpdate = true; m.position.set(x, y, z); m.rotation.z = roll; u.uH.value.set(q.hw, q.hh); u.uR.value = Math.min(q.r ?? 0, q.hw, q.hh); u.uT.value = q.thick ?? 0.009; u.uP.value = dr; u.uI.value = P; u.uFill.value = q.fill ?? 0; u.uSoft.value = q.soft ?? 0; }
      const cs = Math.cos(roll), sn = Math.sin(roll), W = (px: number, py: number) => [x + px * cs - py * sn, y + px * sn + py * cs, z] as const, put = (i: number, a: readonly [number, number, number], b: readonly [number, number, number], w: number) => { if (at + i < N) { this.a[at + i].set(...a, w); this.b[at + i].set(...b); } }; const w = P * (0.55 + (q.fill ?? 0) * 0.9);
      if (n === 1) { const v = q.hh > q.hw; put(0, W(v ? 0 : -q.hw, v ? -q.hh : 0), W(v ? 0 : q.hw, v ? q.hh : 0), w * clamp(dr)); }
      else { const s = 1 - Math.min(1, (q.r ?? 0) / Math.max(0.01, Math.min(q.hw, q.hh))) * 0.3, e = (from: number) => w * 0.55 * clamp((dr - from) * 4); put(0, W(-q.hw * s, -q.hh), W(q.hw * s, -q.hh), e(0) * 0.7); put(1, W(-q.hw, -q.hh * s), W(-q.hw, q.hh * s), e(0.25)); put(2, W(q.hw, -q.hh * s), W(q.hw, q.hh * s), e(0.25)); put(3, W(-q.hw * s, q.hh), W(q.hw * s, q.hh), e(0.7)); }
    };
  }
  rim(p: Product, color = this.hue) {
    if (!p.shot.cut) return () => {}; const m = new T.ShaderMaterial({ vertexShader: WORLD, fragmentShader: RIM, uniforms: { map: { value: p.mesh.material.uniforms.map.value }, uS: { value: new T.Vector2(p.W, p.H) }, uO: { value: new T.Vector2() }, uI: { value: 0 }, uSp: { value: 0.11 }, uCol: { value: rgb(color) } }, ...ADD }); const g = new T.PlaneGeometry(p.W + 0.6, p.H + 0.5); g.translate(0, p.H / 2 + 0.05, -0.03); const q = new T.Mesh(g, m); q.renderOrder = 6; p.body.add(q); this.rims.push(m);
    return (i: number, dx = 0, dy = 0.02) => { m.uniforms.uI.value = i; m.uniforms.uO.value.set(dx, dy); q.visible = i > 0.003; };
  }
}
const put = (k: Kit, i = 0) => k.product(k.shot(i), { shadow: 0, contact: 0.7, shadowColor: '#000000', env: k.th.accent, floor: k.th.accent, wrap: 0.3, bounce: 0.05, reflect: 0.42, relief: 0.6 });
/** How much world there is inside the product's rectangle once it stands on the floor of it. */
const room = (p: Product, art: Rect, zoom: number) => { const ppu = Math.min(art.w / p.W, art.h / p.H) * zoom, foot = (art.h - Math.min(art.w / p.W, art.h / p.H) * p.H) * 0; return { w: art.w / ppu, h: (art.h - foot) / ppu, ppu }; };

// ---- type -------------------------------------------------------------------
/** Words are switched on: a hot edge travels along each line and leaves it lit. */
function lit(c: Ctx, b: Block, t: number, th: Record<string, string>, o: { dur?: number; stagger?: number; color?: string } = {}) {
  if (t < 0) return; b.lines.forEach((l, i) => { const p = seg(t, i * (o.stagger ?? 0.12), o.dur ?? 0.75, ease.inOutSine); if (p <= 0) return; const L = { ...b, lines: [l] }, col = o.color ?? th.ink; if (p >= 1) { paint(c, L, col, 1, 'none'); return; } const e = Math.max(90, l.w * 0.3), x = l.x - e + (l.w + 2 * e) * p, g = c.createLinearGradient(x - e, 0, x + e, 0); g.addColorStop(0, col); g.addColorStop(0.45, mix(th.accent, '#ffffff', 0.45)); g.addColorStop(0.62, rgba(th.accent, 0.85)); g.addColorStop(1, rgba(th.accent, 0)); paint(c, L, g, 1, 'none'); });
}
/** Large figures: brushed light moves over them, never below readable grey. */
function sheen(c: Ctx, b: Block, t: number, th: Record<string, string>) { if (t < 0) return; const p = seg(t, 0, 0.9, ease.inOutSine); if (p < 1) return lit(c, b, t, th, { dur: 0.9 }); const { x, y, w, h } = b.box, s = ((t - 0.9) * 0.55) % 2.2 - 0.4, g = c.createLinearGradient(x, y - h * 0.2, x + w, y + h * 1.2); const at = (v: number) => clamp(v); g.addColorStop(0, th.ink); if (s > -0.2 && s < 1.2) { g.addColorStop(at(s - 0.18), th.ink); g.addColorStop(at(s), mix(th.accent, '#ffffff', 0.25)); g.addColorStop(at(s + 0.18), th.ink); } g.addColorStop(1, th.ink); paint(c, b, g, 1, 'none'); }
/** Darkens the room behind words so they stay readable while the lights move. */
function shade(c: Ctx, f: Frame, r: Rect, a: number, stacked: boolean) { const g = stacked ? c.createLinearGradient(0, r.y + r.h * 0.55, 0, r.y + r.h + 150) : c.createLinearGradient(r.x + r.w * 0.62, 0, r.x + r.w + 120, 0); g.addColorStop(0, `rgba(2,3,4,${a})`); g.addColorStop(1, 'rgba(2,3,4,0)'); c.fillStyle = g; stacked ? c.fillRect(0, 0, f.W, r.y + r.h + 150) : c.fillRect(0, 0, r.x + r.w + 120, f.H); }
/** Hairline from the words, along and then down to the seller's pin. */
function wire(c: Ctx, from: Pt, to: Pt | null, endX: number, t: number, th: Record<string, string>) {
  if (t <= 0) return; const X = to ? to.x : endX, a = seg(t, 0, 0.45, ease.inOut), b = to ? seg(t, 0.36, 0.4, ease.inOut) : 0; c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; const go = (lw: number, col: string) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(lerp(from.x, X, a), from.y); if (b > 0) c.lineTo(X, lerp(from.y, to!.y - 20, b)); c.stroke(); }; go(12, rgba(th.accent, 0.16)); go(3, mix(th.accent, '#ffffff', 0.3));
  if (to) { const q = seg(t, 0.68, 0.35, ease.outCubic); if (q > 0) { const z = ((t - 0.7) % 1.2) / 1.2; c.beginPath(); c.arc(to.x, to.y, 20, 0, 7); c.fillStyle = `rgba(4,5,7,${0.55 * q})`; c.fill(); c.lineWidth = 3.5; c.strokeStyle = mix(th.accent, '#ffffff', 0.3); c.beginPath(); c.arc(to.x, to.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q); c.stroke(); c.beginPath(); c.arc(to.x, to.y, 7 * q, 0, 7); c.fillStyle = '#fff'; c.fill(); if (z > 0) { c.globalAlpha = (1 - z) * 0.7; c.lineWidth = 2; c.beginPath(); c.arc(to.x, to.y, 20 + z * 34, 0, 7); c.stroke(); } } } c.restore();
}

function scene(k: Kit): Runner {
  const { s, f, th, d } = k, x = s.text, side = k.index % 2 ? -1 : 1;
  switch (s.type) {
    case 'hero': {
      const rig = new Rig(k, th.accent), p = put(k), rim = rig.rim(p), gate = rig.lamp({ segs: 4 }), spark = rig.lamp(), sp = split(f, 0.27, p.W / p.H), r = sp.text, art = inset(sp.art, 20, 10), Z = 0.86, R = room(p, art, Z);
      const kick = x.kicker && x.kicker !== x.title ? block(x.kicker, M, { ...r, h: 46 }, { max: 36, lines: 1 }) : null, k0 = kick ? 68 : 0, t1 = block(x.title!, D, { x: r.x, y: r.y + k0, w: r.w, h: r.h - k0 - (x.body ? 100 : 0) }, { max: f.wide ? 150 : 172, min: 54, lines: 3 }), t2 = x.body ? block(x.body, B, { x: r.x, y: t1.box.y + t1.box.h + 24, w: r.w, h: 100 }, { max: 42, min: 30, lines: 2 }) : null, end = (t2 ?? t1).box, dy = sp.stacked ? 0 : (r.h - (end.y + end.h - r.y)) / 2;
      const hw = Math.min(R.w * 0.5, Math.max(0.5, p.W * 0.62)) * 0.98, hh = Math.max(p.H * 0.56, Math.min(R.h * 0.5, hw * 1.1)) * 0.97, rad = Math.min(hw, hh) * 0.34;
      return {
        gl(t) { const g = seg(t, 0.08, 1.25, ease.inOut), up = seg(t, 0.55, 1.1, ease.inOutSine), strike = t < 0.5 ? 1 - 0.35 * Math.abs(Math.sin(t * 34)) * (1 - t / 0.5) : 1, e = ease.outQuint(t / 2.2);
          gate({ y: hh + 0.035, z: -0.46, hw, hh, r: rad, power: (1 + 0.05 * drift(t * 1.2, 2)) * strike, draw: g, thick: 0.011 }); const f0 = seg(t, 0.95, 0.9, ease.inOutSine); spark({ x: lerp(-1.2, 1.2, f0), y: p.H * 0.5, z: -0.25, hw: 0, hh: 0.5, power: Math.sin(Math.PI * f0) * 0.5 });
          p.silhouette(1 - up, '#020203').exposure(lerp(0.5, 1, up)); rim(0.28 + 0.34 * g, 0, 0.02); p.sweep(seg(t, 0.75, 1.15, ease.inOutSine), 0.5, { width: 0.1, color: mix(th.accent, '#ffffff', 0.55) }); k.aim({ box: art, foot: true, yaw: lerp(0.5, 0.12, e) - t * 0.02, pitch: lerp(0.03, 0.075, e), zoom: Z * (lerp(1.16, 0.985, e) + t * 0.008) }); },
        ink(c, t) { shade(c, f, r, 0.6, sp.stacked); c.save(); c.translate(0, dy); if (kick) lit(c, kick, t - 0.25, th, { color: th.accentInk }); lit(c, t1, t - 0.35, th, { dur: 0.85 }); if (t2) lit(c, t2, t - 0.85, th, { color: th.soft }); c.restore(); },
      };
    }
    case 'feature': {
      const rig = new Rig(k, th.accent), p = put(k), rim = rig.rim(p), n = s.items.length, sp = split(f, 0.25, p.W / p.H), r = sp.text, art = inset(sp.art, 20, 10), Z = 0.92, R = room(p, art, Z), base = sp.stacked ? r.y + r.h - 14 : r.y + r.h * 0.56, tubes = s.items.map(() => rig.lamp());
      const bl = s.items.map((it) => { const b = it.sub ? block(it.sub, B, { x: r.x, y: base + (sp.stacked ? -72 : 26), w: r.w, h: 46 }, { max: 38, min: 30, lines: 1 }) : null, a = block(it.text, D, { x: r.x, y: sp.stacked ? r.y : base - r.h * 0.5, w: r.w, h: sp.stacked ? base - r.y - (b ? 88 : 30) : r.h * 0.5 - 30 }, { max: 108, min: 44, lines: f.wide ? 4 : 3, valign: 'bottom' }); return { it, a, b }; });
      const spread = Math.min(R.w * 0.42, p.W * 0.52), hh = Math.min(R.h * 0.47, 1.1), own = (i: number) => s.items[i].pin && (s.items[i].photoId ?? k.shot(0).id) === k.shot(0).id, X = s.items.map((it, i) => (own(i) && n > 1 ? clamp((p.at(it.pin!).x), -spread, spread) : n > 1 ? lerp(-spread, spread, i / (n - 1)) : 0)); X.forEach((_, i) => { for (let j = 0; j < i; j++) if (Math.abs(X[i] - X[j]) < 0.16) X[i] = X[j] + 0.16 * (X[j] > 0 ? -1 : 1); });
      return {
        gl(t) { const q = slot(t, d, n), kick = seg(q.t, 0, 0.7, ease.inOut), look = (i: number) => (i < 0 ? 0 : (X[i] / Math.max(0.3, spread)) * 0.2), yaw = lerp(look(q.i - 1), look(q.i), kick); tubes.forEach((set, i) => { const on = i === q.i ? Math.min(1, q.t / 0.09) * (q.t < 0.35 ? 1 - 0.3 * Math.abs(Math.sin(q.t * 40)) : 1) : i === q.i - 1 ? 1 - 0.88 * seg(q.t, 0, 0.5, ease.outCubic) : 0.12; set({ x: X[i], y: hh + 0.02, z: -0.5, hw: 0, hh, power: on, thick: 0.007 + 0.006 * on }); });
          rim(0.5, X[q.i] * 0.03, 0.012); p.sweep(seg(q.t, 0.05, 0.8, ease.inOutSine), 0.42, { width: 0.08, angle: 0.1, color: mix(th.accent, '#ffffff', 0.6) }); k.aim({ box: art, foot: true, yaw: -yaw, pitch: 0.075, zoom: Z * (1 + 0.012 * t), dx: -yaw * 60 }); },
        ink(c, t) { shade(c, f, r, 0.62, sp.stacked); const q = slot(t, d, n), b = bl[q.i], out = q.i < n - 1 ? 1 - seg(q.p, 0.93, 0.07, ease.linear) : 1; c.save(); c.globalAlpha = out; const at = own(q.i) ? k.px(p.at(b.it.pin!)) : null; wire(c, { x: r.x, y: base }, at && (at.y > base + 60) ? at : null, r.x + r.w, q.t - 0.1, th); if (at && at.y <= base + 60) wire(c, { x: at.x, y: at.y }, at, at.x, q.t, th); lit(c, b.a, q.t - 0.04, th, { dur: 0.55, stagger: 0.09 }); if (b.b) lit(c, b.b, q.t - 0.3, th, { color: th.soft, dur: 0.5 }); c.restore(); },
      };
    }
    case 'number': {
      const rig = new Rig(k, th.accent), p = put(k), rim = rig.rim(p), bar = rig.lamp(), low = rig.lamp(), sp = split(f, 0.4, p.W / p.H), r = sp.text, art = inset(sp.art, 20, 10), Z = 0.95, R = room(p, art, Z), lab = block(x.title ?? '', M, { x: r.x, y: r.y, w: r.w, h: 100 }, { max: 44, min: 32, lines: 2 }), lh = x.title ? lab.box.h + 40 : 0, short = (x.value ?? '').length < 4;
      const V = valueUnit(x.value ?? '', x.unit ?? '', D, D, { x: r.x - 6, y: r.y + lh, w: r.w, h: r.h - lh - (x.note ? 90 : 0) }, { max: f.wide ? 440 : 560, ratio: 0.32, stack: short && !!x.unit && !f.square, valign: 'top' }), note = x.note ? block(x.note, B, { x: r.x, y: V.box.y + V.box.h + 44, w: r.w, h: 92 }, { max: 36, min: 28, lines: 2 }) : null, end = note ? note.box.y + note.box.h : V.box.y + V.box.h, dy = sp.stacked ? 0 : (r.h - (end - r.y)) / 2;
      return {
        gl(t) { const e = seg(t, 0, 1.15, ease.inOut), y1 = p.H * 0.62; bar({ y: lerp(R.h * 1.9, y1, e), z: -0.42, hw: Math.min(1.25, R.w * 0.47), hh: 0, power: 1.05, thick: 0.012, roll: side * lerp(0.2, 0.06, e) }); low({ y: 0.03, z: -1.1, hw: 1.6 * seg(t, 0.7, 0.8), hh: 0, power: 0.55 * seg(t, 0.7, 0.6), thick: 0.006 }); const up = seg(t, 0.35, 0.9, ease.inOutSine); p.exposure(lerp(0.25, 1, up)); rim(0.62 * up, 0, 0.018); p.sweep(seg(t, 0.55, 0.95, ease.inOutSine), 0.45, { angle: 1.4, color: mix(th.accent, '#ffffff', 0.6) }); k.aim({ box: art, foot: true, yaw: side * (lerp(0.34, 0.16, ease.outQuint(t / 1.8)) - t * 0.025), pitch: 0.07, zoom: Z * (1 + t * 0.012) }); },
        ink(c, t) { shade(c, f, r, 0.6, sp.stacked); c.save(); c.translate(0, dy); if (x.title) lit(c, lab, t - 0.1, th, { color: th.accentInk }); sheen(c, V.v, t - 0.18, th); if (V.u) lit(c, V.u, t - 0.55, th); if (note) lit(c, note, t - 0.8, th, { color: th.soft }); c.restore(); },
      };
    }
    case 'detail': case 'lifestyle': {
      // the photo is a lit screen standing on the black floor
      const sh = k.shot(0), has = !!x.title, tr: Rect = f.wide ? { x: f.safe.x, y: f.safe.y, w: 560, h: f.safe.h } : { x: f.safe.x, y: f.safe.y + f.safe.h - (f.square ? 170 : 250), w: f.safe.w, h: f.square ? 170 : 250 }, art: Rect = f.wide ? { x: has ? 740 : 300, y: 60, w: has ? 1110 : 1320, h: 860 } : { x: 40, y: f.format === '9:16' ? 150 : 40, w: f.W - 80, h: (has ? tr.y - 56 : f.H * (f.format === '9:16' ? 0.86 : 0.92)) - (f.format === '9:16' ? 150 : 40) }, H = 1, W = art.w / art.h;
      const rig = new Rig(k, th.accent), glow = rig.lamp({ segs: 4 }), big = document.createElement('canvas'), pw = Math.min(1500, Math.round(Math.max(art.w, 900))), ph = Math.round((pw * art.h) / art.w); big.width = pw; big.height = ph; const bc = big.getContext('2d')!; cover(bc, sh, { x: 0, y: 0, w: pw, h: ph }, 1.0); const map = new T.CanvasTexture(big); map.colorSpace = T.NoColorSpace; map.anisotropy = 4;
      const FS = `varying vec3 vW; varying vec2 vL; uniform sampler2D map; uniform vec2 uS; uniform float uZ,uOn,uR; uniform vec2 uPan; uniform vec3 uCol; void main(){ float under=step(vW.y,0.), dep=max(0.,-vW.y); vec2 q=abs(vL)-uS*.5+uR; float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-uR; float a=1.-smoothstep(-fwidth(sd),fwidth(sd),sd); vec2 u=(vL/uS)/uZ+.5+uPan; vec3 c=vec3(0.); if(under>.5){ for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) c+=texture2D(map,u+vec2(float(i),float(j))*(.002+dep*.03)).rgb; c/=15.; } else c=texture2D(map,u).rgb; float y=abs(vL.y)/uS.y*2.; float on=smoothstep(uOn+.02,uOn-.02,y); float hot=exp(-abs(y-uOn)*22.)*(1.-smoothstep(.9,1.02,uOn)); c=c*on+mix(uCol,vec3(1.),.6)*hot; float edge=smoothstep(-.012,0.,sd); c+=uCol*edge*.25; c*=mix(1.,.36*exp(-dep*2.6),under); gl_FragColor=vec4(c*a,a); }`;
      const u = { map: { value: map }, uS: { value: new T.Vector2(W, H) }, uZ: { value: 1 }, uOn: { value: 0 }, uR: { value: 0.028 }, uPan: { value: new T.Vector2() }, uCol: { value: rgb(th.accent) } }; for (const flip of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.ShaderMaterial({ vertexShader: WORLD, fragmentShader: FS, uniforms: u, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.scale.y = flip; m.position.y = flip * (H / 2 + 0.012); m.renderOrder = 12; k.scene3.add(m); }
      const tb = has ? block(x.title!, D, tr, { max: f.wide ? 104 : 112, min: 46, lines: f.wide ? 5 : f.square ? 2 : 3, valign: f.wide ? 'middle' : 'top' }) : null;
      return {
        gl(t) { const on = seg(t, 0.04, 0.6, ease.inOut), e = ease.outQuint(t / 1.5); u.uOn.value = on * 1.05; u.uZ.value = 1.14 - 0.02 * t; u.uPan.value.set((s.type === 'detail' ? 0.012 : -0.01) * (t - 1), 0); glow({ y: H / 2 + 0.012, z: -0.12, hw: W / 2, hh: H / 2, r: 0.03, power: 0.75 * on, thick: 0.004, soft: 0.004 }); k.aim({ box: art, w: W, h: H, cx: 0, cy: H / 2, cz: 0, yaw: side * lerp(0.62, 0.05, e) - side * t * 0.02, pitch: 0.035, zoom: lerp(0.84, 0.965, e) + t * 0.004 }); },
        ink(c, t) { if (!tb) return; const y0 = f.wide ? 0 : tr.y - 40; if (!f.wide) { const g = c.createLinearGradient(0, y0, 0, y0 + 90); g.addColorStop(0, 'rgba(3,4,5,0)'); g.addColorStop(1, 'rgba(3,4,5,.62)'); c.fillStyle = g; c.fillRect(0, y0, f.W, f.H - y0); } else shade(c, f, tr, 0.5, false); lit(c, tb, t - 0.4, th, { dur: 0.8 }); },
      };
    }
    case 'views': {
      const n = s.photoIds.length, ps = s.photoIds.map((_, i) => put(k, i)), hues = ps.map((p) => { const v = p.shot.palette, [, C, H] = toLch(v.vivid); return s.items.length && !v.neutral ? lch(0.72, Math.max(0.15, C), H) : th.accent; }), rig = new Rig(k, th.accent), sets = ps.slice(0, N).map((_, i) => rig.lamp({ color: hues[i] })), rims = ps.map((p, i) => rig.rim(p, hues[i])), sp = split(f, 0.22, Math.max(...ps.map((p) => p.W / p.H))), r = sp.text, art = inset(sp.art, 30, 10), named = s.items.length > 0;
      const ti = x.title ? block(x.title, named ? M : D, { ...r, h: named ? 56 : r.h }, { max: named ? 40 : 112, min: named ? 30 : 46, lines: named ? 1 : 3 }) : null, nm = s.items.map((it) => block(it.text, D, { x: r.x, y: r.y + 76, w: r.w, h: r.h - 76 }, { max: 164, min: 54, lines: 2 })), step = 0.95, RR = 1.75;
      return {
        gl(t) { const q = slot(t, d, n), pos = q.i + (q.i < n - 1 ? ease.inOut(clamp((q.p - 0.6) / 0.4)) : 0); let w = 0, h = 0, tot = 0; ps.forEach((p, i) => { const a = (i - pos) * step, near = Math.max(0, 1 - Math.abs(i - pos)), on = ease.inOutSine(near); p.position.set(Math.sin(a) * RR, 0, (Math.cos(a) - 1) * RR); p.visible = Math.abs(a) < 2.2; p.mesh.renderOrder = 20 + Math.round(near * 9); p.exposure(lerp(0.1, 1, on)); rims[i](lerp(0.35, 0.6, on), 0, 0.02); if (i < N) sets[i]({ x: p.position.x, y: p.H * 0.52 + 0.02, z: p.position.z - 0.34, hw: p.W * 0.5, hh: p.H * 0.52, r: 0.05, power: 0.1 + 0.6 * on, fill: 0.42 * on, thick: 0.006 }); w += p.W * near; h += p.H * near; tot += near; }); w /= tot || 1; h /= tot || 1; ps[q.i].sweep(seg(q.t, q.i ? -0.1 : 0.2, 0.9, ease.inOutSine), 0.45); k.aim({ box: art, foot: true, w, h, cx: 0, cy: h / 2, cz: 0, yaw: 0.07 * Math.sin(t * 0.9), pitch: 0.075, zoom: 0.86 }); },
        ink(c, t) { shade(c, f, r, 0.6, sp.stacked); const q = slot(t, d, n), dy = sp.stacked ? 0 : r.h * 0.3; c.save(); c.translate(0, dy); if (ti) lit(c, ti, t - 0.15, th, { color: named ? th.accentInk : th.ink }); if (named) { c.globalAlpha = q.i < n - 1 ? 1 - seg(q.p, 0.72, 0.16, ease.linear) : 1; lit(c, nm[q.i], q.t - (q.i ? -0.05 : 0.2), th, { dur: 0.55 }); } c.restore(); },
      };
    }
    default: {
      const rig = new Rig(k, th.accent), p = put(k), rim = rig.rim(p), panel = rig.lamp(), top = rig.lamp(), sp = split(f, 0.4, p.W / p.H), r = sp.text, Z = 0.88; let y = r.y;
      const lg = k.logo ? { x: r.x, y, w: 260, h: 72 } : null; if (lg) y += 104; const name = block(x.title || x.kicker || '', x.price ? M : D, { x: r.x, y, w: r.w, h: x.price ? 120 : 260 }, { max: x.price ? 46 : 130, min: x.price ? 34 : 50, lines: x.price ? 2 : 3 }); y += name.box.h + 26; const pr = x.price ? block(x.price, D, { x: r.x - 6, y, w: r.w * (x.was ? 0.68 : 1), h: 230 }, { max: 236, min: 80, lines: 1 }) : null; if (pr) y += pr.box.h + 10; const off = x.note ? block(x.note, B, { x: r.x, y, w: r.w, h: 100 }, { max: 40, min: 30, lines: 2 }) : null; y += off ? off.box.h + 34 : 18; const ur = x.url ? block(x.url, B, { x: r.x, y: 0, w: r.w, h: 46 }, { max: 36, min: 28, lines: 1 }) : null, bh = 44 * 2.24, end = y + (x.cta ? bh : 0) + (ur ? 74 : 0), dy = sp.stacked ? 0 : (r.h - (end - r.y)) / 2;
      const art0 = inset(sp.art, 20, 10), from = sp.stacked && p.H > p.W * 0.8 ? Math.max(art0.y, end + 24) : art0.y, art = f.square && from > art0.y ? { x: f.W * 0.43, y: f.H * 0.26, w: f.W * 0.54, h: f.H * 0.64 } : { ...art0, y: from, h: art0.y + art0.h - from }, R = room(p, art, Z), tall = from > art0.y;
      const hh = Math.max(p.H * (tall ? 0.4 : 0.54), Math.min(R.h * (f.format === '9:16' ? 0.44 : 0.36), p.W * 0.7)), hw = Math.min(R.w * 0.42, p.W * 0.36);
      return {
        gl(t) { const e = ease.outQuint(t / 1.9), up = seg(t, 0.1, 0.9, ease.inOut), li = seg(t, 0.35, 0.9, ease.inOutSine); panel({ y: hh * up + 0.02, z: -0.55, hw, hh: Math.max(0.01, hh * up), r: 0.04, power: 0.78 + 0.03 * drift(t, 4), fill: 0.62, thick: 0.006 }); top({ y: 0.03, z: -1.2, hw: 2 * seg(t, 0.5, 1), hh: 0, power: 0.4, thick: 0.005 }); p.silhouette(1 - li, '#020203').exposure(1); rim(0.55, 0, 0.02); p.sweep(seg(t, 0.9, 1.3, ease.inOutSine), 0.45, { color: mix(th.accent, '#ffffff', 0.7) }); k.aim({ box: art, foot: true, yaw: lerp(-0.42, -0.1, e) + t * 0.016, pitch: 0.075, zoom: Z * (lerp(1.1, 1, e) + t * 0.006) }); },
        ink(c, t) { shade(c, f, r, 0.62, sp.stacked); c.save(); c.translate(0, dy); if (lg) logo(c, k.logo, lg, seg(t, 0.1, 0.5)); lit(c, name, t - 0.15, th); if (pr) { sheen(c, pr, t - 0.3, th); was(c, x.was, B, pr.box.x + pr.box.w + 34, pr.lines[0].y, 58, th.soft, t - 0.8); } if (off) lit(c, off, t - 0.6, th, { color: th.soft }); if (x.cta) { const q = seg(t, 0.85, 0.7); if (q > 0) { c.save(); const bw = Math.min(r.w, 520); const g = c.createRadialGradient(r.x + bw * 0.4, y + bh / 2, 10, r.x + bw * 0.4, y + bh / 2, bw * 0.62); g.addColorStop(0, rgba(th.accent, 0.34 * q)); g.addColorStop(1, rgba(th.accent, 0)); c.fillStyle = g; c.fillRect(r.x - bw, y - bw, bw * 3, bw * 2 + bh); c.restore(); } button(c, x.cta, r.x, y, t - 0.8, { face: M, fill: th.accent, ink: th.onAccent, size: 44, radius: 99 }, { maxW: r.w }); } if (ur) { c.translate(0, y + (x.cta ? bh + 28 : 0)); lit(c, ur, t - 1.1, th, { color: th.soft }); } c.restore(); },
      };
    }
  }
}
/** A tube of light carried across the frame; the next scene is what it leaves lit. */
const beam = (color: string, dir: 1 | -1, dur = 0.6): Trans => ({ dur, draw: (c, a, b, p, f) => { const e = ease.inOut(p), u = dir > 0 ? e : 1 - e, x = lerp(-0.12, 1.12, u) * f.W, sk = f.H * 0.05; c.drawImage(a, 0, 0, f.W, f.H); c.fillStyle = `rgba(2,3,4,${0.6 * e})`; c.fillRect(0, 0, f.W, f.H); c.save(); c.beginPath(); const X = dir > 0 ? -f.W : f.W * 2; c.moveTo(X, 0); c.lineTo(x + sk, 0); c.lineTo(x - sk, f.H); c.lineTo(X, f.H); c.clip(); c.drawImage(b, 0, 0, f.W, f.H); c.restore(); c.save(); c.globalCompositeOperation = 'lighter'; c.transform(1, 0, (-2 * sk) / f.H, 1, x + sk, 0); for (const [w, col, al] of [[f.W * 0.34, color, 0.34], [70, color, 0.75], [9, '#ffffff', 1]] as const) { const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, al)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(-w, 0, w * 2, f.H); } c.restore(); } });
export const circuit: Direction = {
  ...DIRS.circuit, faces: [D, B, M], grain: 0.05, vignette: 0.3, scene,
  theme(p, look) {
    // one saturated light. Products without a colour of their own get a hue that flatters them; seed changes which.
    const pick = (a: [number, number, number][]) => a[(Math.max(1, look.seed) - 1) % a.length], ember: [number, number, number] = [0.7, 0.2, 45], red: [number, number, number] = [0.63, 0.24, 25], ice: [number, number, number] = [0.84, 0.13, 205], acid: [number, number, number] = [0.87, 0.22, 122]; const src = look.accent ?? look.primary, [L, C, H] = toLch(src ?? p.vivid), own = src ? C > 0.04 : !p.neutral && C > 0.06;
    const v: [number, number, number] = own ? [clamp(L, 0.68, 0.84), Math.max(0.17, Math.min(0.25, C * 1.25)), H] : pick(p.light ? [red, ice, ember, acid] : [ember, ice, acid, red]), accent = lch(...v), bg = lch(0.09, 0.012, v[2]);
    return { bg, bg2: bg, ink: '#f5f7f9', soft: '#b9bfc6', accent, onAccent: inkOn(accent, '#08090b'), accentInk: apart(accent, '#101114', 6) };
  },
  transition: (i, _a, b, th) => (b.type === 'detail' || b.type === 'lifestyle' ? Tr.zoom(0.5, th.accent) : beam(th.accent, i % 2 ? 1 : -1)),
};
void rrect;
