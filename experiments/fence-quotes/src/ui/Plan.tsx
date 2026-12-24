import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RP } from 'react';
import type { Obstacle, Pt, Run, Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import { bounds, dist, heading, newSegment, project, segEnds, segLength, snapPoint } from '../engine/geometry';
import { fmtFt, num, uid } from '../engine/units';

export type Mode = 'draw' | 'move' | 'gate' | 'obstacle' | 'scale';
interface View { cx: number; cy: number; k: number } // k = px per ft
interface Props {
  site: Site; layout: Layout; mode?: Mode; snap?: boolean; selected?: string | null; newLine?: boolean; still?: boolean; /** thumbnail: string and posts only */ mini?: boolean; label: string;
  onChange?: (s: Site, how: 'tap' | 'drag') => void; onSelect?: (segmentId: string | null) => void; onScalePoints?: (a: Pt, b: Pt) => void; onLineStarted?: () => void; fitKey?: string | number;
}
const add = (a: Pt, n: Pt, d: number): Pt => ({ x: a.x + n.x * d, y: a.y + n.y * d });

export function Plan({ site, layout, mode = 'move', snap = true, selected = null, newLine = false, still = false, mini = false, label, onChange, onSelect, onScalePoints, onLineStarted, fitKey }: Props) {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }), [view, setView] = useState<View>({ cx: 30, cy: 20, k: 8 }), [hover, setHover] = useState<Pt | null>(null), [mark, setMark] = useState<Pt | null>(null);
  useLayoutEffect(() => { const el = box.current!; const m = () => setSize({ w: el.clientWidth, h: el.clientHeight }); m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect(); }, []);
  const fit = useCallback(() => {
    if (!size.w) return; const b = bounds(site, !still), pad = mini ? 24 : still ? Math.min(60, size.w * 0.13) : Math.min(76, size.w * 0.15);
    const low = still ? 0 : 30, k = Math.max(0.2, Math.min(40, (size.w - pad * 2) / Math.max(b.w, 1), (size.h - pad * 2 - low) / Math.max(b.h, 1)));
    setView({ cx: b.x + b.w / 2, cy: b.y + b.h / 2 + low / 2 / k, k }); // `low` keeps the line clear of the zoom buttons
  }, [site, size, still]);
  const fitRef = useRef(fit); fitRef.current = fit;
  useEffect(() => { fitRef.current(); }, [size.w, size.h, fitKey]);
  useEffect(() => { if (still) fitRef.current(); }, [still, site]);
  useEffect(() => { setMark(null); setHover(null); }, [mode]);

  const P = (p: Pt): Pt => ({ x: size.w / 2 + (p.x - view.cx) * view.k, y: size.h / 2 + (p.y - view.cy) * view.k });
  const inv = (x: number, y: number): Pt => ({ x: view.cx + (x - size.w / 2) / view.k, y: view.cy + (y - size.h / 2) / view.k });
  const zoom = (f: number, at?: Pt) => setView(v => { const k = Math.min(80, Math.max(0.2, v.k * f)); if (!at) return { ...v, k }; const wx = v.cx + (at.x - size.w / 2) / v.k, wy = v.cy + (at.y - size.h / 2) / v.k; return { k, cx: wx - (at.x - size.w / 2) / k, cy: wy - (at.y - size.h / 2) / k }; });

  const c = useMemo(() => { const ps = site.runs.flatMap(r => r.points); return { x: ps.reduce((a, p) => a + p.x, 0) / (ps.length || 1), y: ps.reduce((a, p) => a + p.y, 0) / (ps.length || 1) }; }, [site.runs]);
  const outward = (a: Pt, b: Pt): Pt => { const L = dist(a, b) || 1; let n = { x: (b.y - a.y) / L, y: -(b.x - a.x) / L }; const d = n.x * ((a.x + b.x) / 2 - c.x) + n.y * ((a.y + b.y) / 2 - c.y); if (d < -0.01 || (Math.abs(d) <= 0.01 && n.y > 0)) n = { x: -n.x, y: -n.y }; return n; };

  // ---------- pointer work ----------
  type Drag = { kind: 'pan' | 'corner' | 'gate' | 'obst'; id?: string; run?: string; i?: number; sx: number; sy: number; v: View; moved: boolean; first: boolean };
  const ptrs = useRef(new Map<number, Pt>()), drag = useRef<Drag | null>(null), pinch = useRef<{ d: number; v: View; m: Pt } | null>(null);
  const local = (e: { clientX: number; clientY: number }): Pt => { const r = svg.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const active: Run | null = newLine ? null : [...site.runs].reverse().find(r => !r.closed) ?? null;
  const baseHeading = (r: Run) => (r.points.length > 1 ? heading(r.points[r.points.length - 2]!, r.points[r.points.length - 1]!) : 0);
  const nearestSeg = (p: Pt) => { let best: { run: Run; i: number; off: number; along: number } | null = null; for (const run of site.runs) run.segments.forEach((_, i) => { const [a, b] = segEnds(run, i), q = project(a, b, p); if (!best || q.off < best.off) best = { run, i, off: q.off, along: q.along }; }); return best as { run: Run; i: number; off: number; along: number } | null; };

  const down = (e: RP<SVGSVGElement>) => {
    if (still) return; const p = local(e); ptrs.current.set(e.pointerId, p); svg.current!.setPointerCapture(e.pointerId);
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()] as [Pt, Pt]; pinch.current = { d: dist(a, b), v: view, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; drag.current = null; return; }
    let d: Drag = { kind: 'pan', sx: p.x, sy: p.y, v: view, moved: false, first: true };
    if (onChange && mode !== 'scale') {
      const reach = e.pointerType === 'mouse' ? 14 : 26; let bd = reach;
      for (const r of site.runs) r.points.forEach((q, i) => { const t = dist(P(q), p); if (t < bd) { bd = t; d = { ...d, kind: 'corner', run: r.id, i }; } });
      if (d.kind === 'pan' && mode !== 'draw') { layout.gates.forEach(g => { const m = P({ x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }); if (dist(m, p) < Math.max(reach, (dist(P(g.a), P(g.b))) / 2)) d = { ...d, kind: 'gate', id: g.gate.id }; }); site.obstacles.forEach(o => { if (dist(P(o), p) < reach) d = { ...d, kind: 'obst', id: o.id }; }); }
    }
    drag.current = d;
  };
  const move = (e: RP<SVGSVGElement>) => {
    if (still) return; const p = local(e);
    if (!ptrs.current.has(e.pointerId)) { if (e.pointerType === 'mouse' && mode === 'draw' && active && active.points.length) setHover(snapPoint(active.points[active.points.length - 1]!, inv(p.x, p.y), baseHeading(active), snap)); return; }
    ptrs.current.set(e.pointerId, p);
    if (pinch.current && ptrs.current.size >= 2) { const [a, b] = [...ptrs.current.values()] as [Pt, Pt], g = pinch.current, k = Math.min(80, Math.max(0.2, g.v.k * (dist(a, b) / (g.d || 1)))), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; const wx = g.v.cx + (g.m.x - size.w / 2) / g.v.k, wy = g.v.cy + (g.m.y - size.h / 2) / g.v.k; setView({ k, cx: wx - (m.x - size.w / 2) / k, cy: wy - (m.y - size.h / 2) / k }); return; }
    const d = drag.current; if (!d) return; if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) < 7) return; d.moved = true; setHover(null);
    if (d.kind === 'pan') { setView({ ...d.v, cx: d.v.cx - (p.x - d.sx) / d.v.k, cy: d.v.cy - (p.y - d.sy) / d.v.k }); return; }
    const w = inv(p.x, p.y), how = d.first ? 'tap' as const : 'drag' as const; d.first = false;
    if (d.kind === 'corner') onChange!({ ...site, runs: site.runs.map(r => { if (r.id !== d.run) return r; const i = d.i!, prev = i > 0 ? r.points[i - 1]! : r.closed ? r.points[r.points.length - 1]! : null, anchor = prev ?? r.points[1]; const before = i > 1 ? heading(r.points[i - 2]!, r.points[i - 1]!) : 0; const q = anchor ? snapPoint(anchor, w, before, snap) : w; return { ...r, points: r.points.map((x, j) => (j === i ? q : x)) }; }) }, how);
    else if (d.kind === 'obst') onChange!({ ...site, obstacles: site.obstacles.map(o => (o.id === d.id ? { ...o, x: w.x, y: w.y } : o)) }, how);
    else { const g = site.gates.find(g => g.id === d.id)!, n = nearestSeg(w); if (n) { const L = segLength(n.run, n.i), off = Math.max(0, Math.min(L - g.opening, Math.round((n.along - g.opening / 2) * 2) / 2)); onChange!({ ...site, gates: site.gates.map(x => (x.id === g.id ? { ...x, segmentId: n.run.segments[n.i]!.id, offset: off } : x)) }, how); } }
  };
  const up = (e: RP<SVGSVGElement>) => {
    const d = drag.current, p = local(e); ptrs.current.delete(e.pointerId); if (ptrs.current.size < 2 && pinch.current) { pinch.current = null; drag.current = null; return; } drag.current = null;
    if (still || !d || d.moved || e.type === 'pointercancel') return;
    tap(p, d);
  };
  const tap = (p: Pt, d: Drag) => {
    const w = inv(p.x, p.y);
    if (mode === 'scale') { if (!mark) setMark(w); else { onScalePoints?.(mark, w); setMark(null); } return; }
    if (mode === 'gate' && onChange) { const n = nearestSeg(w); if (n && n.off * view.k < 40) { const L = segLength(n.run, n.i), seg = n.run.segments[n.i]!; onChange({ ...site, gates: [...site.gates, { id: uid('g'), segmentId: seg.id, opening: 4, kind: 'walk', offset: Math.max(0, Math.min(L - 4, Math.round(n.along - 2))) }] }, 'tap'); onSelect?.(seg.id); } return; }
    if (mode === 'obstacle' && onChange) { onChange({ ...site, obstacles: [...site.obstacles, { id: uid('b'), x: w.x, y: w.y, kind: 'tree', note: '', extraHours: 0 }] }, 'tap'); return; }
    if (mode === 'draw' && onChange) {
      if (!active) { onChange({ ...site, runs: [...site.runs, { id: uid('r'), points: [w], segments: [], closed: false }] }, 'tap'); onLineStarted?.(); return; }
      const n = active.points.length;
      if (d.kind === 'corner' && d.run === active.id && d.i === 0 && n >= 3) { onChange({ ...site, runs: site.runs.map(r => (r.id === active.id ? { ...r, closed: true, segments: [...r.segments, newSegment()] } : r)) }, 'tap'); return; }
      if (d.kind === 'corner') return;
      const q = n ? snapPoint(active.points[n - 1]!, w, baseHeading(active), snap) : w;
      onChange({ ...site, runs: site.runs.map(r => (r.id === active.id ? { ...r, points: [...r.points, q], segments: n ? [...r.segments, newSegment()] : r.segments } : r)) }, 'tap'); return;
    }
    const n = nearestSeg(w); onSelect?.(n && n.off * view.k < 30 ? n.run.segments[n.i]!.id : null);
  };
  useEffect(() => { const el = svg.current; if (!el || still) return; const f = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey && !el.contains(document.activeElement)) return; e.preventDefault(); zoomRef.current(e.deltaY < 0 ? 1.15 : 1 / 1.15, local(e)); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, [still]);
  const zoomRef = useRef(zoom); zoomRef.current = zoom;

  // ---------- drawing ----------
  const step = [5, 10, 20, 50, 100, 200].find(v => v * view.k >= 26) ?? 500, bar = [5, 10, 20, 25, 50, 100, 200, 500].find(v => v * view.k >= 70) ?? 1000;
  const g0 = P({ x: 0, y: 0 }), gs = step * view.k, fs = still ? 15 : 19, off = still ? 20 : 28;
  const Txt = ({ p, t, size: z = fs, cls = '', anchor = 'middle' as 'middle' | 'start' | 'end' }: { p: Pt; t: string; size?: number; cls?: string; anchor?: 'middle' | 'start' | 'end' }) => <text x={p.x} y={p.y} fontSize={z} textAnchor={anchor} dominantBaseline="central" className={'lbl ' + cls}>{t}</text>;
  // Dimension text slides along its line until it is clear of obstacles.
  const dimSpot = (a: Pt, b: Pt): Pt => { let best = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bs = -1; for (const f of [0.5, 0.36, 0.64, 0.24, 0.76]) { const q = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; const near = Math.min(99, ...site.obstacles.map(o => { const z = P(o); return Math.max(Math.abs(z.x - q.x) * 0.7, Math.abs(z.y - q.y)); })); const v = near >= 38 ? 99 : near; if (v > bs) { bs = v; best = q; } } return best; };
  // Obstacle notes try each side of the symbol and take the emptiest one.
  type R = { x: number; y: number; w: number; h: number };
  const taken: R[] = [];
  if (site.obstacles.length && !mini) {
    layout.posts.forEach(p => { const q = P(p); taken.push({ x: q.x - 5, y: q.y - 5, w: 10, h: 10 }); });
    site.obstacles.forEach(o => { const q = P(o); taken.push({ x: q.x - 11, y: q.y - 11, w: 22, h: 22 }); });
    site.runs.forEach(r => r.segments.forEach((_, i) => { const [a, b] = segEnds(r, i), n = outward(a, b), q = dimSpot(add(P(a), n, off), add(P(b), n, off)); taken.push({ x: q.x - 30, y: q.y - 14, w: 60, h: 28 }); if (r.segments[i]!.slopePct) taken.push({ x: q.x + (n.x > 0.5 ? 0 : n.x < -0.5 ? -90 : -40), y: q.y + 8, w: 90, h: 26 }); }));
    layout.gates.forEach(g => { const A = P(g.a), B = P(g.b), n = outward(g.a, g.b), lw = dist(A, B) / g.leaves, q = add({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, n, -(lw + 14)), v = Math.abs(n.x) > 0.5, w = g.leaves === 2 ? 100 : 58; taken.push(v ? { x: n.x > 0 ? q.x - w : q.x, y: q.y - 10, w, h: 20 } : { x: q.x - w / 2, y: q.y - 10, w, h: 20 }); });
  }
  const sym = (o: Obstacle) => {
    const p = P(o), z = still ? 11 : 14, t = o.note || o.kind, w = t.length * z * 0.5, h = z + 4;
    const spots: { p: Pt; a: 'start' | 'end' | 'middle'; r: R }[] = [{ p: { x: p.x + 17, y: p.y }, a: 'start', r: { x: p.x + 17, y: p.y - h / 2, w, h } }, { p: { x: p.x - 17, y: p.y }, a: 'end', r: { x: p.x - 17 - w, y: p.y - h / 2, w, h } }, { p: { x: p.x, y: p.y + 22 }, a: 'middle', r: { x: p.x - w / 2, y: p.y + 22 - h / 2, w, h } }, { p: { x: p.x, y: p.y - 24 }, a: 'middle', r: { x: p.x - w / 2, y: p.y - 24 - h / 2, w, h } }, { p: { x: p.x + 42, y: p.y }, a: 'start', r: { x: p.x + 42, y: p.y - h / 2, w, h } }];
    let best = spots[0]!, bs = Infinity; for (const c of spots) { let v = c.r.x < 2 || c.r.x + c.r.w > size.w - 2 ? 900 : 0; for (const q of taken) { const x = Math.min(c.r.x + c.r.w, q.x + q.w) - Math.max(c.r.x, q.x), y = Math.min(c.r.y + c.r.h, q.y + q.h) - Math.max(c.r.y, q.y); if (x > 0 && y > 0) v += x * y; } if (v < bs - 1) { bs = v; best = c; } }
    taken.push(best.r);
    return <g key={o.id} className="obst">{o.kind === 'tree' ? <circle cx={p.x} cy={p.y} r={10} /> : o.kind === 'utility' ? <path d={`M${p.x - 10} ${p.y + 8}h20l-10 -18z`} /> : <rect x={p.x - 8} y={p.y - 8} width={16} height={16} />}<Txt p={best.p} t={t} size={z} cls="note" anchor={best.a} /></g>;
  };
  const bg = site.background, bp = bg ? P({ x: bg.x, y: bg.y }) : null;
  const tip = mode === 'draw' && hover && active?.points.length ? { a: P(active.points[active.points.length - 1]!), b: P(hover), L: dist(active.points[active.points.length - 1]!, hover) } : null;
  return <div className={'plan' + (still ? ' still' : '')} ref={box}>
    <svg ref={svg} width={size.w} height={size.h} role="img" aria-label={label} className={'m-' + mode} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setHover(null)}>
      <defs><pattern id={still ? 'gd2' : 'gd'} width={gs} height={gs} patternUnits="userSpaceOnUse" x={g0.x - gs / 2} y={g0.y - gs / 2}><path d={`M${gs / 2 - 3} ${gs / 2}h6M${gs / 2} ${gs / 2 - 3}v6`} className="tick" /></pattern></defs>
      <rect width={size.w} height={size.h} className="ground" />
      {bg && bp && <image href={bg.dataUrl} x={bp.x} y={bp.y} width={bg.w * bg.ftPerPx * view.k} height={bg.h * bg.ftPerPx * view.k} opacity={bg.opacity} preserveAspectRatio="none" />}
      <rect width={size.w} height={size.h} fill={`url(#${still ? 'gd2' : 'gd'})`} />
      {site.runs.map(r => r.segments.map((s, i) => {
        const [a, b] = segEnds(r, i), A = P(a), B = P(b), n = outward(a, b), L = dist(A, B), D1 = add(A, n, off), D2 = add(B, n, off), m = dimSpot(D1, D2), t = fmtFt(segLength(r, i)), w = t.length * fs * 0.42 + 8, vert = Math.abs(n.x) > 0.5;
        const crosses = s.tearOut !== 'none' ? Array.from({ length: Math.min(200, Math.floor(L / 16)) }, (_, j) => { const f = (j + 0.5) / Math.max(1, Math.floor(L / 16)); return add({ x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f }, n, -14); }) : [];
        return <g key={s.id}>
          {selected === s.id && <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="sel" />}
          {crosses.map((p, j) => <path key={j} d={`M${p.x - 3.5} ${p.y - 3.5}l7 7m0 -7l-7 7`} className="tear" />)}
          <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="string" />
          {L > 14 && !mini && <><path d={`M${D1.x} ${D1.y}L${D2.x} ${D2.y}M${add(A, n, 9).x} ${add(A, n, 9).y}L${add(A, n, off + 6).x} ${add(A, n, off + 6).y}M${add(B, n, 9).x} ${add(B, n, 9).y}L${add(B, n, off + 6).x} ${add(B, n, off + 6).y}`} className="dim" />
            <rect x={m.x - w / 2} y={m.y - fs * 0.6} width={w} height={fs * 1.2} className="halo" /><Txt p={m} t={t} cls="len" />
            {s.slopePct !== 0 && <Txt p={vert ? { x: m.x + n.x * 10, y: m.y + fs * 1.15 } : { x: m.x, y: m.y + n.y * fs * 1.1 }} t={`${s.slopePct}% ${s.grade === 'step' ? 'stepped' : 'slope'}`} size={still ? 11 : 13} cls="note" anchor={vert ? (n.x > 0 ? 'start' : 'end') : 'middle'} />}</>}
        </g>;
      }))}
      {layout.gates.map(g => { const A = P(g.a), B = P(g.b), n = outward(g.a, g.b), L = dist(A, B) || 1, u = { x: (B.x - A.x) / L, y: (B.y - A.y) / L }, lw = L / g.leaves; const leaf = (h: Pt, dir: 1 | -1) => { const T = add(h, n, -lw), E = add(h, u, dir * lw), sweep = (n.x * u.y - n.y * u.x) * dir > 0 ? 0 : 1; return <><line x1={h.x} y1={h.y} x2={T.x} y2={T.y} className="leaf" /><path d={`M${T.x} ${T.y}A${lw} ${lw} 0 0 ${sweep} ${E.x} ${E.y}`} className="swing" /></>; }; const m = add({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, n, -(lw + 14)), vert = Math.abs(n.x) > 0.5;
        return <g key={g.gate.id} className="gate"><line x1={A.x} y1={A.y} x2={B.x} y2={B.y} className="gap" />{leaf(A, 1)}{g.leaves === 2 && leaf(B, -1)}{!mini && <Txt p={vert ? { x: m.x + n.x * 6, y: m.y } : m} t={`${fmtFt(g.opening)} ${g.leaves === 2 ? 'double gate' : 'gate'}`} size={still ? 12 : 15} cls="gt" anchor={vert ? (n.x > 0 ? 'end' : 'start') : 'middle'} />}</g>; })}
      {!mini && site.obstacles.map(sym)}
      {layout.posts.map(p => { const q = P(p), z = (p.type === 'line' ? 6 : 10) * (still ? 0.8 : 1) * (view.k * 6 < 14 && p.type === 'line' ? 0.6 : 1); return <rect key={p.n} x={q.x - z / 2} y={q.y - z / 2} width={z} height={z} className={'post ' + p.type} />; })}
      {!still && onChange && site.runs.map(r => r.points.map((p, i) => { const q = P(p); return <circle key={r.id + i} cx={q.x} cy={q.y} r={13} className={'grip' + (r === active && mode === 'draw' && i === r.points.length - 1 ? ' tip' : '')} />; }))}
      {tip && <g className="ghost"><line x1={tip.a.x} y1={tip.a.y} x2={tip.b.x} y2={tip.b.y} /><Txt p={{ x: tip.b.x + 14, y: tip.b.y - 16 }} t={fmtFt(tip.L)} cls="len" anchor="start" /></g>}
      {mark && <circle cx={P(mark).x} cy={P(mark).y} r={7} className="mark" />}
      {!mini && !(still && size.w < 420) && <g className="scale" transform={`translate(14 ${size.h - 16})`}><rect y={-5} width={(bar * view.k) / 2} height={5} className="b1" /><rect x={(bar * view.k) / 2} y={-5} width={(bar * view.k) / 2} height={5} className="b2" /><text x={bar * view.k + 7} y={0} className="lbl note" fontSize={13}>{num(bar)} ft</text></g>}
    </svg>
    {!still && <div className="zoom"><button type="button" onClick={() => zoom(1.3)} aria-label="Zoom in">+</button><button type="button" onClick={() => zoom(1 / 1.3)} aria-label="Zoom out">−</button><button type="button" onClick={fit}>Fit</button></div>}
  </div>;
}
