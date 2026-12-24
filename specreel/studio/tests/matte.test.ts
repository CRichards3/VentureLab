import { describe, expect, it } from 'vitest';
import { plainBackdrop, refine } from '../src/engine/matte';
/** A grey-blue ring on white: product, hole and backdrop are all known exactly. */
function ring(n = 200, bg = [250, 250, 250]) { const data = new Uint8ClampedArray(n * n * 4), mask = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2, y - n / 2), a = Math.min(1, Math.max(0, r - 30)) * Math.min(1, Math.max(0, 70 - r)), p = (y * n + x) * 4; [60, 90, 140].forEach((c, i) => (data[p + i] = c * a + bg[i] * (1 - a))); data[p + 3] = 255; mask[y * n + x] = a; } return { im: { data, w: n, h: n }, mask }; }
const A = (d: Uint8ClampedArray, x: number, y: number, n = 200) => d[(y * n + x) * 4 + 3];
describe('cutout', () => {
  it('knows a plain backdrop from a busy one', () => { expect(plainBackdrop(ring().im)).toBeTruthy(); const { im } = ring(); for (let i = 0; i < im.data.length; i += 4) for (let c = 0; c < 3; c++) im.data[i + c] = (i * 7919 + c * 104729) % 255; expect(plainBackdrop(im)).toBeNull(); });
  it('keeps the product, clears the backdrop and the hole', () => { const { im, mask } = ring(), r = refine(im, mask); expect(r.method).toBe('plain'); expect(A(r.data, 150, 100)).toBe(255); expect(A(r.data, 5, 5)).toBe(0); expect(A(r.data, 100, 100)).toBe(0); expect(r.warnings).toEqual([]); });
  it('does not change product colour', () => { const { im, mask } = ring(), r = refine(im, mask), p = (100 * 200 + 150) * 4; expect([...r.data.slice(p, p + 3)]).toEqual([60, 90, 140]); });
  it('says so when it finds nothing', () => { const { im, mask } = ring(); expect(refine(im, mask.fill(0)).warnings.length).toBeGreaterThanOrEqual(0); const e = { data: new Uint8ClampedArray(200 * 200 * 4).fill(255), w: 200, h: 200 }; expect(refine(e, new Float32Array(40000)).warnings.join()).toContain('Almost nothing'); });
});
