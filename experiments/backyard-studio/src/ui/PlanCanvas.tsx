import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import type { Item, Site } from '../engine/types';
import type { Check, CheckResult } from '../engine/checks';
import { bbox, footprint, rotate, toLocal, trunkPoly } from '../engine/geometry';
import { basePrims, checkPrims, dim, doorPrims, overallDims, sheetBox, sheetFoot, tagPrims } from '../draw/sheet';
import { drawOrder, symbolCached } from '../draw/symbols';
import { dAttr, poly } from '../draw/prims';
import { primsSvg } from '../draw/svg';
import { isSurface } from '../engine/surfaces';
import { resizeFrom, snapLines, snapMove, toGrid, type Guide } from '../engine/snap';
import { describe } from '../engine/defaults';
import { clear, ftIn } from '../engine/format';
import { tags as tagMap } from '../engine/quantities';
import { MARIGOLD, INK } from '../draw/palette';

export interface CanvasProps {
  site: Site;
  items: Item[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** live positions while dragging; null when the drag is dropped or cancelled */
  onPreview: (items: Item[] | null) => void;
  onCommit: (items: Item[], key?: string) => void;
  result: CheckResult;
  focusCheck?: Check | null;
  showTags: boolean;
  showRoutes: boolean;
  snap: boolean;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  /** landing hero: only these ids respond */
  only?: Set<string>;
  label: string;
  foot?: boolean;
}
type Drag = { mode: 'move' | 'resize' | 'rotate'; id: string; start: { x: number; y: number }; orig: Item[]; ids: Set<string>; sx: -1 | 1; sy: -1 | 1; moved: boolean };

const Sym = memo(function Sym({ it }: { it: Item }) {
  const html = useMemo(() => primsSvg(symbolCached(it)), [it.id, it.kind, it.shape, it.w, it.h, it.material, it.fire, it.seat, it.seats, it.existing]); // eslint-disable-line
  return <g transform={`translate(${it.x} ${it.y}) rotate(${it.rot})`} pointerEvents="none" dangerouslySetInnerHTML={{ __html: html }} />;
}, (a, b) => a.it === b.it);

/** where the dragged corner is now, keeping whatever offset the pointer had when it grabbed the handle */
function grab(it: Item, d: Drag, q: { x: number; y: number }) {
  const a = toLocal(it, d.start), b = toLocal(it, q);
  return { x: (d.sx * it.w) / 2 + b.x - a.x, y: (d.sy * it.h) / 2 + b.y - a.y };
}

export function PlanCanvas(p: CanvasProps) {
  const svg = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState({ k: 1, x: 0, y: 0 });
  const [guides, setGuides] = useState<Guide[]>([]);
  const [kbd, setKbd] = useState<string | null>(null);
  const drag = useRef<Drag | null>(null), pan = useRef<{ x: number; y: number; zx: number; zy: number } | null>(null);
  const { site, items } = p;
  const full = sheetBox(site, p.foot === false ? -2 : undefined);
  const vb = { w: full.w / zoom.k, h: full.h / zoom.k, x: full.x + zoom.x, y: full.y + zoom.y };
  const tag = useMemo(() => tagMap(items), [items]);
  const base = useMemo(() => primsSvg(basePrims(site)), [site]);
  const over = useMemo(() => primsSvg([...doorPrims(site), ...overallDims(site, 1.15), ...(p.foot === false ? [] : sheetFoot(site))]), [site, p.foot]);
  const order = useMemo(() => drawOrder(items), [items]);
  const sel = items.find((i) => i.id === p.selected) ?? null;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(svg.current!); return () => ro.disconnect(); }, []);
  const pxPerFt = () => (size && size.w > 0 ? Math.min(size.w / vb.w, size.h / vb.h) : 12);

  const at = useCallback((e: { clientX: number; clientY: number }) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    return { x: e.clientX * m.a + e.clientY * m.c + m.e, y: e.clientX * m.b + e.clientY * m.d + m.f };
  }, []);
  const members = (it: Item) => new Set(it.group ? items.filter((i) => i.group === it.group && !(i.existing && i.id !== it.id)).map((i) => i.id) : [it.id]);

  const begin = (e: RPE, it: Item, mode: Drag['mode'], sx: -1 | 1 = 1, sy: -1 | 1 = 1) => {
    if (e.button) return;
    e.stopPropagation();
    p.onSelect(it.id);
    drag.current = { mode, id: it.id, start: at(e), orig: items, ids: mode === 'move' && !e.altKey ? members(it) : new Set([it.id]), sx, sy, moved: false };
    svg.current!.setPointerCapture(e.pointerId);
  };
  const compute = (e: RPE): Item[] | null => {
    const d = drag.current; if (!d) return null;
    const it = d.orig.find((i) => i.id === d.id)!, q = at(e);
    if (d.mode === 'move') {
      let nx = it.x + q.x - d.start.x, ny = it.y + q.y - d.start.y;
      if (p.snap) { const s = snapMove(it, nx, ny, snapLines(d.orig, d.ids, site)); nx = s.x; ny = s.y; setGuides(s.guides); }
      const dx = nx - it.x, dy = ny - it.y;
      return d.orig.map((i) => (d.ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i));
    }
    if (d.mode === 'rotate') {
      let a = (Math.atan2(q.y - it.y, q.x - it.x) * 180) / Math.PI + 90;
      a = p.snap ? toGrid(a, 15) : Math.round(a);
      return d.orig.map((i) => (i.id === it.id ? { ...i, rot: ((a % 360) + 360) % 360 } : i));
    }
    return d.orig.map((i) => (i.id === it.id ? resizeFrom(it, d.sx, d.sy, grab(it, d, q), 1, p.snap ? 0.5 : 1 / 12, it.kind === 'tree' || (it.kind === 'firepit' && it.shape === 'ellipse')) : i));
  };
  const move = (e: RPE) => {
    if (pan.current) { const r = svg.current!.getBoundingClientRect(), k = vb.w / r.width; setZoom((z) => ({ ...z, x: pan.current!.zx - (e.clientX - pan.current!.x) * k, y: pan.current!.zy - (e.clientY - pan.current!.y) * k })); return; }
    const d = drag.current; if (!d) return;
    if (!d.moved) { const q = at(e); if (Math.hypot(q.x - d.start.x, q.y - d.start.y) * pxPerFt() < 4) return; d.moved = true; }
    p.onPreview(compute(e));
  };
  const end = (e: RPE) => {
    pan.current = null;
    const d = drag.current; drag.current = null; setGuides([]);
    if (!d) return;
    const next = d.moved && e.type !== 'pointercancel' ? (() => { drag.current = d; const r = compute(e); drag.current = null; setGuides([]); return r; })() : null;
    p.onPreview(null);
    if (next) p.onCommit(next);
  };

  const key = (e: KeyboardEvent, it: Item) => {
    const step = e.shiftKey ? 1 : 0.25, k = e.key, dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (dir) {
      e.preventDefault(); p.onSelect(it.id);
      const ids = e.altKey ? new Set([it.id]) : members(it);
      p.onCommit(items.map((i) => (ids.has(i.id) ? { ...i, x: i.x + dir[0] * step, y: i.y + dir[1] * step } : i)), `nudge${it.id}`);
    } else if (k === 'r' || k === 'R') { if (e.metaKey || e.ctrlKey || p.only) return; e.preventDefault(); p.onCommit(items.map((i) => (i.id === it.id ? { ...i, rot: (((i.rot + (e.shiftKey ? -15 : 15)) % 360) + 360) % 360 } : i)), `rot${it.id}`); }
    else if ((k === 'Delete' || k === 'Backspace') && p.onDelete) { e.preventDefault(); p.onDelete(it.id); }
    else if (k.toLowerCase() === 'd' && (e.metaKey || e.ctrlKey) && p.onDuplicate) { e.preventDefault(); p.onDuplicate(it.id); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); p.onSelect(it.id); }
    else if (k === 'Escape') p.onSelect(null);
  };
  const setK = (k: number) => setZoom((z) => { const c = { x: z.x + full.w / z.k / 2, y: z.y + full.h / z.k / 2 }, q = Math.min(6, Math.max(1, k)); return q === 1 ? { k: 1, x: 0, y: 0 } : { k: q, x: c.x - full.w / q / 2, y: c.y - full.h / q / 2 }; });

  const layer = (it: Item) => <Sym key={it.id} it={it} />;
  const px = pxPerFt(), coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const hv = 7 / px, hh = (coarse ? 21 : 12) / px;
  const hit = (it: Item) => {
    const live = !p.only || p.only.has(it.id);
    if (!live) return null;
    const min = (coarse || p.only ? 34 : 18) / px;
    const common = { fill: 'transparent', stroke: 'transparent', style: { cursor: 'move', touchAction: 'none' as const } };
    const name = `${describe(it)} ${tag.get(it.id)}, ${it.kind === 'tree' || it.kind === 'firepit' ? `${ftIn(it.w)} across` : `${ftIn(it.w)} by ${ftIn(it.h)}`}`;
    return <g key={it.id} className="hit" data-id={it.id} data-kind={it.kind} tabIndex={0} role="button" aria-pressed={p.selected === it.id} aria-label={`${name}. Arrow keys move it.`}
      onPointerDown={(e) => begin(e, it, 'move')} onKeyDown={(e) => key(e, it)} onFocus={(e) => { if ((e.target as Element).matches(':focus-visible')) setKbd(it.id); }} onBlur={() => setKbd(null)}>
      {it.kind === 'tree' ? <circle cx={it.x} cy={it.y} r={Math.max(it.w * 0.24, min / 2)} {...common} />
        : it.kind === 'pergola' ? <path d={dAttr(poly(footprint(it)))} {...common} fill="none" strokeWidth={1.4} pointerEvents="stroke" />
          : <path d={dAttr(poly(footprint(it, Math.max(0, (min - Math.min(it.w, it.h)) / 2))))} {...common} />}
    </g>;
  };
  const failing = p.result.checks.filter((c) => c.level !== 'ok');
  const redline = [...failing, ...(p.focusCheck?.level === 'ok' ? [p.focusCheck] : [])];
  const badIds = new Set(p.result.checks.filter((c) => c.level === 'stop').flatMap((c) => c.itemIds));
  const ts = Math.max(0.8, Math.min(1.7, 11.5 / px));
  const selBox = sel && !p.only ? sel : null;
  const outline = (it: Item, grow: number) => dAttr(poly(it.kind === 'tree' ? footprint(it) : footprint(it, grow)));

  return <div className="canvas">
    <svg ref={svg} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="group" aria-label={p.label} className={zoom.k > 1 ? 'zoomed' : ''}
      onPointerDown={(e) => { if (e.button) return; p.onSelect(null); if (zoom.k > 1) { pan.current = { x: e.clientX, y: e.clientY, zx: zoom.x, zy: zoom.y }; svg.current!.setPointerCapture(e.pointerId); } }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: base }} />
      {order.filter(isSurface).map(layer)}
      <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: over }} />
      {order.filter((i) => !isSurface(i)).map(layer)}
      <g pointerEvents="none">
        {p.showRoutes && p.result.routes.map((r) => <path key={r.id} className="route" d={dAttr(poly(r.route.path, false))} fill="none" stroke={INK} strokeWidth={0.13} strokeDasharray="0.55 0.45" strokeLinecap="round" />)}
        {items.filter((i) => badIds.has(i.id)).map((i) => <path key={i.id} d={i.kind === 'tree' ? dAttr(poly(trunkPoly(i))) : outline(i, 0.12)} fill={MARIGOLD} fillOpacity={0.3} stroke={MARIGOLD} strokeWidth={0.22} />)}
        {p.showTags && <g dangerouslySetInnerHTML={{ __html: primsSvg(tagPrims(items, ts)) }} />}
        <g dangerouslySetInnerHTML={{ __html: primsSvg(checkPrims(redline, ts)) }} />
        {guides.map((g, i) => <line key={i} x1={g.axis === 'x' ? g.at : -4} x2={g.axis === 'x' ? g.at : site.width + 4} y1={g.axis === 'y' ? g.at : -4} y2={g.axis === 'y' ? g.at : site.depth + 4} stroke={MARIGOLD} strokeWidth={0.1} strokeDasharray="0.4 0.3" />)}
      </g>
      {order.map(hit)}
      {(kbd || (sel && p.only)) && items.filter((i) => i.id === (kbd ?? sel!.id)).map((i) => <path key="k" d={outline(i, 0.3)} fill="none" stroke={MARIGOLD} strokeWidth={0.28} pointerEvents="none" />)}
      {selBox && (() => {
        const it = selBox, b = bbox(footprint(it)), a = it.w / 2, c = it.h / 2, top = rotate({ x: 0, y: -c - (coarse ? 44 : 26) / px }, it.rot), mid = rotate({ x: 0, y: -c }, it.rot);
        const canRotate = it.kind !== 'tree' && !(it.shape === 'ellipse' && it.w === it.h && it.kind !== 'dining');
        const canSize = it.kind !== 'seating' || it.seat !== 'chair';
        const out = Math.min(it.w, it.h) * px < (coarse ? 84 : 40) ? (coarse ? 20 : 9) / px : 0; // small on screen: move the handles off the piece
        return <g>
          <path d={outline(it, 0.06)} fill="none" stroke={MARIGOLD} strokeWidth={2.4 / px} pointerEvents="none" />
          {drag.current && <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: primsSvg([
            ...(b.x0 > 0.2 ? dim({ x: 0, y: it.y }, { x: b.x0, y: it.y }, clear(b.x0), ts, INK, 0, '#f1f5f0') : []), ...(site.width - b.x1 > 0.2 ? dim({ x: b.x1, y: it.y }, { x: site.width, y: it.y }, clear(site.width - b.x1), ts, INK, 0, '#f1f5f0') : []),
            ...(b.y0 > 0.2 ? dim({ x: it.x, y: 0 }, { x: it.x, y: b.y0 }, clear(b.y0), ts, INK, 0, '#f1f5f0') : []), ...(site.depth - b.y1 > 0.2 ? dim({ x: it.x, y: b.y1 }, { x: it.x, y: site.depth }, clear(site.depth - b.y1), ts, INK, 0, '#f1f5f0') : []),
          ]) }} />}
          {canRotate && <g onPointerDown={(e) => begin(e, it, 'rotate')} style={{ cursor: 'grab', touchAction: 'none' }} data-handle="rotate"><line x1={it.x + mid.x} y1={it.y + mid.y} x2={it.x + top.x} y2={it.y + top.y} stroke={MARIGOLD} strokeWidth={2 / px} /><circle cx={it.x + top.x} cy={it.y + top.y} r={hh} fill="transparent" /><circle cx={it.x + top.x} cy={it.y + top.y} r={hv} fill={MARIGOLD} stroke={INK} strokeWidth={1.4 / px} /></g>}
          {canSize && ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [-1 | 1, -1 | 1][]).map(([sx, sy]) => { const q = rotate({ x: sx * (a + out), y: sy * (c + out) }, it.rot); return <g key={`${sx}${sy}`} data-handle={`${sx},${sy}`} onPointerDown={(e) => begin(e, it, 'resize', sx, sy)} style={{ cursor: (sx === sy) === (it.rot % 180 < 90) ? 'nwse-resize' : 'nesw-resize', touchAction: 'none' }}><circle cx={it.x + q.x} cy={it.y + q.y} r={hh} fill="transparent" /><rect x={it.x + q.x - hv * 0.8} y={it.y + q.y - hv * 0.8} width={hv * 1.6} height={hv * 1.6} fill="#fff" stroke={INK} strokeWidth={1.6 / px} /></g>; })}
        </g>;
      })()}
    </svg>
    {!p.only && <div className="zoom" role="group" aria-label="Zoom"><button type="button" onClick={() => setK(zoom.k * 1.5)} aria-label="Zoom in" disabled={zoom.k >= 6}>+</button><button type="button" onClick={() => setK(zoom.k / 1.5)} aria-label="Zoom out" disabled={zoom.k <= 1}>&minus;</button></div>}
  </div>;
}
