/**
 * Stage: a WebGL renderer that shoots every frame the way a camera does.
 * Each frame is the average of N passes. Every pass moves the shutter time, the lens, the pixel grid,
 * the sun and the sky a little. The average gives motion blur, depth of field, anti-aliasing,
 * soft shadows and sky occlusion, with no noise and no flicker. Films stay pure functions of time.
 */
import * as THREE from 'three';

export interface Look {
  exposure: number; contrast: number; saturation: number; vignette: number; grain: number; bloom: number; bloomAt: number;
  lift: [number, number, number]; gain: [number, number, number];
}
export const LOOK: Look = { exposure: 1, contrast: 1.06, saturation: 1.06, vignette: .28, grain: .028, bloom: .10, bloomAt: 1.0, lift: [0, 0, 0], gain: [1, 1, 1] };

export interface Lens { shutter: number; aperture: number; focus: number }
export interface Sun { az: number; el: number; color: THREE.ColorRepresentation; power: number; size: number }
export interface Sky { color: THREE.ColorRepresentation; power: number; env: number }

/** Low-discrepancy points: the same set each frame, so nothing shimmers. */
const R2 = (i: number, s = 0) => [(0.5 + s + i * 0.7548776662466927) % 1, (0.5 + s + i * 0.5698402909980532) % 1] as const;
const disc = (u: number, v: number) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)] as const; };

const VERT = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quad = (frag: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });

export class Stage {
  gl: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera;
  key: THREE.DirectionalLight; sky: THREE.DirectionalLight; fill: THREE.HemisphereLight;
  samples: number; look: Look = { ...LOOK }; lens: Lens = { shutter: .5, aperture: 0, focus: 10 };
  sun: Sun = { az: -.8, el: .9, color: 0xfff0dc, power: 3.2, size: .045 };
  dome: Sky = { color: 0xbfd6ea, power: 1.5, env: .5 };
  /** Where the shadow maps look, and how wide. Set it to the subject. */
  focusArea = { x: 0, y: 0, z: 0, r: 10 };
  /** Vertical shift of the picture in half-frames: +0.2 moves the subject up without tilting the camera. */
  shiftY = 0; shiftX = 0;
  private sub: THREE.WebGLRenderTarget; private acc: THREE.WebGLRenderTarget; private bl: THREE.WebGLRenderTarget[];
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private q: THREE.Mesh; private qs = new THREE.Scene();
  private add: THREE.ShaderMaterial; private down: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private out: THREE.ShaderMaterial;

  /** `scale` below 1 draws each pass smaller and rebuilds the full picture from the sub-pixel offsets of all passes. */
  constructor(public W: number, public H: number, samples = 8, public scale = 1) {
    this.samples = samples;
    this.gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.shadowMap.autoUpdate = true;
    this.gl.toneMapping = THREE.NoToneMapping; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.autoClear = true;
    this.cam = new THREE.PerspectiveCamera(30, W / H, .1, 1000);
    this.key = new THREE.DirectionalLight(0xffffff, 3); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.radius = 1.6;
    this.sky = new THREE.DirectionalLight(0xffffff, 1); this.sky.castShadow = true; this.sky.shadow.mapSize.set(1024, 1024); this.sky.shadow.radius = 3.5;
    this.fill = new THREE.HemisphereLight(0xffffff, 0x888888, .3);
    this.scene.add(this.key, this.key.target, this.sky, this.sky.target, this.fill);
    const rt = (w: number, h: number, depth = false) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.sub = rt(Math.round(W * scale), Math.round(H * scale), true); this.acc = rt(W, H); this.bl = [4, 4, 16, 16].map(d => rt(Math.ceil(W / d), Math.ceil(H / d)));
    this.add = quad('uniform sampler2D a; uniform float k; uniform vec2 o; varying vec2 v; void main(){ gl_FragColor=vec4(min(texture2D(a,v+o).rgb,vec3(24.))*k,1.); }', { a: { value: this.sub.texture }, o: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    this.down = quad('uniform sampler2D a; uniform vec2 px; uniform float at; varying vec2 v; vec3 g(vec2 o){ vec3 c=texture2D(a,v+o*px).rgb; float l=max(c.r,max(c.g,c.b)); return c*smoothstep(at,at+.6,l); } void main(){ gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.); }', { a: { value: null }, px: { value: new THREE.Vector2() }, at: { value: 1 } });
    this.blur = quad('uniform sampler2D a; uniform vec2 d; varying vec2 v; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-8;i<=8;i++){ float f=float(i), g=exp(-f*f*.035); c+=texture2D(a,v+d*f).rgb*g; w+=g; } gl_FragColor=vec4(c/w,1.); }', { a: { value: null }, d: { value: new THREE.Vector2() } });
    this.out = quad(`uniform sampler2D a,b1,b2; uniform float ex,con,sat,vig,gr,bk,seed,shp; uniform vec3 lift,gain; uniform vec2 res; varying vec2 v;
      // Filmic curve with a gentle shoulder that keeps hue (applied to the peak channel, then a little per channel).
      vec3 curve(vec3 x){ return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); }
      vec3 tone(vec3 c){ float p=max(c.r,max(c.g,c.b)); vec3 r=p>1e-5?c/p*curve(vec3(p)).r:c; return mix(r,curve(c),.45); }
      float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
      void main(){ vec3 c=texture2D(a,v).rgb; if(shp>0.){ vec2 e=1./res; vec3 n0=texture2D(a,v+vec2(e.x,0.)).rgb,n1=texture2D(a,v-vec2(e.x,0.)).rgb,n2=texture2D(a,v+vec2(0.,e.y)).rgb,n3=texture2D(a,v-vec2(0.,e.y)).rgb; vec3 lo=min(c,min(min(n0,n1),min(n2,n3))),hi=max(c,max(max(n0,n1),max(n2,n3))); c=clamp(c+shp*(c*4.-n0-n1-n2-n3)*.25,lo*.9,hi*1.1); } c*=ex; c+=bk*(texture2D(b1,v).rgb*.45+texture2D(b2,v).rgb*.8);
        vec2 q=(v-.5)*vec2(res.x/res.y,1.); float d=dot(q,q); c*=1.-vig*smoothstep(.06,.52,d);
        c=tone(c*.82); c=c*gain+lift*(1.-c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=clamp(c,0.,1.);
        c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=(c-.5)*con+.5;
        float n=h(gl_FragCoord.xy+seed*61.)+h(gl_FragCoord.yx+seed*37.+11.)-1.; float m=dot(c,vec3(.33)); c+=n*gr*(1.-.6*m); gl_FragColor=vec4(c,1.); }`,
      { a: { value: this.acc.texture }, b1: { value: this.bl[1].texture }, b2: { value: this.bl[3].texture }, ex: { value: 1 }, con: { value: 1 }, sat: { value: 1 }, vig: { value: 0 }, gr: { value: 0 }, bk: { value: 0 }, seed: { value: 0 }, shp: { value: scale < 1 ? .55 : 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, res: { value: new THREE.Vector2(W, H) } });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.add); this.q.frustumCulled = false; this.qs.add(this.q);
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true) { this.q.material = m; this.gl.setRenderTarget(to); if (clear) this.gl.clear(); this.gl.render(this.qs, this.ortho); }

  /** Reflections and soft fill: paint a small room of light cards once, keep it as an environment. */
  environment(build: (s: THREE.Scene) => void, blur = .02) { const s = new THREE.Scene(); build(s); const p = new THREE.PMREMGenerator(this.gl); const t = p.fromScene(s, blur, .1, 1000).texture; p.dispose(); return t; }

  aim(px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = this.cam.fov, roll = 0) {
    this.cam.fov = fov; this.cam.position.set(px, py, pz); this.cam.up.set(Math.sin(roll), Math.cos(roll), 0); this.cam.lookAt(tx, ty, tz);
  }
  private place(l: THREE.DirectionalLight, d: THREE.Vector3) {
    const a = this.focusArea, o = l.shadow.camera; l.target.position.set(a.x, a.y, a.z); l.position.set(a.x, a.y, a.z).addScaledVector(d, a.r * 4); l.target.updateMatrixWorld();
    if (o.right !== a.r || o.far !== a.r * 8) { o.left = o.bottom = -a.r; o.right = o.top = a.r; o.near = a.r * .05; o.far = a.r * 8; o.updateProjectionMatrix(); }
    const texel = 2 * a.r / l.shadow.mapSize.x; l.shadow.normalBias = texel * 1.6; l.shadow.bias = -.0006;
  }
  /** `pose(t)` must set up the whole scene, camera and lights for time t. It is called once per pass. */
  render(t: number, fps: number, pose: (t: number) => void, samples = this.samples) {
    const { gl, cam } = this, d = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3(), p0 = new THREE.Vector3();
    gl.setRenderTarget(this.acc); gl.setClearColor(0, 1); gl.clear();
    for (let i = 0; i < samples; i++) {
      const [a1, a2] = R2(i), [b1, b2] = R2(i, .31), [c1, c2] = R2(i, .62), [e1, e2] = R2(i, .17), tt = samples > 1 ? ((i * 0.61803398875) % 1 - .5) * this.lens.shutter / fps : 0;
      pose(Math.max(0, t + tt));
      const S = this.sun, ce = Math.cos(S.el); d.set(Math.sin(S.az) * ce, Math.sin(S.el), Math.cos(S.az) * ce);
      r.set(d.z, 0, -d.x).normalize(); u.crossVectors(d, r); const [sx, sy] = disc(samples > 1 ? b1 : 0, b2); d.addScaledVector(r, sx * S.size).addScaledVector(u, sy * S.size).normalize(); this.key.color.set(S.color); this.key.intensity = S.power; this.place(this.key, d);
      const rr = Math.sqrt(samples > 1 ? c1 : .15) * .97, aa = c2 * Math.PI * 2; d.set(rr * Math.cos(aa), Math.sqrt(1 - rr * rr), rr * Math.sin(aa)); this.sky.color.set(this.dome.color); this.sky.intensity = this.dome.power; this.place(this.sky, d); this.scene.environmentIntensity = this.dome.env;
      cam.aspect = this.W / this.H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const P = cam.projectionMatrix.elements; if (samples > 1) { const k = this.scale < 1 ? 2 / this.scale : 2.2, jx = (a1 - .5) * k / this.W, jy = (a2 - .5) * k / this.H; P[8] += jx; P[9] += jy; if (this.scale < 1) this.add.uniforms.o.value.set(-jx / 2, -jy / 2); } else this.add.uniforms.o.value.set(0, 0); P[8] += this.shiftX; P[9] -= this.shiftY;
      if (this.lens.aperture > 0 && samples > 1) { const [lx, ly] = disc(e1, e2), ap = this.lens.aperture; p0.copy(cam.position); r.setFromMatrixColumn(cam.matrixWorld, 0); u.setFromMatrixColumn(cam.matrixWorld, 1); cam.position.addScaledVector(r, lx * ap).addScaledVector(u, ly * ap); cam.updateMatrixWorld(); P[8] -= P[0] * lx * ap / this.lens.focus; P[9] -= P[5] * ly * ap / this.lens.focus; }
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      gl.autoClear = true; gl.setRenderTarget(this.sub); gl.render(this.scene, cam);
      if (this.lens.aperture > 0 && samples > 1) { cam.position.copy(p0); cam.updateMatrixWorld(); }
      gl.autoClear = false; this.add.uniforms.k.value = 1 / samples; this.pass(this.add, this.acc, false);
    }
    void f; const L = this.look, o = this.out.uniforms;
    if (L.bloom > 0) {
      const [q0, q1, s0, s1] = this.bl, D = this.down.uniforms, B = this.blur.uniforms;
      D.a.value = this.acc.texture; D.px.value.set(1.5 / this.W, 1.5 / this.H); D.at.value = L.bloomAt / L.exposure; this.pass(this.down, q0);
      const g = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, x: number, y: number) => { B.a.value = from.texture; B.d.value.set(x, y); this.pass(this.blur, to); };
      g(q0, q1, 1 / q0.width, 0); g(q1, q0, 0, 1 / q0.height); D.at.value = -1; D.a.value = q0.texture; D.px.value.set(1.5 / q0.width, 1.5 / q0.height); this.pass(this.down, s0); g(s0, s1, 1.2 / s0.width, 0); g(s1, s0, 0, 1.2 / s0.height); g(s0, s1, 1 / s0.width, 0);
      o.b1.value = q0.texture; o.b2.value = s1.texture;
    }
    o.ex.value = L.exposure; o.con.value = L.contrast; o.sat.value = L.saturation; o.vig.value = L.vignette; o.gr.value = L.grain; o.bk.value = L.bloom; o.seed.value = Math.round(t * fps) % 97; o.lift.value.set(...L.lift); o.gain.value.set(...L.gain);
    this.pass(this.out, null); gl.setRenderTarget(null); return gl.domElement;
  }
  /** Screen position (pixels) of a world point, using the unjittered camera of the last pose. */
  toScreen(x: number, y: number, z: number): [number, number, number] {
    this.cam.aspect = this.W / this.H; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); const e = this.cam.projectionMatrix.elements; e[8] += this.shiftX; e[9] -= this.shiftY;
    const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, v.z];
  }
}
