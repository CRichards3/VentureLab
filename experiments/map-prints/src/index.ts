/** Everything another page needs to draw Hachure prints. The studio and any shop front import from here.
 *
 *    import { renderPreview, neededData } from '../index';
 *    const result = await renderPreview(design, [placeBytes], canvas, { width: 600 });
 */
import { compose } from './compositions';
import type { Design, RouteInput } from './compositions/design';
import { addData } from './data/add';
import { NeedsData, refId } from './data/need';
import { drawScene } from './engine/canvas';
import { printChecks } from './engine/checks';
import type { Scene } from './engine/scene';
import { loadFonts } from './fonts/load';

export type PlaceData = Uint8Array | ArrayBuffer | (Uint8Array | ArrayBuffer)[] | null;
export interface PreviewOptions { /** width on the page in CSS pixels; default is the canvas's own */ width?: number; /** device pixels per CSS pixel, 2 at most */ density?: number; route?: RouteInput | null; /** called when the design needs map data that was not passed in: return the bytes */ fetchData?: (ref: string) => Promise<Uint8Array | ArrayBuffer> }
export interface Preview { scene: Scene; width: number; height: number; checks: ReturnType<typeof printChecks>; credits: string[] }
/** Draws a design into a canvas. `placeData` is what /api/place and friends return, or null for places built into the page. */
export async function renderPreview(design: Partial<Design>, placeData: PlaceData, canvas: HTMLCanvasElement, o: PreviewOptions = {}): Promise<Preview> {
  loadFonts(); for (const b of placeData ? (Array.isArray(placeData) ? placeData : [placeData]) : []) addData(b); const asked = new Set<string>(); let scene: Scene;
  for (;;) { try { scene = compose(design as Design, o.route ?? null); break; } catch (e) { if (!(e instanceof NeedsData) || !o.fetchData) throw e; const id = refId(e.ref.kind, e.ref); if (asked.has(id)) throw e; asked.add(id); addData(await o.fetchData(id)); } }
  const css = o.width ?? (canvas.clientWidth || canvas.width || 400), w = Math.max(1, Math.round(css * Math.min(2, o.density ?? 1))), s = w / scene.w, h = Math.round(scene.h * s); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d'); if (!c) throw new Error('This browser gave no canvas to draw on.'); drawScene(c as any, scene, s, 0, 0, w, h); return { scene, width: w, height: h, checks: printChecks(scene), credits: scene.credits };
}
/** The next piece of map data a design is missing, as an id for the server, or null when it can be drawn now. */
export function neededData(design: Partial<Design>, route: RouteInput | null = null): string | null { loadFonts(); try { compose(design as Design, route); return null; } catch (e) { if (e instanceof NeedsData) return refId(e.ref.kind, e.ref); throw e; } }
export { compose, addData, printChecks, loadFonts, NeedsData };
export type { Design, RouteInput, Scene };
export { COMPS, compById } from './compositions'; export { showDesign, SHOW } from './compositions/presets'; export { normaliseDesign } from './compositions/normalise'; export { FRAMES } from './compositions/framed';
export { PALETTES } from './engine/palettes'; export { TYPESETS } from './engine/types'; export { SIZES, sheet, parseSize } from './engine/units'; export { moveTo } from './order/place'; export { readPosition, positionHelp } from './order/locate'; export { searchCities } from './data/gazetteer';
export { toPdf } from './engine/pdf'; export { toSvg } from './engine/svg'; export { toPngBlob } from './engine/png';
