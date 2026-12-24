import type { FenceSpec, Gate, Issue, Pt, Run, Segment, Site } from './types';
import { ceilE, EPS, fmtFt } from './units';
import { lerp, segEnds, segLength, turnAt } from './geometry';

export type PostType = 'end' | 'corner' | 'line' | 'gate';
export interface Post { n: number; type: PostType; x: number; y: number; runId: string; segmentId: string; station: number; /** also stands on a corner */ atCorner: boolean; /** extra length for stepped grade, ft */ stepUp: number; }
/** A stretch of fence between two fixed posts, with its bays. All values in feet. */
export interface Stretch { runId: string; segmentId: string; from: number; to: number; measured: number; ground: number; level: number; bays: number[]; bayBasis: 'ground' | 'level'; slope: number; grade: 'rack' | 'step'; startPost: number; endPost: number }
export interface GateOpening { gate: Gate; segmentId: string; from: number; to: number; opening: number; leaves: number; leafWidth: number; startPost: number; endPost: number; a: Pt; b: Pt }
export interface Layout { posts: Post[]; stretches: Stretch[]; gates: GateOpening[]; /** terminal-to-terminal pulls: used for chain link */ pulls: number; issues: Issue[]; drawnFt: number; fenceFt: number; gateFt: number }

/** Turns gentler than this keep a line post; sharper turns get a corner post. */
export const CORNER_DEG = 10;
/** A gap this short between a gate post and its neighbor is built as one shared post. */
export const SHARE_FT = 0.4;

/** Split a stretch into bays. Never returns a bay above max. */
export function bays(length: number, max: number, mode: 'even' | 'full', minBay: number): number[] {
  if (!(length > EPS) || !(max > 0)) return [];
  const n = ceilE(length / max);
  if (n <= 1) return [length];
  if (mode === 'even') return Array.from({ length: n }, () => length / n);
  const last = length - (n - 1) * max;
  if (last >= max - 1e-9) return Array.from({ length: n }, () => max);
  if (last < minBay) { const half = (max + last) / 2; return [...Array.from({ length: n - 2 }, () => max), half, half]; }
  return [...Array.from({ length: n - 1 }, () => max), last];
}

/** measured length -> true ground length and level length for a slope */
export function trueLengths(measured: number, slopePct: number, basis: 'ground' | 'level') {
  const k = Math.sqrt(1 + (slopePct / 100) ** 2);
  return basis === 'ground' ? { ground: measured, level: measured / k } : { ground: measured * k, level: measured };
}

export function layoutSite(site: Site, spec: Pick<FenceSpec, 'maxSpacingFt' | 'layoutMode' | 'minBayFt' | 'postWidthIn' | 'gatePostWidthIn'>): Layout {
  const out: Layout = { posts: [], stretches: [], gates: [], pulls: 0, issues: [], drawnFt: 0, fenceFt: 0, gateFt: 0 };
  for (const run of site.runs) if (run.points.length >= 2) layoutRun(site, run, spec, out);
  const known = new Set(site.runs.flatMap(r => r.segments.map(s => s.id)));
  for (const g of site.gates) if (!known.has(g.segmentId)) out.issues.push({ level: 'error', code: 'gate-orphan', gateId: g.id, message: 'A gate is attached to a side that no longer exists. Delete it or place it again.' });
  let prev = -1;
  // A pull is an unbroken length of fence between terminal posts (end, corner or gate).
  for (const s of out.stretches) { if (out.posts[s.startPost]!.type !== 'line' || prev !== s.startPost) out.pulls++; prev = s.endPost; }
  out.posts.forEach((p, i) => (p.n = i + 1));
  if (!out.stretches.length && !out.gates.length) out.issues.push({ level: 'error', code: 'empty', message: 'No fence line yet. Tap two corners on the drawing, or add a side by typing its length.' });
  return out;
}

function layoutRun(site: Site, run: Run, spec: Pick<FenceSpec, 'maxSpacingFt' | 'layoutMode' | 'minBayFt' | 'postWidthIn' | 'gatePostWidthIn'>, out: Layout) {
  const nodeCount = run.points.length;
  const nodePost: number[] = [];
  const gateW = spec.gatePostWidthIn / 12;
  const add = (p: Omit<Post, 'n'>) => out.posts.push({ ...p, n: 0 }) - 1;
  const node = (i: number, seg: Segment, station: number) => {
    const k = i % nodeCount;
    if (nodePost[k] !== undefined) return nodePost[k]!;
    const t = turnAt(run, k);
    const type: PostType = t === null ? 'end' : Math.abs(t) >= CORNER_DEG ? 'corner' : 'line';
    const pt = run.points[k]!;
    return (nodePost[k] = add({ type, x: pt.x, y: pt.y, runId: run.id, segmentId: seg.id, station, atCorner: type === 'corner', stepUp: 0 }));
  };
  run.segments.forEach((seg, i) => {
    const [A, B] = segEnds(run, i), L = segLength(run, i);
    out.drawnFt += L;
    if (L < 0.05) { out.issues.push({ level: 'error', code: 'zero-side', segmentId: seg.id, message: `Side ${i + 1} has no length. Delete the extra corner or type its length.` }); node(i, seg, 0); node(i + 1, seg, L); return; }
    // --- place gates on this side ---
    const placed: { gate: Gate; a: number; b: number; opening: number }[] = [];
    for (const g of site.gates.filter(g => g.segmentId === seg.id).sort((p, q) => p.offset - q.offset)) {
      const c2c = g.opening + gateW;
      const err = (code: string, message: string) => out.issues.push({ level: 'error', code, gateId: g.id, segmentId: seg.id, message });
      if (!(g.opening > 0)) { err('gate-size', 'A gate needs an opening width above zero.'); continue; }
      if (c2c > L + SHARE_FT) { err('gate-too-wide', `The ${fmtFt(g.opening)} gate does not fit on side ${i + 1} (${fmtFt(L)}).`); continue; }
      let a = Math.min(Math.max(0, g.offset), Math.max(0, L - c2c)), opening = g.opening;
      const before = placed.length ? placed[placed.length - 1]!.b : 0;
      if (a < before - 0.02) { err('gate-overlap', `Two gates overlap on side ${i + 1}. Move one along the fence.`); continue; }
      if (a - before < SHARE_FT) a = before;
      let b = a + c2c;
      if (L - b < SHARE_FT) { // would leave a sliver: slide to the end post, or let the gate fill the gap
        b = L;
        if (L - c2c - before >= SHARE_FT) a = L - c2c;
        else {
          a = before; opening = L - before - gateW;
          if (Math.abs(opening - g.opening) > 0.04) out.issues.push({ level: 'warn', code: 'gate-resized', gateId: g.id, segmentId: seg.id, message: `The gate on side ${i + 1} fills the gap between posts, so its opening works out at ${fmtFt(opening)}, not ${fmtFt(g.opening)}.` });
        }
      }
      placed.push({ gate: g, a, b, opening });
    }
    const k = trueLengths(1, seg.slopePct, site.lengthBasis);
    const slope = Math.abs(seg.slopePct) / 100;
    const postAt = (s: number, type: PostType): number => {
      let idx: number;
      if (s < 1e-9) idx = node(i, seg, 0);
      else if (L - s < 1e-9) idx = node(i + 1, seg, L);
      else {
        const lastG = out.gates[out.gates.length - 1];
        if (lastG && lastG.segmentId === seg.id && Math.abs(lastG.to - s) < 1e-9) idx = lastG.endPost;
        else { const p = lerp(A, B, s / L); idx = add({ type, x: p.x, y: p.y, runId: run.id, segmentId: seg.id, station: s, atCorner: false, stepUp: 0 }); }
      }
      if (type === 'gate') out.posts[idx]!.type = 'gate';
      return idx;
    };
    const stretch = (from: number, to: number, startPost: number, endType: PostType) => {
      const measured = to - from, ground = measured * k.ground, level = measured * k.level;
      const basis = seg.grade === 'step' ? 'level' : 'ground';
      const len = basis === 'level' ? level : ground;
      const bs = bays(len, spec.maxSpacingFt, spec.layoutMode, spec.minBayFt);
      let acc = from;
      const touched = [startPost];
      for (let j = 0; j < bs.length - 1; j++) { acc += (bs[j]! / len) * measured; const p = lerp(A, B, acc / L); touched.push(add({ type: 'line', x: p.x, y: p.y, runId: run.id, segmentId: seg.id, station: acc, atCorner: false, stepUp: 0 })); }
      const endPost = postAt(to, endType); touched.push(endPost);
      if (seg.grade === 'step' && slope > 0) touched.forEach((p, j) => { const d = Math.max(bs[j - 1] ?? 0, bs[j] ?? 0) * slope; out.posts[p]!.stepUp = Math.max(out.posts[p]!.stepUp, d); });
      out.stretches.push({ runId: run.id, segmentId: seg.id, from, to, measured, ground, level, bays: bs, bayBasis: basis, slope, grade: seg.grade, startPost, endPost });
      out.fenceFt += ground;
      return endPost;
    };
    let cur = 0, curPost = node(i, seg, 0);
    for (const g of placed) {
      if (g.a - cur > 1e-9) curPost = stretch(cur, g.a, curPost, 'gate');
      else out.posts[curPost]!.type = 'gate';
      const startPost = curPost, endPost = postAt(g.b, 'gate');
      const leaves = g.gate.kind === 'double' ? 2 : 1;
      out.gates.push({ gate: g.gate, segmentId: seg.id, from: g.a, to: g.b, opening: g.opening, leaves, leafWidth: g.opening / leaves, startPost, endPost, a: lerp(A, B, g.a / L), b: lerp(A, B, g.b / L) });
      out.gateFt += g.opening;
      if (g.gate.kind === 'walk' && g.opening > 6) out.issues.push({ level: 'warn', code: 'gate-wide-leaf', gateId: g.gate.id, segmentId: seg.id, message: `A ${fmtFt(g.opening)} single gate is likely to sag. Consider a double gate.` });
      cur = g.b; curPost = endPost;
    }
    if (L - cur > 1e-9) stretch(cur, L, curPost, 'line' /* node() decides the real type */);
    if (Math.abs(seg.slopePct) > 60) out.issues.push({ level: 'warn', code: 'steep', segmentId: seg.id, message: `Side ${i + 1} is entered as a ${seg.slopePct}% slope. Check that number.` });
  });
}

/** Marks along one side, in the order you would pull a tape: distance from the start of the side to each post center. */
export function stakeOut(l: Layout, segmentId: string): { at: number; post: Post }[] {
  const m = new Map<number, number>();
  for (const s of l.stretches.filter(s => s.segmentId === segmentId)) {
    m.set(s.startPost, s.from); m.set(s.endPost, s.to);
    const len = s.bays.reduce((a, b) => a + b, 0); let acc = 0;
    // interior posts are the ones on this side whose station falls inside the stretch
    s.bays.slice(0, -1).forEach(b => { acc += b; const at = s.from + (acc / len) * s.measured; const i = l.posts.findIndex(p => p.segmentId === segmentId && p.type === 'line' && Math.abs(p.station - at) < 1e-6); if (i >= 0) m.set(i, at); });
  }
  for (const g of l.gates.filter(g => g.segmentId === segmentId)) { m.set(g.startPost, g.from); m.set(g.endPost, g.to); }
  return [...m].map(([i, at]) => ({ at, post: l.posts[i]! })).sort((a, b) => a.at - b.at);
}

/** A stepped section hangs level, so the ground falls away under it: the biggest gap is one bay's drop. */
export const stepGap = (l: Layout) => Math.max(0, ...l.stretches.filter(s => s.grade === 'step' && s.slope > 0).flatMap(s => s.bays.map(b => b * s.slope)));
