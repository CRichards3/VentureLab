import sansUrl from '@fontsource/national-park/files/national-park-latin-400-normal.woff?url';
import boldUrl from '@fontsource/national-park/files/national-park-latin-700-normal.woff?url';
import monoUrl from '@fontsource/share-tech-mono/files/share-tech-mono-latin-400-normal.woff?url';
import type { Item, Project } from '../engine/types';
import { buildPacket } from '../pdf/packet';
import { woffToSfnt } from '../pdf/woff';
import { planPrims, sheetBox, sheetFoot } from '../draw/sheet';
import { svgDocument } from '../draw/svg';
import { SHEET } from '../draw/palette';
import { toJson } from '../engine/serialize';

const bytes = async (url: string) => {
  if (url.startsWith('data:')) { const b = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  return new Uint8Array(await (await fetch(url)).arrayBuffer());
};
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const today = () => new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'backyard';

function save(blob: Blob, name: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
export async function savePdf(p: Project, copy: 'contractor' | 'owner') {
  const [{ renderPdf }, sans, bold, mono] = await Promise.all([import('../pdf/render'), bytes(sansUrl), bytes(boldUrl), bytes(monoUrl)]);
  const pdf = await renderPdf(buildPacket(p, { copy, date: today() }), { sans: woffToSfnt(sans), bold: woffToSfnt(bold), mono: woffToSfnt(mono) }, { title: `${p.name}: ${copy} copy` });
  save(new Blob([pdf as BlobPart], { type: 'application/pdf' }), `${slug(p.name)}-${copy}-packet.pdf`);
}
async function planSvg(p: Project, items: Item[]) {
  const face = (n: string, u: Uint8Array, w: number) => `@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/woff;base64,${b64(u)}) format('woff')}`;
  const [bold, mono] = await Promise.all([bytes(boldUrl), bytes(monoUrl)]);
  return svgDocument([...planPrims(p.site, items, { tags: true }), ...sheetFoot(p.site)], sheetBox(p.site), SHEET, 24, face('National Park', bold, 700) + face('Share Tech Mono', mono, 400), p.name);
}
export async function saveSvg(p: Project, items: Item[]) { save(new Blob([await planSvg(p, items)], { type: 'image/svg+xml' }), `${slug(p.name)}-plan.svg`); }
export async function savePng(p: Project, items: Item[]) {
  const url = URL.createObjectURL(new Blob([await planSvg(p, items)], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'), k = Math.min(2, 4000 / img.width); c.width = img.width * k; c.height = img.height * k;
    const g = c.getContext('2d'); if (!g) throw new Error('No canvas');
    // the first paint can miss embedded fonts, so draw twice
    g.drawImage(img, 0, 0, c.width, c.height); await new Promise((r) => setTimeout(r, 120)); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png')); if (!blob) throw new Error('This plan is too large to save as PNG. Try SVG.');
    save(blob, `${slug(p.name)}-plan.png`);
  } finally { URL.revokeObjectURL(url); }
}
export const saveJson = (p: Project) => save(new Blob([toJson(p)], { type: 'application/json' }), `${slug(p.name)}.json`);

/** Shrinks a photo in the browser so it can be kept in local storage. */
export async function shrinkPhoto(f: File): Promise<string> {
  if (!f.type.startsWith('image/')) throw new Error('Choose a picture file, such as JPG or PNG.');
  const url = URL.createObjectURL(f);
  try {
    const img = new Image(); img.src = url;
    try { await img.decode(); } catch { throw new Error('This browser cannot open that picture. Try a JPG or PNG.'); }
    const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}
