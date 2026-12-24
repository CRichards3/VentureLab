import { useEffect, useRef, useState } from 'react';
import type { Design } from '../compositions/design';
import { drawScene } from '../engine/canvas';
import type { Scene } from '../engine/scene';
import { sheet } from '../engine/units';
import { cachedScene, designKey, enqueue, sceneFor, type LoadedRoute } from './studio';

/** Paint a finished scene into a canvas at the size it is shown. crop = part of the sheet in mm, for close-ups. */
export function paint(cv: HTMLCanvasElement, scene: Scene, cssW: number, o: { bleed?: number; crop?: { x: number; y: number; w: number; h: number } } = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), b = o.bleed ?? 0, box = o.crop ?? { x: -b, y: -b, w: scene.w + 2 * b, h: scene.h + 2 * b }; const W = Math.max(1, Math.round(cssW * dpr)), s = W / box.w, H = Math.round(box.h * s);
  cv.width = W; cv.height = H; const c = cv.getContext('2d'); if (c) drawScene(c as any, scene, s, -box.x * s, -box.y * s, W, H);
}
/** A real render, drawn when it first comes near the screen. */
export function Render({ design, route, alt, crop, className, eager }: { design: Design; route: LoadedRoute | null | (() => LoadedRoute | null); alt: string; crop?: { x: number; y: number; w: number; h: number }; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), [state, setState] = useState<'wait' | 'done' | 'fail'>('wait'), size = sheet(design.size, design.shape), ratio = crop ? crop.w / crop.h : size.w / size.h; const key = designKey(design, typeof route === 'function' ? null : route);
  useEffect(() => {
    const cv = ref.current!; let dead = false, started = false; const go = () => { if (started) return; started = true; const r = typeof route === 'function' ? null : route; const work = () => { const rr = typeof route === 'function' ? route() : r; const sc = sceneFor(design, rr); paint(cv, sc, cv.clientWidth || 300, { crop }); return true; };
      const fast = cachedScene(design, r); (fast ? Promise.resolve().then(work) : enqueue(work, () => dead)).then(v => { if (!dead && v) setState('done'); }).catch(e => { console.warn(e); if (!dead) setState('fail'); }); };
    if (eager) go(); const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '500px' }); io.observe(cv); return () => { dead = true; io.disconnect(); };
  }, [key]); // eslint-disable-line
  return <span className={`render ${state} ${className ?? ''}`} style={{ aspectRatio: String(ratio) }}><canvas ref={ref} role="img" aria-label={alt} />{state === 'wait' && <span className="drawing">Drawing</span>}{state === 'fail' && <span className="drawing">Could not draw this one</span>}</span>;
}
