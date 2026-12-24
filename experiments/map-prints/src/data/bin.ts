import { inflateSync, strFromU8 } from 'fflate';
/** vite inlines the .bin files as data: URIs; decode without fetch so file:// works */
export function fromDataUri(uri: string): Uint8Array {
  const b = atob(uri.slice(uri.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
}
export const inflateUri = (uri: string) => inflateSync(fromDataUri(uri));
export const inflateText = (uri: string) => strFromU8(inflateUri(uri));
export class Reader {
  i = 0; constructor(public b: Uint8Array) {}
  byte() { return this.b[this.i++]; }
  u() { let r = 0, m = 1; for (;;) { const c = this.b[this.i++]; r += (c & 127) * m; if (c < 128) return r; m *= 128; } }
  z() { const v = this.u(); return v & 1 ? -(v + 1) / 2 : v / 2; }
}
/** one feature = list of rings/lines, each flat [x,y,…] in metres, y north */
export type Feature = Float64Array[];
export function readLayer(r: Reader, q: number, attrs = false): { features: Feature[]; attr: number[] } {
  const n = r.u(), features: Feature[] = [], attr: number[] = []; let px = 0, py = 0;
  for (let i = 0; i < n; i++) {
    const k = r.u(); if (attrs) attr.push(r.byte()); const f: Feature = [];
    for (let j = 0; j < k; j++) { const m = r.u(), a = new Float64Array(m * 2); for (let t = 0; t < m; t++) { px += r.z(); py += r.z(); a[t * 2] = px * q; a[t * 2 + 1] = py * q; } f.push(a); }
    features.push(f);
  }
  return { features, attr };
}
