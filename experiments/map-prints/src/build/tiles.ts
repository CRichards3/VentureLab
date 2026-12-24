/** Reads map tiles by HTTP range request and keeps them on disk. Node only; the page never imports this. */
import { mkdir, open, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PMTiles, type RangeResponse, type Source } from 'pmtiles';
import { VectorTile, type VectorTileLayer } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { fill, sourceFromEnv, type TileSource } from './source';

export type Theme = 'transportation' | 'base' | 'buildings';
export class NetworkError extends Error {}

export interface TileStore {
  vector(theme: Theme, z: number, x: number, y: number): Promise<VectorTile | null>;
  dem(z: number, x: number, y: number): Promise<{ png: Uint8Array; sources: string[] } | null>;
  maxZoom(theme: Theme): Promise<number>;
  release(): Promise<string>;
}

let running = 0; const queue: (() => void)[] = [];
/** at most ten requests in flight, whatever the callers ask for */
async function slot<T>(f: () => Promise<T>): Promise<T> { if (running >= 10) await new Promise<void>(r => queue.push(r)); running++; try { return await f(); } finally { running--; queue.shift()?.(); } }

export async function get(url: string, headers: Record<string, string> = {}, tries = 4): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(45000) }); if (r.ok || r.status === 404 || r.status === 403) return r; last = new Error(`HTTP ${r.status}`); await r.body?.cancel();
    } catch (e) { last = e; }
    await new Promise(r => setTimeout(r, 350 * 2 ** i));
  }
  const why = (last as any)?.cause?.message ?? (last as Error)?.message ?? 'no answer';
  throw new NetworkError(`Could not reach ${new URL(url).host} (${why}). Check the internet connection and try again.`);
}
class RangeSource implements Source {
  constructor(private url: string) {}
  getKey() { return this.url; }
  async getBytes(offset: number, length: number): Promise<RangeResponse> { const r = await get(this.url, { Range: `bytes=${offset}-${offset + length - 1}` }); if (r.status !== 206) throw new NetworkError(`${new URL(this.url).host} did not answer a range request (HTTP ${r.status}).`); return { data: await r.arrayBuffer() }; }
}

export async function saveFile(file: string, data: Uint8Array | string) { await mkdir(dirname(file), { recursive: true }); const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`; await writeFile(tmp, data); await rename(tmp, file); }
export const readMaybe = (file: string) => readFile(file).catch(() => null);

class FileSource implements Source {
  constructor(private url: string) {}
  getKey() { return this.url; }
  async getBytes(offset: number, length: number): Promise<RangeResponse> { const h = await open(fileURLToPath(this.url)); try { const b = new Uint8Array(length), { bytesRead } = await h.read(b, 0, length, offset); return { data: b.buffer.slice(0, bytesRead) as ArrayBuffer }; } finally { await h.close(); } }
}

/** Releases stay online for about 60 days, so ask for the list rather than trusting a date written here. */
export async function listReleases(url: string): Promise<string[]> {
  const r = await get(url), t = await r.text(); return [...t.matchAll(/<Prefix>tiles\/([\d.-]+)\/<\/Prefix>/g)].map(m => m[1]).sort().reverse();
}

export function openStore(cacheDir: string, opt: { offline?: boolean; source?: TileSource } = {}): TileStore {
  const S = opt.source ?? sourceFromEnv(), archives = new Map<string, PMTiles>(); let rel: Promise<string> | null = null;
  const release = () => (rel ??= (async () => {
    if (S.release) return S.release;
    const f = join(cacheDir, 'release.json'), s = await stat(f).catch(() => null), saved = s ? (JSON.parse(await readFile(f, 'utf8')) as { release: string }).release : null;
    if (saved && (opt.offline || Date.now() - s!.mtimeMs < 86400e3)) return saved; if (opt.offline) throw new NetworkError('No saved map data here and the network is switched off.');
    try { for (const r of await listReleases(S.list!)) { const h = await get(fill(S.tiles, { release: r, theme: 'transportation' }), { Range: 'bytes=0-6' }); if (h.ok && (await h.text()).startsWith('PMTiles')) { await saveFile(f, JSON.stringify({ release: r })); return r; } } } catch (e) { if (saved) return saved; throw e; }
    if (saved) return saved; throw new NetworkError('No Overture tile release could be opened.');
  })().catch(e => { rel = null; throw e; }));
  const archive = async (t: Theme) => { const u = fill(S.tiles, { release: await release(), theme: t }); let a = archives.get(u); if (!a) archives.set(u, (a = new PMTiles(u.startsWith('file:') ? new FileSource(u) : new RangeSource(u)))); return a; };
  return {
    release,
    async maxZoom(t) { return t === 'base' ? 13 : 14; },
    async vector(t, z, x, y) {
      const f = join(cacheDir, 'tiles', await release(), t, `${z}-${x}-${y}.mvt`); let b: Uint8Array | null = await readMaybe(f);
      if (!b) { if (opt.offline) throw new NetworkError(`Tile ${t} ${z}/${x}/${y} is not saved and the network is switched off.`); const d = await slot(async () => (await archive(t)).getZxy(z, x, y)); b = d ? new Uint8Array(d.data) : new Uint8Array(0); await saveFile(f, b); }
      return b.length ? new VectorTile(new PbfReader(b)) : null;
    },
    async dem(z, x, y) {
      const f = join(cacheDir, 'dem', `${z}-${x}-${y}.png`), meta = f + '.txt'; const hit = await readMaybe(f); if (hit) return hit.length ? { png: hit, sources: ((await readMaybe(meta))?.toString() ?? '').split(',').filter(Boolean) } : null;
      if (opt.offline) throw new NetworkError(`Elevation tile ${z}/${x}/${y} is not saved and the network is switched off.`);
      return slot(async () => { const r = await get(fill(S.dem, { z, x, y })); if (!r.ok) { await r.body?.cancel(); await saveFile(f, new Uint8Array(0)); return null; } const png = new Uint8Array(await r.arrayBuffer()), sources = [...new Set((r.headers.get('x-amz-meta-x-imagery-sources') ?? '').split(',').map(s => s.trim().split('/')[0]).filter(Boolean))]; await saveFile(meta, sources.join(',')); await saveFile(f, png); return { png, sources }; });
    },
  };
}
export type { VectorTileLayer };

const rad = Math.PI / 180;
/** World position in units of a z14 tile's 4096 grid, y down. One unit is about 0.6 m at the equator. */
export const WORLD = 2 ** 26;
export const lonToX = (lon: number) => ((lon + 180) / 360) * WORLD, latToY = (lat: number) => ((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * WORLD;
export const xToLon = (x: number) => (x / WORLD) * 360 - 180, yToLat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD))) / rad;
export interface Bounds { x0: number; y0: number; x1: number; y1: number }
/** tiles at zoom z that touch a world box; x wraps at the date line */
export function tilesIn(b: Bounds, z: number) { const s = WORLD / 2 ** z, n = 2 ** z, o: { x: number; y: number; ux: number }[] = []; for (let y = Math.max(0, Math.floor(b.y0 / s)); y <= Math.min(n - 1, Math.floor((b.y1 - 1e-6) / s)); y++) for (let x = Math.floor(b.x0 / s); x <= Math.floor((b.x1 - 1e-6) / s); x++) o.push({ x: ((x % n) + n) % n, y, ux: x }); return o; }
/** the finest zoom that covers the box with no more than `across` tiles a side */
export const zoomFor = (b: Bounds, across: number, max: number) => Math.max(0, Math.min(max, Math.floor(Math.log2((across * WORLD) / Math.max(b.x1 - b.x0, b.y1 - b.y0)))));
