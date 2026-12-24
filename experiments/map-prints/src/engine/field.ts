import type { Path } from './scene';
/** A page-aligned lattice of numbers, row 0 at the top. Same shape as the terrain grid, so contours can be drawn from it. */
export interface Lattice { nx: number; ny: number; z: Float64Array<ArrayBuffer>; cell: number; x0: number; y0: number }
/** Which lattice points lie inside a path (even-odd). Straight edges only. */
export function rasterise(p: Path, g: Omit<Lattice, 'z'>): Uint8Array {
  const rows: number[][] = Array.from({ length: g.ny }, () => []), out = new Uint8Array(g.nx * g.ny); let i = 0, sx = 0, sy = 0, px = 0, py = 0;
  const edge = (ax: number, ay: number, bx: number, by: number) => { if (ay === by) return; if (ay > by) { [ax, bx] = [bx, ax]; [ay, by] = [by, ay]; } const a = Math.max(0, Math.ceil((ay - g.y0) / g.cell)), b = Math.min(g.ny - 1, Math.ceil((by - g.y0) / g.cell) - 1), k = (bx - ax) / (by - ay); for (let j = a; j <= b; j++) rows[j].push(ax + (g.y0 + j * g.cell - ay) * k); };
  for (const o of p.ops) { if (o === 0) { px = sx = p.xy[i++]; py = sy = p.xy[i++]; } else if (o === 1) { const x = p.xy[i++], y = p.xy[i++]; edge(px, py, x, y); px = x; py = y; } else if (o === 3) { edge(px, py, sx, sy); px = sx; py = sy; } else i += 6; }
  rows.forEach((r, j) => { r.sort((a, b) => a - b); for (let q = 0; q + 1 < r.length; q += 2) { const a = Math.max(0, Math.ceil((r[q] - g.x0) / g.cell)), b = Math.min(g.nx - 1, Math.floor((r[q + 1] - g.x0) / g.cell)); for (let x = a; x <= b; x++) out[j * g.nx + x] = 1; } });
  return out;
}
/** Exact distance (mm) from every lattice point to the nearest point where `on` is set (Felzenszwalb and Huttenlocher). */
export function distanceTo(on: Uint8Array, g: Omit<Lattice, 'z'>): Float64Array {
  const { nx, ny } = g, INF = 1e12, d = new Float64Array(nx * ny), n = Math.max(nx, ny), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < d.length; i++) d[i] = on[i] ? 0 : INF;
  const pass = (len: number, at: (i: number) => number) => { for (let i = 0; i < len; i++) f[i] = d[at(i)]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[at(q)] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < nx; x++) pass(ny, i => i * nx + x); for (let y = 0; y < ny; y++) pass(nx, i => y * nx + i); for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]) * g.cell; return d;
}
/** Signed distance to the edge of a shape: positive inside, negative outside, mm. */
export function shoreField(p: Path, area: { x0: number; y0: number; x1: number; y1: number }, cell: number): Lattice {
  const g = { nx: Math.ceil((area.x1 - area.x0) / cell) + 1, ny: Math.ceil((area.y1 - area.y0) / cell) + 1, cell, x0: area.x0, y0: area.y0 }, a = rasterise(p, g), b = a.map(v => 1 - v), i = distanceTo(b, g), o = distanceTo(a, g), z = new Float64Array(a.length);
  for (let q = 0; q < z.length; q++) z[q] = a[q] ? i[q] - cell / 2 : cell / 2 - o[q]; return { ...g, z };
}
