/** Reads DateTimeOriginal (or DateTime) from a JPEG. Returns "YYYY-MM-DDTHH:MM:SS" or undefined. Nothing else is read or kept. */
export function exifDateTime(bytes: Uint8Array): string | undefined {
  try {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (dv.getUint16(0) !== 0xffd8) return;
    let p = 2;
    while (p + 4 < dv.byteLength) {
      const marker = dv.getUint16(p), size = dv.getUint16(p + 2);
      if (marker === 0xffe1 && dv.getUint32(p + 4) === 0x45786966) return readTiff(dv, p + 10);
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return;
      p += 2 + size;
    }
  } catch { /* truncated or malformed metadata: treat as absent */ }
}

function readTiff(dv: DataView, base: number): string | undefined {
  const le = dv.getUint16(base) === 0x4949, u16 = (o: number) => dv.getUint16(base + o, le), u32 = (o: number) => dv.getUint32(base + o, le);
  const find = (ifd: number, tag: number): number | undefined => {
    const n = u16(ifd);
    for (let i = 0; i < n; i++) if (u16(ifd + 2 + i * 12) === tag) return u32(ifd + 2 + i * 12 + 8);
  };
  const str = (o?: number) => {
    if (o === undefined) return;
    const s = Array.from({ length: 19 }, (_, i) => String.fromCharCode(dv.getUint8(base + o + i))).join('');
    const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(s);
    return m && m[1] !== '0000' ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}` : undefined;
  };
  const ifd0 = u32(4), sub = find(ifd0, 0x8769);
  return (sub !== undefined ? str(find(sub, 0x9003)) : undefined) ?? str(find(ifd0, 0x0132));
}
