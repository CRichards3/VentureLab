/** Makes the files for one order and then checks them by reading them back. */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { compById } from '../compositions';
import { printChecks } from '../engine/checks';
import { drawScene } from '../engine/canvas';
import { CREDIT } from '../engine/credits';
import { parseGpx } from '../engine/gpx';
import { toPdf } from '../engine/pdf';
import type { Scene } from '../engine/scene';
import { toSvg } from '../engine/svg';
import { buildTrack } from '../engine/track';
import { mmToPx, PT_PER_MM, sizeById } from '../engine/units';
import { sampleText, type SampleId } from '../data/samples';
import { refId, type DataRef } from '../data/need';
import { loadFonts } from '../fonts/load';
import type { RouteInput } from '../compositions/design';
import type { Service } from '../build/service';
import type { Format, OrderPlan } from '../order/order';
import { drawDesign } from './draw';
import { readPngFacts, toCanvas, writePng } from './raster';

export interface FileFacts { format: Format; path: string; bytes: number; ok: boolean; widthPx?: number; heightPx?: number; dpi?: number; trimMm?: [number, number]; pageMm?: [number, number]; note?: string }
export interface Made { id: string; ok: boolean; title: string; drawing: string; size: string; orientation: string; trimMm: [number, number]; bleedMm: number; cropMarks: boolean; files: FileFacts[]; preview?: string; credits: string[]; licence: string; checks: { label: string; value: string; ok: boolean }[]; notes: string[]; mapData: string[]; problems: string[]; seconds: number }
export const hasStreetData = (credits: string[]) => credits.includes(CREDIT.osm);
export const SVG_NOTE = 'For your own production use. Get licence advice before you sell or share the vector file: it can be read as map data under the ODbL.';
export const licenceNote = (credits: string[]) => (hasStreetData(credits) ? 'Print or flat picture: may be sold with the printed credit left on, by our reading of the ODbL (not legal advice). Vector file: own production use only until the ODbL question is settled.' : 'No OpenStreetMap data. Keep the printed credit line. Vector file may be shared.');

export async function routeFor(plan: Pick<OrderPlan, 'sample' | 'route'>, dir: string): Promise<RouteInput | null> {
  if (plan.route) { const g = parseGpx(await readFile(join(dir, plan.route), 'utf8')); return { track: buildTrack(g.points), sample: false }; }
  return plan.sample ? { track: buildTrack(parseGpx(sampleText(plan.sample as SampleId)).points), sample: true } : null;
}
/** A whole-sheet JPEG with its density written in, at `dpi`, or fitted to `long` pixels. Quality steps down until it is under `max` bytes. */
export function jpeg(scene: Scene, o: { dpi?: number; long?: number; bleed?: number; quality?: number; max?: number }): { data: Buffer; width: number; height: number } {
  const b = o.bleed ?? 0, s = o.dpi ? o.dpi / 25.4 : (o.long ?? 1400) / Math.max(scene.w, scene.h), w = o.dpi ? mmToPx(scene.w + 2 * b, o.dpi) : Math.round(scene.w * s), h = o.dpi ? mmToPx(scene.h + 2 * b, o.dpi) : Math.round(scene.h * s); let q = o.quality ?? 88; const c = b || o.dpi ? createCanvas(w, h) : toCanvas(scene, o.long ?? 1400); if (b || o.dpi) drawScene(c.getContext('2d') as any, scene, s, b * s, b * s, w, h);
  let data = c.toBuffer('image/jpeg', q); while (o.max && data.length > o.max && q > 60) data = c.toBuffer('image/jpeg', (q -= 6)); if (data.toString('latin1', 6, 10) === 'JFIF') { data[13] = 1; data.writeUInt16BE(Math.round(o.dpi ?? 72), 14); data.writeUInt16BE(Math.round(o.dpi ?? 72), 16); } return { data, width: w, height: h };
}
export function jpegFacts(b: Buffer) { let i = 2; const dpi = b.toString('latin1', 6, 10) === 'JFIF' && b[13] === 1 ? b.readUInt16BE(14) : 0; while (i < b.length) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7), dpi }; i += 2 + n; } throw new Error('Not a JPEG'); }
export function pdfFacts(b: Uint8Array) { const t = Buffer.from(b).toString('latin1'), box = (k: string) => { const m = t.match(new RegExp(`/${k} \\[([-\\d. ]+)\\]`)); if (!m) throw new Error(`The PDF has no ${k}`); return m[1].trim().split(/\s+/).map(Number); }; const mm = (v: number[]) => [(v[2] - v[0]) / PT_PER_MM, (v[3] - v[1]) / PT_PER_MM] as [number, number]; return { media: mm(box('MediaBox')), bleed: mm(box('BleedBox')), trim: mm(box('TrimBox')) }; }

/** Draws an order and writes its files under `out`. Never throws for a bad print: it reports. */
export async function fulfil(plan: OrderPlan, service: Service, out: string, o: { orderDir?: string; preview?: number; keepData?: boolean; root?: string } = {}): Promise<Made> {
  loadFonts(); const t0 = performance.now(), root = o.root ?? out, d = plan.design, rel = (p: string) => relative(root, p).replace(/\\/g, '/'), problems: string[] = [], files: FileFacts[] = []; await mkdir(out, { recursive: true });
  const { scene, refs } = await drawDesign(d, await routeFor(plan, o.orderDir ?? '.'), service), checks = printChecks(scene), z = sizeById(d.size), square = scene.w === scene.h, name = z.unit === 'in' ? `${+(scene.w / 25.4).toFixed(2)}x${+(scene.h / 25.4).toFixed(2)}in` : `${Math.round(scene.w)}x${Math.round(scene.h)}mm`, stem = `${plan.id}_${name}${plan.bleed ? `_bleed${plan.bleed}mm` : ''}`, W = scene.w + 2 * plan.bleed, H = scene.h + 2 * plan.bleed;
  for (const l of checks.lines) if (!l.ok) problems.push(`${l.label}: ${l.value}. ${l.note}`); const near = (a: number, b: number) => Math.abs(a - b) < 0.02;
  for (const f of plan.formats) {
    const p = join(out, `${stem}${f === 'png' || f === 'jpg' ? '_300dpi' : ''}.${f}`), wantW = mmToPx(W, 300), wantH = mmToPx(H, 300); let fact: Partial<FileFacts> = {}, ok = true;
    if (f === 'png') { await writePng(scene, p, 300, plan.bleed); const r = await readPngFacts(p); fact = { widthPx: r.width, heightPx: r.height, dpi: Math.round(r.dpi) }; ok = r.width === wantW && r.height === wantH && Math.round(r.dpi) === 300; }
    else if (f === 'jpg') { await writeFile(p, jpeg(scene, { dpi: 300, bleed: plan.bleed, quality: 94 }).data); const r = jpegFacts(await readFile(p)); fact = { widthPx: r.width, heightPx: r.height, dpi: r.dpi }; ok = r.width === wantW && r.height === wantH && r.dpi === 300; }
    else if (f === 'pdf') { await writeFile(p, toPdf(scene, { bleed: plan.bleed, marks: plan.marks })); const r = pdfFacts(await readFile(p)), m = plan.marks ? 16 : 0; fact = { trimMm: r.trim.map(v => +v.toFixed(2)) as [number, number], pageMm: r.media.map(v => +v.toFixed(2)) as [number, number] }; ok = near(r.trim[0], scene.w) && near(r.trim[1], scene.h) && near(r.bleed[0], W) && near(r.media[0], W + m) && near(r.media[1], H + m); }
    else { await writeFile(p, toSvg(scene, { bleed: plan.bleed, marks: plan.marks })); fact = { pageMm: [+W.toFixed(2), +H.toFixed(2)], ...(hasStreetData(scene.credits) ? { note: SVG_NOTE } : {}) }; }
    if (!ok) problems.push(`${f.toUpperCase()} is not the size it should be.`); files.push({ format: f, path: rel(p), bytes: (await stat(p)).size, ok, ...fact });
  }
  let preview: string | undefined; if (o.preview) { const p = join(out, `${plan.id}_preview.jpg`); await writeFile(p, jpeg(scene, { long: o.preview, max: 900000 }).data); preview = rel(p); }
  if (o.keepData) { const dir = join(out, 'map-data'); await mkdir(dir, { recursive: true }); for (const r of refs) await writeFile(join(dir, service.fileName(r)), await service.fetch(r)); await writeFile(join(out, 'order.json'), JSON.stringify({ id: plan.id, design: { ...d, ...(plan.sample ? { sample: plan.sample } : {}) }, ...(plan.route ? { route: plan.route } : {}), bleed: plan.bleed, marks: plan.marks, formats: plan.formats }, null, 1) + '\n'); if (plan.route) await writeFile(join(out, plan.route.split('/').pop()!), await readFile(join(o.orderDir ?? '.', plan.route))); }
  return { id: plan.id, ok: !problems.length, title: d.title, drawing: compById(d.comp).name, size: z.label, orientation: square ? 'square' : scene.w > scene.h ? 'landscape' : 'portrait', trimMm: [+scene.w.toFixed(2), +scene.h.toFixed(2)], bleedMm: plan.bleed, cropMarks: plan.marks, files, preview, credits: scene.credits, licence: licenceNote(scene.credits), checks: checks.lines.map(({ label, value, ok }) => ({ label, value, ok })), notes: [...plan.notes, ...scene.notes], mapData: refs.map((r: DataRef) => refId(r.kind, r)), problems, seconds: +((performance.now() - t0) / 1000).toFixed(1) };
}
