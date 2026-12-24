import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAssets, loadFonts } from '../engine/loader';
import { durationOf, renderFrame } from '../engine/render';
import type { Assets, Ctx } from '../engine/render/stage';
import { SAFE } from '../engine/safe';
import { H, W, type Project } from '../engine/types';

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Load = { state: 'loading' } | { state: 'ready'; assets: Assets } | { state: 'error'; message: string };

/** Decodes the photos and fonts a project needs; keeps showing the last good set while new ones load. */
export function useAssets(p: Project): Load {
  const [l, set] = useState<Load>({ state: 'loading' }); const key = p.photos.map((x) => `${x.id}${x.src.length}${x.src.slice(-24)}${x.cutout}${x.focal.x}${x.focal.y}${JSON.stringify(x.pins)}`).join('|') + p.brand.font;
  useEffect(() => { let live = true; Promise.all([loadAssets(p), loadFonts([p.brand.font])]).then(([assets]) => live && set({ state: 'ready', assets }), (e: Error) => live && set({ state: 'error', message: e.message })); return () => { live = false; }; }, [key]); // eslint-disable-line
  return l;
}

export function drawTo(c: HTMLCanvasElement, p: Project, a: Assets, t: number, o: { safe?: boolean; draft?: boolean } = {}) {
  const x = c.getContext('2d') as Ctx; x.setTransform(c.width / W, 0, 0, c.width / W, 0, 0); x.imageSmoothingQuality = 'high'; renderFrame(x, p, a, t, null, { draft: o.draft }); if (o.safe) overlay(x);
}
/** What TikTok and Reels put on top of an ad, blocked out. Preview only, never exported. */
function overlay(x: Ctx) {
  x.save(); x.fillStyle = 'rgba(200,41,15,0.26)'; x.fillRect(0, 0, W, SAFE.y); x.fillRect(0, SAFE.y + SAFE.h, W, H - SAFE.y - SAFE.h); x.fillRect(0, SAFE.y, SAFE.x, SAFE.h); x.fillRect(SAFE.x + SAFE.w, SAFE.y, W - SAFE.x - SAFE.w, SAFE.h); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(SAFE.x, SAFE.y, SAFE.w, SAFE.h);
  x.fillStyle = '#fff'; x.font = '700 38px "Archivo Variable", sans-serif'; x.textBaseline = 'middle'; x.fillText('Tabs and search', 60, 150); x.fillText('Handle, caption, button', 60, 1600); x.translate(1030, 1000); x.rotate(Math.PI / 2); x.fillText('Like, comment, share', 0, 0); x.restore();
}

/** A self-running reel for the landing page. Drawn live by the renderer; there is no video file here. */
export function Reel({ project, start = 0, still, label, max = 420, className }: { project: Project; start?: number; still?: number; label: string; max?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null); const l = useAssets(project); const [on, setOn] = useState(() => !reduced()); const t = useRef(still ?? start); const seen = useRef(true); const d = durationOf(project);
  useEffect(() => { const c = ref.current; if (!c || l.state !== 'ready') return; const fit = () => { const w = Math.min(max * 1.5, Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1))); if (w && c.width !== w) { c.width = w; c.height = Math.round((w * 16) / 9); } drawTo(c, project, l.assets, t.current); }; fit(); const ro = new ResizeObserver(fit); ro.observe(c); const io = new IntersectionObserver((e) => { seen.current = !!e[0]?.isIntersecting; }, { threshold: 0.05 }); io.observe(c);
    let raf = 0, last = 0; const tick = (now: number) => { raf = requestAnimationFrame(tick); if (!on || !seen.current) { last = now; return; } if (now - last < 31) return; const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; t.current = (t.current + dt) % d; drawTo(c, project, l.assets, t.current); }; raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); }; }, [l, on, project, d, max]);
  return <div className={`reel ${className ?? ''}`}><canvas ref={ref} role="img" aria-label={label} width={270} height={480} />{l.state === 'error' && <p className="reel-err">{l.message}</p>}<button className="reel-btn" onClick={() => setOn(!on)} aria-label={`${on ? 'Pause' : 'Play'}: ${label}`}>{on ? <Pause /> : <Play />}</button></div>;
}
/** One frame at a given time, redrawn when the time changes. */
export function Frame({ project, t, assets, w = 270, label, safe }: { project: Project; t: number; assets?: Assets; w?: number; label: string; safe?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null); const own = useAssets(project); const a = assets ?? (own.state === 'ready' ? own.assets : null); useEffect(() => { if (ref.current && a) drawTo(ref.current, project, a, t, { safe }); }, [a, project, t, safe]); return <canvas ref={ref} width={w} height={Math.round((w * 16) / 9)} role="img" aria-label={label} />;
}
export const Play = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 3l12 7-12 7z" fill="currentColor" /></svg>;
export const Pause = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 3h4v14H4zM12 3h4v14h-4z" fill="currentColor" /></svg>;

export function useClock(duration: number) {
  const [t, setT] = useState(0); const [playing, setPlaying] = useState(false); const now = useRef(0); const seek = useCallback((x: number) => { const v = Math.max(0, Math.min(duration - 0.001, x)); now.current = v; setT(v); }, [duration]);
  useEffect(() => { if (now.current > duration) seek(0); }, [duration, seek]);
  useEffect(() => { if (!playing) return; let raf = 0, last = performance.now(); const tick = (n: number) => { raf = requestAnimationFrame(tick); if (n - last < 30) return; now.current = (now.current + Math.min(0.12, (n - last) / 1000)) % Math.max(0.1, duration); last = n; setT(now.current); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [playing, duration]);
  return { t, seek, playing, setPlaying };
}
