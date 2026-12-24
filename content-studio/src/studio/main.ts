import '@fontsource-variable/archivo/wdth.css'; import '@fontsource-variable/martian-mono/index.css'; import '@fontsource-variable/bricolage-grotesque/wdth.css'; import '@fontsource/courier-prime/700.css'; import '@fontsource/courier-prime/400.css';
import * as THREE from 'three';
import { BRAND } from './brand.ts';
import { chunks, linesFor, type Episode, type Line } from './episode.ts';
import { drawCaption, Hud } from './hud.ts';
import type { MakeScene } from './scene.ts';
import { Stage } from './stage.ts';

const eps = import.meta.glob<{ episode: Episode }>('../../episodes/*/episode.ts'), scenes = import.meta.glob<{ default: MakeScene }>('../../episodes/*/scene.ts');
const q = new URLSearchParams(location.search), id = q.get('ep') ?? '', v0 = q.get('v') ?? 'main';
async function boot() {
  const ids = Object.keys(eps).map(k => k.split('/').at(-2)!).filter(k => k[0] !== '_');
  if (!id) { document.body.innerHTML = `<main style="padding:24px"><h1>Episodes</h1>${ids.map(i => `<p><a href="?ep=${i}">${i}</a></p>`).join('')}</main>`; return; }
  const e = (await eps[`../../episodes/${id}/episode.ts`]()).episode, B = BRAND[e.channel], W = 1080, H = 1920;
  await Promise.all([[600, B.font], [700, B.font], [800, B.font], [900, B.font], [700, B.mono]].map(([w, f]) => document.fonts.load(`${w} 40px ${f}`)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; document.body.append(c); const ctx = c.getContext('2d')!, hud = new Hud(ctx, W, H);
  const stage = new Stage(W, H, +(q.get('samples') ?? 8), +(q.get('scale') ?? 1)), shoot = await (await scenes[`../../episodes/${id}/scene.ts`]()).default(stage);
  const def = +(q.get('samples') ?? shoot.samples ?? 8); let voice: Line[] | null = null;
  const caps = (v: string) => chunks(voice ?? linesFor(e, v));
  const frame = (t: number, o: { v?: string; captions?: boolean; samples?: number } = {}) => { const v = o.v ?? v0; const im = stage.render(t, e.fps, x => shoot.pose(x, v), o.samples ?? def); hud.reset(); ctx.drawImage(im, 0, 0); shoot.pose(t, v); shoot.overlay(hud, t, v); if (o.captions) drawCaption(hud, caps(v), t, B.caption); };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = 460; const cx = cv.getContext('2d')!, chud = new Hud(cx, W, 460); // caption strip, y 1160..1620
  Object.assign(window, { __studio: {
    meta: { id: e.id, title: e.title, duration: e.duration, fps: e.fps, W, H },
    shot: (t: number, o: any) => { frame(t, o); return { img: c.toDataURL(o?.png ? 'image/png' : 'image/jpeg', .97).split(',')[1], boxes: hud.boxes }; },
    strip: (t: number, v: string) => { chud.reset(); cx.clearRect(0, 0, W, 460); drawCaption(chud, caps(v), t, { ...B.caption, y: B.caption.y - 1160 }); return cv.toDataURL('image/png').split(',')[1]; },
    thumb: (t: number, v: string, text: string[]) => {
      const im = stage.render(t, e.fps, x => shoot.pose(x, v), 24), shop = e.channel === 'shop-math'; hud.reset(); ctx.drawImage(im, 0, 0); hud.scrim(0, 1000, '6,12,18', .78); let y = 250;
      text.forEach((s, i) => { const st = { font: B.font, weight: shop ? 800 : 900, stretch: shop ? 'condensed' : 'semi-condensed', size: 330, color: i && i === text.length - 1 ? B.accent : '#fff', shadow: .5 }, size = Math.min(330, 330 * 900 / hud.width(s, st)); y += size * .82; hud.text(s, 90, y, { ...st, size }); y += 34; });
      return { img: c.toDataURL('image/png').split(',')[1], boxes: hud.boxes };
    },
    setLines: (l: Line[]) => { voice = l; }, stage, shoot,
    /** Triangles drawn for one pass, shadows included. Above about two million a frame gets slow without a graphics chip. */
    tris: (t: number, v = 'main') => { const i = stage.gl.info; i.autoReset = false; i.reset(); stage.render(t, e.fps, x => shoot.pose(x, v), 1); const n = i.render.triangles; i.autoReset = true; return n; }, gpu: () => { const g = stage.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; },
  } });
  if (q.has('capture')) return;
  document.title = e.title; const bar = document.createElement('div'); bar.className = 'bar'; const btn = document.createElement('button'), r = document.createElement('input'), out = document.createElement('output'), cap = document.createElement('input'), sel = document.createElement('select');
  btn.textContent = 'Play'; r.type = 'range'; r.min = '0'; r.max = String(e.duration); r.step = String(1 / e.fps); r.value = q.get('t') ?? '0'; r.setAttribute('aria-label', 'Position'); cap.type = 'checkbox'; cap.checked = true; cap.setAttribute('aria-label', 'Show captions'); for (const v of ['main', ...e.openings.map(o => o.id)]) sel.append(new Option(v, v)); sel.value = v0; sel.setAttribute('aria-label', 'Opening');
  bar.append(btn, r, out, cap, sel); document.body.append(bar); let play = false, t0 = 0, n0 = 0;
  const show = (t: number, s = 3) => { frame(t, { captions: cap.checked, samples: s, v: sel.value }); r.value = String(t); out.textContent = `${t.toFixed(1)} / ${e.duration} s`; };
  const tick = () => { if (!play) return; const t = t0 + (performance.now() - n0) / 1000; if (t >= e.duration) { play = false; btn.textContent = 'Play'; return; } show(t); requestAnimationFrame(tick); };
  btn.onclick = () => { play = !play; btn.textContent = play ? 'Pause' : 'Play'; if (play) { t0 = +r.value >= e.duration - .1 ? 0 : +r.value; n0 = performance.now(); tick(); } else show(+r.value, 16); }; r.oninput = () => { play = false; btn.textContent = 'Play'; show(+r.value); }; r.onchange = sel.onchange = cap.onchange = () => show(+r.value, 16); show(+r.value, 16);
}
boot().catch(x => { (window as any).__error = String(x?.stack ?? x); console.error(x); }); void THREE;
