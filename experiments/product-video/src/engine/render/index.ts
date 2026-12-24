import { ease } from '../easing';
import { at, totalDuration } from '../timeline';
import { H, W, type Project, type SceneType, type StyleId, type TransitionId } from '../types';
import { datum } from './datum';
import { poster } from './poster';
import { setStyle } from './set';
import { Stage, type Assets, type Ctx, type Rec } from './stage';

export const STYLES: Record<StyleId, { name: string; blurb: string; draw: Record<SceneType, (s: Stage) => void>; transition: TransitionId; font: Project['brand']['font'] }> = {
  poster: { name: 'Poster', blurb: 'Flat colour blocks shove in, type fills the width, everything lands with a bounce.', draw: poster, transition: 'shove', font: 'sofia' },
  datum: { name: 'Datum', blurb: 'A drawing sheet: grid, leaders, dimension lines and tables, moving on one axis.', draw: datum, transition: 'slats', font: 'familjen' },
  set: { name: 'Set', blurb: 'One dark studio. The light comes up and the camera travels to each detail.', draw: setStyle, transition: 'dissolve', font: 'outfit' },
};

/** The opening scene starts this far in, so the first frame (often the thumbnail) already has the product on screen. */
const PREROLL = 0.34;
const localTime = (index: number, t: number) => (index === 0 ? t + PREROLL : t + 0.1);
let layer: HTMLCanvasElement | null = null;
/**
 * Draws the ad at time t. Depends only on its arguments, so the preview, the browser export and the command-line
 * render all produce the same frame. `rec` collects every text box drawn, for tests and the safe-zone overlay.
 */
export function renderFrame(ctx: Ctx, p: Project, assets: Assets, t: number, rec: Rec[] | null = null, opts: { draft?: boolean } = {}) {
  ctx.save(); ctx.globalAlpha = 1; const m = at(p.scenes, t);
  if (!m) { ctx.fillStyle = p.brand.ground; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
  const st = new Stage(ctx, p, assets, rec); const draw = STYLES[p.style].draw;
  const cur = () => { st.ctx = ctx; st.rec = rec; st.enter(m.cur.scene, localTime(m.cur.index, m.local)); ctx.save(); draw[m.cur.scene.type](st); ctx.restore(); };
  if (!m.prev) { cur(); if (opts.draft) stamp(ctx); ctx.restore(); return; }
  const before = () => { st.rec = null; if (m.cur.scene.transition === 'dissolve') st.textAlpha = Math.max(0, 1 - m.mix * 2.6); st.enter(m.prev!.scene, localTime(m.prev!.index, m.prevLocal)); ctx.save(); draw[m.prev!.scene.type](st); ctx.restore(); st.textAlpha = 1; };
  const tr = m.cur.scene.transition, k = m.mix, dir = m.cur.index % 2 ? 1 : -1; before(); const acc = st.pal.a;
  if (tr === 'shove') { const q = ease.panel(k), vert = m.cur.index % 3 === 0; ctx.fillStyle = st.pal.dark; ctx.fillRect(0, 0, W, H); const mv = (x: number, y: number, f: () => void) => { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); f(); ctx.restore(); }; if (vert) { mv(0, -H * q, before); mv(0, H * (1 - q), cur); } else { mv(-dir * W * q, 0, before); mv(dir * W * (1 - q), 0, cur); } }
  else if (tr === 'slats') { const n = 9, w = W / n; ctx.save(); ctx.beginPath(); for (let i = 0; i < n; i++) { const q = ease.panel(Math.max(0, Math.min(1, (k * 1.45 - (dir > 0 ? i : n - 1 - i) * 0.05)))); const h = H * q; ctx.rect(i * w - 0.5, i % 2 ? 0 : H - h, w + 1, h); } ctx.clip(); cur(); ctx.restore(); }
  else if (tr === 'wipe') { const q = ease.panel(k), y = H * (1 - q); ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, H - y); ctx.clip(); cur(); ctx.restore(); ctx.fillStyle = acc; ctx.fillRect(0, y - 26 * Math.sin(Math.PI * k) * 2, W, 26 * Math.sin(Math.PI * k) * 2); }
  else if (tr === 'blades') { const q = ease.panel(k); const X = (-900 + (W + 1800) * q) * 1; ctx.save(); ctx.beginPath(); ctx.moveTo(-900, 0); ctx.lineTo(X + 300, 0); ctx.lineTo(X - 300, H); ctx.lineTo(-900, H); ctx.closePath(); ctx.clip(); cur(); ctx.restore(); if (k < 1) for (const [o, w, c] of [[0, 150, acc], [190, 60, st.pal.light]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X + 300 + o, 0); ctx.lineTo(X + 300 + o + w, 0); ctx.lineTo(X - 300 + o + w, H); ctx.lineTo(X - 300 + o, H); ctx.fill(); } }
  else if (tr === 'dissolve' && typeof document !== 'undefined') {
    layer ??= document.createElement('canvas'); const sc = ctx.getTransform().a || 1; const lw = Math.round(W * sc), lh = Math.round(H * sc); if (layer.width !== lw || layer.height !== lh) { layer.width = lw; layer.height = lh; }
    const l = layer.getContext('2d')!; l.setTransform(sc, 0, 0, sc, 0, 0); l.globalAlpha = 1; l.clearRect(0, 0, W, H); const keep = st.ctx; st.ctx = l as Ctx; st.rec = rec; st.measure = (s, f) => { l.font = `${f.weight} ${f.size}px "${f.family}", sans-serif`; return l.measureText(s).width + s.length * (f.tracking ?? 0) * f.size; }; st.enter(m.cur.scene, localTime(m.cur.index, m.local)); l.save(); draw[m.cur.scene.type](st); l.restore(); st.ctx = keep;
    const q = ease.inOutSine(k); ctx.save(); ctx.globalAlpha = q; const z = 1.05 - 0.05 * ease.outCubic(k); ctx.translate(W / 2, H * 0.55); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.55); ctx.drawImage(layer, 0, 0, W, H); ctx.restore();
  } else cur();
  if (opts.draft) stamp(ctx); ctx.restore();
}
/** Burned into exports whose claims are still open. */
function stamp(ctx: Ctx) { ctx.save(); ctx.fillStyle = '#d92d12'; ctx.fillRect(0, 1700, W, 96); ctx.fillStyle = '#ffffff'; ctx.font = '700 48px "Sofia Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DRAFT · claims not checked', W / 2, 1749); ctx.restore(); }
export const durationOf = (p: Project) => totalDuration(p.scenes);
