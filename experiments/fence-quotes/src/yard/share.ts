import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import type { Design } from './model';
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const r2 = (n: number) => Math.round(n * 100) / 100;
/** The whole plan packed into a link. Nothing is stored anywhere, and it holds no personal details. */
export const packDesign = (d: Design): string => b64(deflateSync(strToU8(JSON.stringify([1, d.styleId, d.heightFt, (d.pool ? 1 : 0) + (d.windy ? 2 : 0) + (d.wall ? 4 : 0), d.leaveOut, d.house ? [d.house.x, d.house.y, d.house.w, d.house.h].map(r2) : 0,
  d.site.runs.map(r => [r.closed ? 1 : 0, r.points.map(p => [r2(p.x), r2(p.y)]), r.segments.map(s => [s.id, s.slopePct, s.grade === 'step' ? 1 : 0])]), d.site.gates.map(g => [g.segmentId, r2(g.offset), g.opening, g.kind === 'double' ? 1 : 0]), d.name])), { level: 9 }));
export function unpackDesign(s: string): Design | null {
  try {
    if (s.length > 20000) return null;
    const [v, styleId, heightFt, pool, leaveOut, house, runs, gates, name] = JSON.parse(strFromU8(inflateSync(un(s)))) as any[];
    if (v !== 1) return null;
    const N = (x: unknown) => { if (typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > 1e5) throw new Error('number'); return x; };
    return cleanDesign({ v: 1, styleId: String(styleId), heightFt: N(heightFt), pool: !!(Number(pool) & 1), windy: !!(Number(pool) & 2), wall: !!(Number(pool) & 4), leaveOut: (leaveOut as unknown[]).map(String), name: String(name ?? '').slice(0, 80), house: house ? { x: N(house[0]), y: N(house[1]), w: N(house[2]), h: N(house[3]) } : null,
      site: { runs: runs.map((r: any[], i: number) => ({ id: 'r' + i, closed: !!r[0], points: r[1].map((p: any[]) => ({ x: N(p[0]), y: N(p[1]) })), segments: r[2].map((g: any[]) => ({ id: String(g[0]), slopePct: N(g[1]), grade: g[2] ? 'step' : 'rack', tearOut: 'none' })) })), gates: gates.map((g: any[], i: number) => ({ id: 'g' + i, segmentId: String(g[0]), offset: N(g[1]), opening: N(g[2]), kind: g[3] ? 'double' : 'walk' })), obstacles: [], background: null, lengthBasis: 'ground', frostDepthIn: 0 } });
  } catch { return null; }
}
/** Checks a plan that came from outside this page: a link, a file or a request body. Returns null when it is not usable. */
export function cleanDesign(d: any): Design | null {
  try {
    const fin = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
    if (d?.v !== 1 || !fin(d.heightFt, 1, 20) || !Array.isArray(d.site?.runs) || d.site.runs.length > 20 || !Array.isArray(d.site.gates) || d.site.gates.length > 40) return null;
    let sides = 0;
    for (const r of d.site.runs) { if (!Array.isArray(r.points) || !Array.isArray(r.segments) || r.points.length > 60 || (sides += r.segments.length) > 200) return null; if (r.points.length && r.segments.length !== (r.closed ? r.points.length : r.points.length - 1)) return null; if (!r.points.every((p: any) => fin(p.x, -5000, 5000) && fin(p.y, -5000, 5000)) || !r.segments.every((s: any) => fin(s.slopePct, -100, 100))) return null; }
    if (!d.site.gates.every((g: any) => fin(g.offset, 0, 5000) && fin(g.opening, 0.5, 30))) return null;
    return { v: 1, styleId: String(d.styleId).slice(0, 60), heightFt: d.heightFt, pool: !!d.pool, windy: !!d.windy, wall: !!d.wall, leaveOut: (Array.isArray(d.leaveOut) ? d.leaveOut : []).slice(0, 60).map((x: unknown) => String(x).slice(0, 40)), name: String(d.name ?? '').slice(0, 80), house: d.house && ['x', 'y', 'w', 'h'].every(k => fin(d.house[k], -5000, 5000)) ? { x: d.house.x, y: d.house.y, w: d.house.w, h: d.house.h } : null,
      site: { runs: d.site.runs.map((r: any, i: number) => ({ id: String(r.id ?? 'r' + i).slice(0, 40), closed: !!r.closed, points: r.points.map((p: any) => ({ x: p.x, y: p.y })), segments: r.segments.map((s: any) => ({ id: String(s.id).slice(0, 40), slopePct: s.slopePct, grade: s.grade === 'step' ? 'step' : 'rack', tearOut: 'none' })) })), gates: d.site.gates.map((g: any, i: number) => ({ id: String(g.id ?? 'g' + i).slice(0, 40), segmentId: String(g.segmentId).slice(0, 40), offset: g.offset, opening: g.opening, kind: g.kind === 'double' ? 'double' : 'walk' })), obstacles: [], background: null, lengthBasis: 'ground', frostDepthIn: 0 } };
  } catch { return null; }
}
