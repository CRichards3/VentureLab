import { inflate } from 'pako';

/** WOFF 1.0 is an OpenType file with zlib-compressed tables. PDF readers need the plain OpenType file. */
export function woffToSfnt(woff: Uint8Array): Uint8Array {
  const v = new DataView(woff.buffer, woff.byteOffset, woff.byteLength);
  if (v.getUint32(0) !== 0x774f4646) return woff; // already TTF/OTF
  const flavor = v.getUint32(4), n = v.getUint16(12);
  const tables = Array.from({ length: n }, (_, i) => {
    const o = 44 + i * 20, off = v.getUint32(o + 4), comp = v.getUint32(o + 8), orig = v.getUint32(o + 12);
    const raw = woff.subarray(off, off + comp);
    return { tag: v.getUint32(o), sum: v.getUint32(o + 16), data: comp < orig ? inflate(raw) : raw };
  });
  const pad = (x: number) => (x + 3) & ~3;
  const out = new Uint8Array(12 + n * 16 + tables.reduce((s, t) => s + pad(t.data.length), 0)), w = new DataView(out.buffer);
  const p = 2 ** Math.floor(Math.log2(n));
  w.setUint32(0, flavor); w.setUint16(4, n); w.setUint16(6, p * 16); w.setUint16(8, Math.log2(p)); w.setUint16(10, (n - p) * 16);
  let pos = 12 + n * 16;
  tables.forEach((t, i) => {
    const o = 12 + i * 16;
    w.setUint32(o, t.tag); w.setUint32(o + 4, t.sum); w.setUint32(o + 8, pos); w.setUint32(o + 12, t.data.length);
    out.set(t.data, pos); pos += pad(t.data.length);
  });
  return out;
}
