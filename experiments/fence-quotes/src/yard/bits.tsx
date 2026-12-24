import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { FenceSpec } from '../engine/types';
import { layoutSite } from '../engine/layout';
import { emptySite, runFrom } from '../engine/jobs';
import { draw3d, type Cam, type Scene } from './view3d';
import { onColor, readable } from './color';
import type { HeadFont, Look, Supplier } from './model';

export const FONT: Record<HeadFont, string> = { slab: "'Zilla Slab', Rockwell, serif", grotesk: "'Archivo', Arial, sans-serif", condensed: "'Big Shoulders', 'Arial Narrow', sans-serif", plain: "'Public Sans', Arial, sans-serif" };
export function theme(s: Supplier): CSSProperties {
  const b = s.brand; return { '--brand': b.primary, '--on-brand': onColor(b.primary), '--brand-text': readable(b.primary), '--accent': b.accent, '--on-accent': onColor(b.accent), '--display': FONT[b.font], '--r': b.corners === 'square' ? '0px' : b.corners === 'soft' ? '5px' : '10px', '--track': b.font === 'condensed' ? '.01em' : '-.01em' } as CSSProperties;
}
export function useCanvas(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null), [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => { const el = ref.current?.parentElement; if (!el) return; const m = () => setSize(o => (o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight })); m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { const c = ref.current; if (!c || !size.w || !size.h) return; const id = requestAnimationFrame(() => { const d = Math.min(2, window.devicePixelRatio || 1); if (c.width !== Math.round(size.w * d) || c.height !== Math.round(size.h * d)) { c.width = Math.round(size.w * d); c.height = Math.round(size.h * d); } const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); draw(x, size.w, size.h); }); return () => cancelAnimationFrame(id); }, [size, ...deps]); // eslint-disable-line
  return ref;
}
const SWATCH = (() => { const run = runFrom([{ len: 14.4 }]); return { ...emptySite(), runs: [run] }; })();
/** A short piece of the real fence, drawn by the same code as the 3D view, so the card never shows something the plan will not. */
export function Swatch({ spec, look }: { spec: FenceSpec; look: Look }) {
  const ref = useCanvas((c, w, h) => { const layout = layoutSite(SWATCH, { ...spec, layoutMode: 'even', maxSpacingFt: Math.min(spec.maxSpacingFt, 7.3) }); draw3d(c, w, h, { site: SWATCH, layout, spec, look, house: null, bare: true }, { yaw: -0.42, pitch: 0.2, zoom: 1 }); }, [spec.systemId, spec.heightFt, look.face, look.post]);
  return <span className="swatch"><canvas ref={ref} aria-hidden="true" /></span>;
}
/** Drag to turn it, pinch or use the buttons to zoom, arrow keys when focused. */
export function Yard3D({ scene, label }: { scene: Scene; label: string }) {
  const [cam, setCam] = useState<Cam>({ yaw: 0.5, pitch: 0.56, zoom: 1 }), drag = useRef<{ x: number; y: number; c: Cam } | null>(null), pts = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef<{ d: number; z: number } | null>(null);
  const ref = useCanvas((c, w, h) => draw3d(c, w, h, scene, cam), [scene, cam]), lim = (c: Cam): Cam => ({ yaw: c.yaw, pitch: Math.min(1.35, Math.max(0.12, c.pitch)), zoom: Math.min(4, Math.max(0.6, c.zoom)) });
  return <div className="yard3d"><canvas ref={ref} role="img" aria-label={label + ' Use the arrow keys to turn it.'} tabIndex={0}
    onKeyDown={e => { const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { e.preventDefault(); setCam(c => lim({ ...c, yaw: c.yaw + k[0]!, pitch: c.pitch + k[1]! })); } }}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1, z: cam.zoom }; drag.current = null; } else drag.current = { x: e.clientX, y: e.clientY, c: cam }; }}
    onPointerMove={e => { if (!pts.current.has(e.pointerId)) return; pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch.current && pts.current.size > 1) { const [a, b] = [...pts.current.values()], z = pinch.current.z * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / pinch.current.d); setCam(c => lim({ ...c, zoom: z })); return; } const d = drag.current; if (d) setCam(lim({ ...d.c, yaw: d.c.yaw - (e.clientX - d.x) * 0.008, pitch: d.c.pitch + (e.clientY - d.y) * 0.005 })); }}
    onPointerUp={e => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null; drag.current = null; }} onPointerCancel={e => { pts.current.delete(e.pointerId); drag.current = null; pinch.current = null; }} />
    <div className="zoom"><button type="button" aria-label="Zoom in" onClick={() => setCam(c => lim({ ...c, zoom: c.zoom * 1.25 }))}>+</button><button type="button" aria-label="Zoom out" onClick={() => setCam(c => lim({ ...c, zoom: c.zoom / 1.25 }))}>−</button><button type="button" onClick={() => setCam({ yaw: 0.5, pitch: 0.56, zoom: 1 })}>Reset</button></div></div>;
}
export const Logo = ({ s, size = 40 }: { s: Supplier; size?: number }) => (s.brand.logo ? <img src={s.brand.logo} alt="" height={size} className="logo" style={{ height: size }} /> : null);
/** SVG logos have to become pixels before they can go into a PDF. */
export const logoPng = (src: string | null): Promise<string | null> => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => { try { const c = document.createElement('canvas'), k = 176 / Math.max(i.width || 64, i.height || 64); c.width = c.height = 176; const w = (i.width || 64) * k, h = (i.height || 64) * k; c.getContext('2d')!.drawImage(i, (176 - w) / 2, (176 - h) / 2, w, h); res(c.toDataURL('image/png')); } catch { res(null); } }; i.onerror = () => res(null); i.src = src; });
