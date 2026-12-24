import { useEffect, useRef, useState } from 'react';
import type { Design } from '../compositions/design';
import { drawScene } from '../engine/canvas';
import type { Scene } from '../engine/scene';
import { sheet } from '../engine/units';
import { draw, queue } from './data';
import rooms from './rooms/index.json';
const roomFiles = import.meta.glob('./rooms/*.webp', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
type Rect = { x: number; y: number; w: number; h: number };
/** The real drawing, made again each time the design changes. `wait` lets typing finish first. */
export function Live({ design, onScene, alt, crop, wait = 180 }: { design: Design; onScene?: (s: Scene) => void; alt: string; crop?: Rect; wait?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [st, setSt] = useState<'busy' | 'done' | 'bad'>('busy'), key = JSON.stringify(design), z = sheet(design.size, design.shape), box = crop ?? { x: 0, y: 0, w: z.w, h: z.h };
  useEffect(() => {
    let dead = false; setSt('busy'); const t = setTimeout(() => { queue(() => { const cv = ref.current; if (!cv) return true; const s = draw(design), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(300, Math.round(cv.clientWidth * dpr)), k = W / box.w, H = Math.round(box.h * k); cv.width = W; cv.height = H; drawScene(cv.getContext('2d') as any, s, k, -box.x * k, -box.y * k, W, H); onScene?.(s); return true; }, () => dead).then(v => { if (!dead && v) setSt('done'); }).catch(() => { if (!dead) setSt('bad'); }); }, wait); return () => { dead = true; clearTimeout(t); };
  }, [key, box.x, box.y, box.w]); // eslint-disable-line
  return <span className={`live ${st}`} style={{ aspectRatio: `${box.w} / ${box.h}` }}><canvas ref={ref} role="img" aria-label={alt} />{st === 'busy' && <span className="busy">Drawing</span>}{st === 'bad' && <span className="busy">This could not be drawn. Change the last thing you typed.</span>}</span>;
}
export const roomFor = (room: string, d: Design) => { const z = sheet(d.size, d.shape), shape = z.w === z.h ? 'square' : z.w > z.h ? 'landscape' : 'portrait', all = rooms as Record<string, number[]>; const k = [`${room}-${shape}`, ...['cabin', 'sofa', 'desk', 'ledge', 'night'].map(r => `${r}-${shape}`)].find(n => all[n])!; return { key: k, src: roomFiles[`./rooms/${k}-blank.webp`], box: all[k] }; };
/** One of our own modelled rooms with the drawing laid over the blank print in its frame. */
export function Wall({ room, design, alt, onScene, wait }: { room: string; design: Design; alt: string; onScene?: (s: Scene) => void; wait?: number }) {
  const r = roomFor(room, design), [x, y, w, h] = r.box, z = sheet(design.size, design.shape), fit = z.w / z.h > (w * 4) / (h * 3) ? { width: `${w}%`, left: `${x}%`, top: `${y + (h - (w * 4 / 3) * (z.h / z.w)) / 2}%` } : { width: `${h * 0.75 * (z.w / z.h)}%`, left: `${x + (w - h * 0.75 * (z.w / z.h)) / 2}%`, top: `${y}%` };
  return <span className="wall"><img src={r.src} alt="" width={1600} height={1200} /><span className="hung" style={fit}><Live design={design} alt={alt} onScene={onScene} wait={wait} /></span></span>;
}
