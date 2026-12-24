import { haversine, localFrame, type LL } from './geo';
import type { TrackPoint } from './gpx';

export interface Split { index: number; dist: number; seconds?: number; pace?: number; gain: number; loss: number; full: boolean; from: number; to: number }
export interface Track {
  lat: number[]; lon: number[]; /** metres */ dist: number[]; ele: number[]; /** seconds from start */ time?: number[];
  length: number; hasEle: boolean; gain: number; loss: number; min: number; max: number; seconds?: number; startEpoch?: number; bbox: [number, number, number, number];
}
export type UnitSystem = 'km' | 'mi';
export const unitMetres = (u: UnitSystem) => (u === 'km' ? 1000 : 1609.344);

/** Climb counted only once it exceeds a threshold, so GPS jitter does not add up to a mountain. */
export function climb(ele: number[], threshold = 3) {
  let gain = 0, loss = 0; if (!ele.length) return { gain, loss };
  let ref = ele[0];
  for (const e of ele) {
    if (e - ref >= threshold) { gain += e - ref; ref = e; } else if (ref - e >= threshold) { loss += ref - e; ref = e; }
  }
  return { gain, loss };
}

export function buildTrack(points: TrackPoint[]): Track {
  // drop exact repeats and single-point GPS spikes (> 1 km jump out and back)
  const pts: TrackPoint[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = pts[pts.length - 1];
    if (q && q.lat === p.lat && q.lon === p.lon) { if (p.t !== undefined) q.t = q.t === undefined ? p.t : Math.max(q.t, p.t); continue; }
    if (q && i + 1 < points.length) {
      const n = points[i + 1]; const out = haversine(q, p), back = haversine(p, n), direct = haversine(q, n);
      if (out > 1000 && back > 1000 && direct < out * 0.2) continue;
    }
    pts.push({ ...p });
  }
  if (pts.length < 2) throw new Error('The route never moves, so there is nothing to draw.');
  const dist = [0];
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + haversine(pts[i - 1], pts[i]));
  const known = pts.map((p, i) => [i, p.ele] as const).filter((x): x is readonly [number, number] => x[1] !== undefined);
  const hasEle = known.length >= 2; const ele = new Array<number>(pts.length).fill(0);
  if (hasEle) {
    let k = 0;
    for (let i = 0; i < pts.length; i++) {
      while (k + 1 < known.length && known[k + 1][0] <= i) k++;
      const a = known[k], b = known[Math.min(k + 1, known.length - 1)];
      if (i <= a[0] || a === b) ele[i] = a[1];
      else ele[i] = a[1] + ((b[1] - a[1]) * (dist[i] - dist[a[0]])) / Math.max(1e-6, dist[b[0]] - dist[a[0]]);
    }
  }
  let time: number[] | undefined; let startEpoch: number | undefined;
  if (pts.every(p => p.t !== undefined)) {
    startEpoch = pts[0].t; time = [0];
    for (let i = 1; i < pts.length; i++) time.push(Math.max(time[i - 1], pts[i].t! - startEpoch!));
    if (time[time.length - 1] < 1) time = undefined;
  }
  const { gain, loss } = hasEle ? climb(ele) : { gain: 0, loss: 0 };
  let a = 90, b = 180, c = -90, d = -180;
  for (const p of pts) { a = Math.min(a, p.lat); b = Math.min(b, p.lon); c = Math.max(c, p.lat); d = Math.max(d, p.lon); }
  return {
    lat: pts.map(p => p.lat), lon: pts.map(p => p.lon), dist, ele, time, length: dist[dist.length - 1], hasEle, gain, loss,
    min: ele.reduce((m, v) => Math.min(m, v), Infinity), max: ele.reduce((m, v) => Math.max(m, v), -Infinity),
    seconds: time?.[time.length - 1], startEpoch, bbox: [b, a, d, c],
  };
}

/** Linear interpolation of any per-point series at distance s. */
export function at(track: Track, series: number[], s: number) {
  const d = track.dist; if (s <= 0) return series[0]; if (s >= track.length) return series[series.length - 1];
  let lo = 0, hi = d.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m] <= s) lo = m; else hi = m; }
  const f = (s - d[lo]) / Math.max(1e-9, d[hi] - d[lo]);
  return series[lo] + (series[hi] - series[lo]) * f;
}

export function splits(track: Track, unit: UnitSystem): Split[] {
  const U = unitMetres(unit), out: Split[] = []; const n = Math.ceil(track.length / U - 1e-6);
  for (let i = 0; i < n; i++) {
    const from = i * U, to = Math.min(track.length, (i + 1) * U), dist = to - from;
    if (dist < U * 0.02 && i > 0) break; // ignore a sliver of a last split
    const inside: number[] = [at(track, track.ele, from)];
    for (let k = 0; k < track.dist.length; k++) if (track.dist[k] > from && track.dist[k] < to) inside.push(track.ele[k]);
    inside.push(at(track, track.ele, to));
    const { gain, loss } = track.hasEle ? climb(inside, 2) : { gain: 0, loss: 0 };
    const seconds = track.time ? at(track, track.time, to) - at(track, track.time, from) : undefined;
    out.push({ index: i + 1, dist, seconds, pace: seconds !== undefined ? seconds / (dist / U) : undefined, gain, loss, full: dist > U * 0.995, from, to });
  }
  return out;
}

export function clock(sec: number, forceHours = false) {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h || forceHours ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

/** Evenly spaced samples in local metres (y north) around a centre. */
export function resampleLocal(track: Track, centre: LL, n: number, from = 0, to = track.length) {
  const f = localFrame(centre); const out: { x: number; y: number; z: number; s: number }[] = [];
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * i) / (n - 1); const [x, y] = f.fwd({ lat: at(track, track.lat, s), lon: at(track, track.lon, s) });
    out.push({ x, y, z: at(track, track.ele, s), s });
  }
  return out;
}
export const trackCentre = (t: Track): LL => ({ lon: (t.bbox[0] + t.bbox[2]) / 2, lat: (t.bbox[1] + t.bbox[3]) / 2 });
