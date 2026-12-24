import * as T from 'three';
import { PAD, pinIn, type Shot } from './photo';
import type { Pt } from './types';

const texs = new WeakMap<HTMLCanvasElement, T.CanvasTexture>();
export function tex(c: HTMLCanvasElement, o: { mip?: boolean } = {}): T.CanvasTexture { let t = texs.get(c); if (!t) { t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = o.mip ?? true; t.minFilter = o.mip === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.anisotropy = 4; texs.set(c, t); } return t; }
const VS = `varying vec2 vUv; uniform sampler2D uD; uniform float uDepth; void main(){ vUv=uv; vec3 p=position; p.z+=texture2D(uD,uv).r*uDepth; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
/** Shows the photo's own pixels. Light only ever adds a passing glint and a touch of the room's colour at the edge. */
const FS = `varying vec2 vUv; uniform sampler2D map,uD; uniform float uSweep,uSweepW,uSweepI,uWrap,uFade,uSil,uBounce,uReveal,uAng,uExpo; uniform vec3 uSweepC,uEnv,uFloor,uSilC;
void main(){ vec4 c=texture2D(map,vUv); if(c.a<.004||vUv.y>uReveal) discard; float d=texture2D(uD,vUv).r; vec3 k=c.rgb/max(c.a,.004); float lum=dot(k,vec3(.3,.59,.11));
 float edge=1.-smoothstep(0.,.42,d); k=mix(k,k*uEnv*1.15+uEnv*.06,edge*uWrap); k=mix(k,k*uFloor*1.2+uFloor*.05,pow(1.-vUv.y,4.)*uBounce); k*=uExpo;
 float s=vUv.x*cos(uAng)+vUv.y*sin(uAng)+(d-.5)*.22; float b=exp(-pow((s-uSweep)/uSweepW,2.))*uSweepI*(.18+.82*lum)*(.45+.55*d); k=1.-(1.-k)*(1.-uSweepC*b);
 k=mix(k,uSilC,uSil); float a=c.a*uFade; gl_FragColor=vec4(k*a,a); }`;
const MFS = `varying vec2 vUv; uniform sampler2D map; uniform float uFade; uniform vec3 uC; void main(){ float a=texture2D(map,vUv).a*uFade; gl_FragColor=vec4(uC*a,a); }`;
const RFS = `varying vec2 vUv; uniform sampler2D map; uniform float uFade,uLen; void main(){ vec4 s=vec4(0.); float y=vUv.y; for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) s+=texture2D(map,vUv+vec2(float(i),float(j))*(.0012+y*.012)); s/=15.; float f=uFade*pow(max(0.,1.-y/uLen),1.6); gl_FragColor=s*f; }`;
const blend = { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false } as const;
const col = (c: string) => { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

export interface ProductOpt { /** 0 flat .. 1 full relief */ relief?: number; reflect?: number; shadow?: number; shadowColor?: string; /** floor direction the shadow falls: x sideways, z towards (+) or away from (-) the camera */ cast?: { x: number; z: number }; contact?: number; env?: string; floor?: string; wrap?: number; bounce?: number }
/** A photo standing in the set. Origin is the middle of its base; the longer side is about 1 unit. */
export class Product extends T.Group {
  readonly W: number; readonly H: number; readonly shot: Shot; readonly body = new T.Group(); readonly mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private sh?: T.Mesh; private ct?: T.Mesh; private blob?: T.Mesh; private proxy?: T.Mesh; private rf?: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>; private o: Required<ProductOpt>;
  constructor(shot: Shot, opt: ProductOpt = {}) {
    super(); this.shot = shot; const o = (this.o = { relief: 0.5, reflect: 0, shadow: 0.42, shadowColor: '#101014', cast: { x: 0.35, z: -0.42 }, contact: 0.62, env: '#ffffff', floor: '#ffffff', wrap: 0.22, bounce: 0.12, ...opt });
    const k = Math.min(1, 1.28 / shot.aspect); this.H = k; this.W = k * shot.aspect; const W = this.W, H = this.H, white = blank();
    const u = { map: { value: tex(shot.img) }, uD: { value: shot.depth ? tex(shot.depth) : white }, uDepth: { value: shot.depth ? 0.2 * Math.min(W, H) * o.relief : 0 }, uSweep: { value: -9 }, uSweepW: { value: 0.09 }, uSweepI: { value: 0 }, uSweepC: { value: new T.Vector3(1, 1, 1) }, uAng: { value: 0.5 }, uWrap: { value: shot.cut ? o.wrap : 0 }, uEnv: { value: col(o.env) }, uFloor: { value: col(o.floor) }, uBounce: { value: shot.cut ? o.bounce : 0 }, uFade: { value: 1 }, uSil: { value: 0 }, uSilC: { value: col('#000000') }, uReveal: { value: 2 }, uExpo: { value: 1 } };
    const g = new T.PlaneGeometry(W, H, shot.depth ? 80 : 1, shot.depth ? 80 : 1); g.translate(0, H / 2, 0); this.mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, ...blend })); this.mesh.renderOrder = 20; this.body.add(this.mesh); this.add(this.body);
    if (shot.cut) { this.proxy = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex(shot.img), alphaTest: 0.5, colorWrite: false, depthWrite: false, side: T.DoubleSide })); this.proxy.castShadow = false; this.body.add(this.proxy); }
    const flat = (map: T.Texture, a: number, c = o.shadowColor) => new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: MFS, uniforms: { map: { value: map }, uFade: { value: a }, uC: { value: col(c) } }, ...blend, depthTest: false });
    if (shot.shadow && o.shadow > 0) { const w2 = W * (1 + 2 * PAD), h2 = H * (1 + 2 * PAD), q = new T.PlaneGeometry(1, 1, 1, 12), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 0.5) * h2 - H * PAD; p.setXYZ(i, p.getX(i) * w2 + v * o.cast.x, 0.001, v * o.cast.z); } this.sh = new T.Mesh(q, flat(tex(shot.shadow), o.shadow)); this.sh.renderOrder = 8; this.sh.frustumCulled = false; this.add(this.sh); }
    if (shot.contact && o.contact > 0) { const q = new T.PlaneGeometry(W * (1 + 2 * PAD), H * (1 + 2 * PAD)); q.translate(0, H / 2, -0.002); this.ct = new T.Mesh(q, flat(tex(shot.contact), o.contact)); this.ct.renderOrder = 10; this.add(this.ct); const fw = (shot.foot.x1 - shot.foot.x0) * W, b = new T.PlaneGeometry(Math.max(0.25, fw) * 1.7, Math.max(0.16, Math.min(0.5, fw * 0.5))); b.rotateX(-Math.PI / 2); b.translate(((shot.foot.x0 + shot.foot.x1) / 2 - 0.5) * W, 0.001, -0.02); this.blob = new T.Mesh(b, flat(blobTex(), o.contact * 0.75)); this.blob.renderOrder = 9; this.add(this.blob); }
    if (o.reflect > 0 && shot.cut) { const q = new T.PlaneGeometry(W, H); q.translate(0, H / 2, 0); this.rf = new T.Mesh(q, new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: RFS, uniforms: { map: { value: tex(shot.img) }, uFade: { value: o.reflect }, uLen: { value: 0.55 } }, ...blend, depthTest: false, side: T.DoubleSide })); this.rf.scale.y = -1; this.rf.renderOrder = 7; this.add(this.rf); }
  }
  /** Real shadow from the key light, for products near a wall. */
  cast(on = true) { if (this.proxy) this.proxy.castShadow = on; return this; }
  private u(k: string) { return this.mesh.material.uniforms[k]; }
  /** Glint crossing the product. p runs 0..1 from one side to the other. */
  sweep(p: number, i = 0.5, o: { color?: string; width?: number; angle?: number } = {}) { this.u('uSweep').value = -0.35 + p * 2; this.u('uSweepI').value = p <= 0 || p >= 1 ? 0 : i; if (o.color) this.u('uSweepC').value = col(o.color); if (o.width) this.u('uSweepW').value = o.width; if (o.angle !== undefined) this.u('uAng').value = o.angle; return this; }
  fade(a: number) { this.u('uFade').value = a; this.mesh.visible = a > 0.002; this.ground(); return this; }
  silhouette(k: number, c: string) { this.u('uSil').value = k; this.u('uSilC').value = col(c); return this; }
  reveal(p: number) { this.u('uReveal').value = p >= 1 ? 2 : p; return this; }
  exposure(k: number) { this.u('uExpo').value = k; return this; }
  /** Lift off the floor: the shadow spreads and fades as it would. */
  lift(y: number, roll = 0, x = 0) { this.body.position.set(x, y, 0); this.body.rotation.z = roll; this.ground(); return this; }
  turn(yaw: number, pitch = 0) { this.body.rotation.y = yaw; this.body.rotation.x = pitch; return this; }
  private ground() { const y = Math.max(0, this.body.position.y), f = this.u('uFade').value as number, near = Math.max(0, 1 - y / 0.35), set = (m: T.Mesh | undefined, a: number) => { if (m) { (m.material as T.ShaderMaterial).uniforms.uFade.value = a; m.visible = a > 0.003; m.position.x = this.body.position.x; } }; set(this.ct, this.o.contact * near * near * f); set(this.blob, this.o.contact * (0.25 + 0.5 * near) * f); set(this.sh, this.o.shadow * (0.35 + 0.65 * near) * f); if (this.rf) { set(this.rf, this.o.reflect * f); this.rf.position.y = -y; } }
  /** Point on the photo (0..1 in the source file, or the trimmed product) in world space. */
  at(p: Pt, trimmed = false): T.Vector3 { const q = trimmed ? p : pinIn(this.shot, p); this.updateWorldMatrix(true, true); return this.mesh.localToWorld(new T.Vector3((q.x - 0.5) * this.W, (1 - q.y) * this.H, 0.02)); }
  dispose() { this.traverse((m) => { if (m instanceof T.Mesh) { m.geometry.dispose(); (m.material as T.Material).dispose(); } }); }
}
let _b: T.CanvasTexture | null = null, _w: T.DataTexture | null = null;
export function blobTex() { if (!_b) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10; g.addColorStop(t, `rgba(0,0,0,${(1 - t) ** 2.2})`); } x.fillStyle = g; x.fillRect(0, 0, 128, 128); _b = new T.CanvasTexture(c); _b.premultiplyAlpha = true; } return _b; }
function blank() { if (!_w) { _w = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); _w.needsUpdate = true; } return _w; }
