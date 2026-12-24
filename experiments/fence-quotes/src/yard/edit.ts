import type { Gate, Run, Site } from '../engine/types';
import type { Design, House } from './model';
import { newSegment, nextPoint, segLength, setSegmentLength } from '../engine/geometry';
import { layoutSite } from '../engine/layout';
import { uid } from '../engine/units';
/** Edits to a plan, kept free of the page so they can be tested. */
export const GATE_SIZES: { id: string; label: string; opening: number; kind: Gate['kind'] }[] = [
  { id: 'w3', label: '3 ft walk gate', opening: 3, kind: 'walk' }, { id: 'w4', label: '4 ft walk gate', opening: 4, kind: 'walk' }, { id: 'w5', label: '5 ft walk gate', opening: 5, kind: 'walk' },
  { id: 'd8', label: '8 ft double gate', opening: 8, kind: 'double' }, { id: 'd10', label: '10 ft double gate', opening: 10, kind: 'double' }, { id: 'd12', label: '12 ft double gate', opening: 12, kind: 'double' },
];
export const gateSizeId = (g: Gate) => GATE_SIZES.find(z => z.kind === g.kind && Math.abs(z.opening - g.opening) < 0.01)?.id ?? 'w4';
export const isBox = (r: Run) => r.closed && r.segments.length === 4 && [0, 1].every(i => Math.abs(segLength(r, i) - segLength(r, i + 2)) < 0.05) && Math.abs((r.points[1]!.x - r.points[0]!.x) * (r.points[2]!.x - r.points[1]!.x) + (r.points[1]!.y - r.points[0]!.y) * (r.points[2]!.y - r.points[1]!.y)) < 0.5;
/** The house sits between the two loose ends of a back-yard fence, so it follows them. */
export function houseFor(run: Run | undefined, old: House | null): House | null {
  if (!old || !run || run.closed || run.points.length < 3) return old && run && !run.closed ? old : null;
  const a = run.points[0]!, b = run.points.at(-1)!, x = Math.min(a.x, b.x), w = Math.abs(a.x - b.x); if (w < 12) return null;
  const y = Math.min(a.y, b.y) - old.h * 0.8; return { x, y, w, h: old.h };
}
export const withSite = (d: Design, site: Site): Design => {
  const ids = new Set(site.runs.flatMap(r => r.segments.map(s => s.id)));
  return { ...d, site: { ...site, gates: site.gates.filter(g => ids.has(g.segmentId)) }, house: d.house ? houseFor(site.runs[0], d.house) : null };
};
/** Changes one side. A closed box stays a box; any other shape keeps its angles and moves what follows. */
export function setSide(d: Design, runId: string, i: number, len: number): Design {
  return withSite(d, { ...d.site, runs: d.site.runs.map(r => {
    if (r.id !== runId) return r;
    if (!isBox(r)) return setSegmentLength(r, i, len);
    const p = r.points as [typeof r.points[0], typeof r.points[0], typeof r.points[0], typeof r.points[0]], A = i % 2 === 0 ? len : segLength(r, 0), B = i % 2 === 1 ? len : segLength(r, 1);
    const u = (a: { x: number; y: number }, b: { x: number; y: number }) => { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / L, y: (b.y - a.y) / L }; }, e = u(p[0], p[1]), f = u(p[1], p[2]);
    const q1 = { x: p[0].x + e.x * A, y: p[0].y + e.y * A }, q2 = { x: q1.x + f.x * B, y: q1.y + f.y * B };
    return { ...r, points: [p[0], q1, q2, { x: q2.x - e.x * A, y: q2.y - e.y * A }] };
  }) });
}
export const canType = (r: Run, i: number) => !(r.closed && i === r.segments.length - 1) || isBox(r);
export function addSide(d: Design, len: number, turn: number, apart = false): Design {
  const last = [...d.site.runs].reverse().find(r => !r.closed);
  if (!last || apart) { const ys = d.site.runs.flatMap(r => r.points.map(p => p.y)), xs = d.site.runs.flatMap(r => r.points.map(p => p.x)), y = ys.length ? Math.max(...ys) + 14 : 0, x = xs.length ? Math.min(...xs) : 0; return withSite(d, { ...d.site, runs: [...d.site.runs, { id: uid('r'), closed: false, points: [{ x, y }, { x: x + len, y }], segments: [newSegment()] }] }); }
  return withSite(d, { ...d.site, runs: d.site.runs.map(r => (r === last ? { ...r, points: [...r.points, nextPoint(r, len, turn)], segments: [...r.segments, newSegment()] } : r)) });
}
export function removeSide(d: Design, runId: string, i: number): Design {
  return withSite(d, { ...d.site, runs: d.site.runs.flatMap(r => {
    if (r.id !== runId) return [r]; if (r.segments.length === 1) return [];
    if (r.closed) { const n = r.points.length, pts = Array.from({ length: n }, (_, k) => r.points[(i + 1 + k) % n]!), segs = Array.from({ length: n - 1 }, (_, k) => r.segments[(i + 1 + k) % n]!); return [{ ...r, closed: false, points: pts, segments: segs }]; }
    if (i === 0) return [{ ...r, points: r.points.slice(1), segments: r.segments.slice(1) }];
    if (i === r.segments.length - 1) return [{ ...r, points: r.points.slice(0, -1), segments: r.segments.slice(0, -1) }];
    return [{ ...r, points: r.points.slice(0, i + 1), segments: r.segments.slice(0, i) }, { id: uid('r'), closed: false, points: r.points.slice(i + 1), segments: r.segments.slice(i + 1) }];
  }) });
}
export interface SideRef { runId: string; i: number; id: string; len: number; name: string; slopePct: number; canType: boolean }
export function sides(d: Design): SideRef[] {
  const NAMES = ['House to right corner', 'Right side', 'Back', 'Left side', 'Left corner to house']; let n = 0;
  return d.site.runs.flatMap((r, ri) => r.segments.map((s, i) => { n++; return { runId: r.id, i, id: s.id, len: segLength(r, i), slopePct: s.slopePct, canType: canType(r, i), name: ri === 0 && d.house && r.segments.length === 5 ? NAMES[i]! : `Side ${n}` }; }));
}
/** Puts a gate on the longest free side, near its middle, and moves along if another gate is in the way. */
export function addGate(d: Design, sizeId = 'w4'): Design {
  const z = GATE_SIZES.find(g => g.id === sizeId)!, need = z.opening + 1, spec = { maxSpacingFt: 8, layoutMode: 'even' as const, minBayFt: 1, postWidthIn: 4, gatePostWidthIn: 6 };
  for (const s of [...sides(d)].sort((a, b) => b.len - a.len)) for (const f of [0.5, 0.25, 0.75, 0.1, 0.9]) {
    if (s.len < need) continue; const offset = Math.max(0, Math.min(s.len - need, Math.round(s.len * f - z.opening / 2))), g: Gate = { id: uid('g'), segmentId: s.id, offset, opening: z.opening, kind: z.kind }, site = { ...d.site, gates: [...d.site.gates, g] };
    if (!layoutSite(site, spec).issues.some(i => i.level === 'error')) return { ...d, site };
  }
  return d;
}
export const patchGate = (d: Design, id: string, p: Partial<Gate>): Design => ({ ...d, site: { ...d.site, gates: d.site.gates.map(g => (g.id === id ? { ...g, ...p } : g)) } });
