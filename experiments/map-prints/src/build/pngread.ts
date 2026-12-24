import { inflateSync } from 'node:zlib';
export interface Png { width: number; height: number; channels: number; data: Uint8Array; phys?: { x: number; y: number; unit: number } }
/** Reads the header fields and, unless told not to, the pixels of an 8-bit, non-interlaced PNG. */
export function readPng(b: Uint8Array, pixels = true): Png {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (v.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG file.'); let i = 8, w = 0, h = 0, ch = 0, phys: Png['phys']; const z: Uint8Array[] = [];
  while (i < b.length) { const n = v.getUint32(i), t = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]), d = i + 8; if (t === 'IHDR') { w = v.getUint32(d); h = v.getUint32(d + 4); ch = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[b[d + 9]] ?? 0; if (b[d + 8] !== 8 || !ch || b[d + 12]) throw new Error('Only plain 8-bit PNG files are read here.'); } else if (t === 'pHYs') phys = { x: v.getUint32(d), y: v.getUint32(d + 4), unit: b[d + 8] }; else if (t === 'IDAT' && pixels) z.push(b.subarray(d, d + n)); else if (t === 'IEND') break; i = d + n + 4; }
  const data = new Uint8Array(pixels ? w * h * ch : 0); if (!pixels) return { width: w, height: h, channels: ch, data, phys };
  const raw = inflateSync(Buffer.concat(z)), line = w * ch; if (raw.length !== h * (line + 1)) throw new Error('The PNG is cut short.');
  for (let y = 0, s = 0, o = 0; y < h; y++, o += line) {
    const f = raw[s++]; for (let x = 0; x < line; x++) { const a = x >= ch ? data[o + x - ch] : 0, u = y ? data[o + x - line] : 0, c = x >= ch && y ? data[o + x - line - ch] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c; } data[o + x] = raw[s++] + p; }
  }
  return { width: w, height: h, channels: ch, data, phys };
}
