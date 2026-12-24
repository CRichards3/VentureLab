/** How much background shows through the product (wire frames, headbands), as a share of the product's own area. `a` is alpha 0..1, row by row. */
export function seeThrough(a: ArrayLike<number>, w: number, h: number): number {
  const out = new Uint8Array(w * h), todo: number[] = [];
  const go = (i: number) => { if (!out[i] && a[i] < 0.4) { out[i] = 1; todo.push(i); } };
  for (let i = 0; i < w; i++) { go(i); go((h - 1) * w + i); }
  for (let j = 0; j < h; j++) { go(j * w); go(j * w + w - 1); }
  while (todo.length) { const i = todo.pop()!, x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < a.length - w) go(i + w); }
  let solid = 0, holes = 0; for (let i = 0; i < a.length; i++) if (a[i] >= 0.4) solid++; else if (!out[i]) holes++;
  return holes / Math.max(1, solid);
}
