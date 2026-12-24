/** Splits a pasted product description into lines that can go on screen. It only cuts and copies text. It never writes any. */
export interface Found { points: string[]; specs: { label: string; value: string }[] }
const BULLET = /^\s*(?:[•·●▪◦‣*–—✓✔]|-(?=\s)|\d{1,2}[.)](?=\s))\s*/;
export function extract(text: string): Found {
  const points: string[] = [], specs: Found['specs'] = [], seen = new Set<string>(); const add = (k: string) => { const n = k.toLowerCase(); if (seen.has(n)) return false; seen.add(n); return true; };
  for (const raw of text.split(/\r?\n|(?=\s[•●▪✓✔]\s)/)) {
    const bullet = BULLET.test(raw), l = raw.replace(BULLET, '').trim().replace(/[.;,]+$/, ''); if (!l) continue; const m = l.match(/^([^:]{2,28}):\s+(.{1,44})$/) ?? l.match(/^([^:\d]{2,28}):(\S.{0,43})$/);
    if (m && !/^https?$/i.test(m[1]) && m[1].split(/\s+/).length <= 4) { if (add(m[1])) specs.push({ label: m[1].trim(), value: m[2].trim() }); continue; }
    if (bullet && l.length <= 64 && add(l)) points.push(l);
  }
  return { points: points.slice(0, 9), specs: specs.slice(0, 9) };
}
