import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/martian-mono/index.css';
import type { Film } from './engine/film';
import { toSrt } from './engine/film';

const loaders: Record<string, () => Promise<{ film: Film }>> = {
  'scale-theory': () => import('./films/scale-theory'),
  'borderline': () => import('./films/borderline'),
  'shop-math': () => import('./films/shop-math'),
  'marbles': () => import('./films/marbles'),
  'inside-toilet': () => import('./films/inside-toilet'),
};
const q = new URLSearchParams(location.search);
const id = q.get('film') ?? 'scale-theory';
const capture = q.has('capture');

async function boot() {
  const { film } = await loaders[id]();
  const c = document.createElement('canvas'); c.width = film.W; c.height = film.H;
  document.body.append(c);
  const ctx = c.getContext('2d')!;
  await Promise.all(['400', '600', '700', '850', '900'].map(w => document.fonts.load(`${w} 40px "Archivo Variable"`)));
  await document.fonts.load('400 30px "Martian Mono Variable"');
  await film.init();
  const at = (t: number) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; film.draw(ctx, t); };
  Object.assign(window, {
    __film: { id: film.id, duration: film.duration, fps: film.fps, W: film.W, H: film.H, srt: toSrt(film.captions) },
    __frame: (t: number, q = 0.95) => { at(t); return c.toDataURL('image/jpeg', q).slice(23); },
  });
  if (capture) return;
  // Review player
  document.title = film.title;
  const bar = document.createElement('div'); bar.className = 'bar';
  const btn = document.createElement('button'); btn.textContent = 'Play';
  const r = document.createElement('input'); r.type = 'range'; r.min = '0'; r.max = String(film.duration); r.step = String(1 / film.fps); r.value = '0'; r.setAttribute('aria-label', 'Position');
  const out = document.createElement('output');
  bar.append(btn, r, out); document.body.append(bar);
  let playing = false, t0 = 0, last = 0;
  const show = (t: number) => { at(t); r.value = String(t); out.textContent = `${t.toFixed(1)} / ${film.duration.toFixed(1)} s`; };
  const tick = (now: number) => { if (!playing) return; const t = t0 + (now - last) / 1000; if (t >= film.duration) { playing = false; btn.textContent = 'Play'; show(film.duration - 0.01); return; } show(t); requestAnimationFrame(tick); };
  btn.onclick = () => { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; if (playing) { t0 = +r.value >= film.duration - 0.1 ? 0 : +r.value; last = performance.now(); requestAnimationFrame(tick); } };
  r.oninput = () => { playing = false; btn.textContent = 'Play'; show(+r.value); };
  show(0);
}
boot().catch(e => { (window as any).__error = String(e?.stack ?? e); console.error(e); });
