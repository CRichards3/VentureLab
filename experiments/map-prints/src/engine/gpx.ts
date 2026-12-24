/** Small, dependency-free GPX reader. Works on a string, runs in the page, never sends anything anywhere. */
export interface TrackPoint { lat: number; lon: number; ele?: number; t?: number }
export interface ParsedGpx { name: string; segments: TrackPoint[][]; points: TrackPoint[]; warnings: string[]; kind: 'track' | 'route' }
export class GpxError extends Error {}

export const MAX_GPX_BYTES = 40 * 1024 * 1024;
const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, d) => { const c = parseInt(d, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; })
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
const attr = (s: string, n: string) => { const m = s.match(new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)); return m ? (m[1] ?? m[2]) : undefined; };
const child = (body: string, n: string) => { const m = body.match(new RegExp(`<(?:[\\w.-]+:)?${n}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${n}\\s*>`)); return m ? decode(m[1]) : undefined; };

export function parseGpx(text: string): ParsedGpx {
  if (!text || !text.trim()) throw new GpxError('That file is empty.');
  const src = text.replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, '');
  if (!/<(?:[\w.-]+:)?gpx[\s>]/i.test(src)) {
    if (/<TrainingCenterDatabase/i.test(src)) throw new GpxError('That is a TCX file. Export the activity as GPX instead.');
    if (/<kml[\s>]/i.test(src)) throw new GpxError('That is a KML file. Export the route as GPX instead.');
    throw new GpxError('That does not look like a GPX file. In Strava or Garmin Connect, choose “Export GPX”.');
  }
  const warnings: string[] = [];
  if (!/<\/(?:[\w.-]+:)?gpx\s*>/i.test(src)) warnings.push('The file is cut off before the end. Everything up to the break was kept.');
  const segments: TrackPoint[][] = []; let bad = 0;
  const read = (tag: string, wrap: string) => {
    const segRe = new RegExp(`<(?:[\\w.-]+:)?${wrap}(?:\\s[^>]*)?>([\\s\\S]*?)(?=</(?:[\\w.-]+:)?${wrap}\\s*>|$)`, 'g');
    for (const sm of src.matchAll(segRe)) {
      const seg: TrackPoint[] = [];
      const ptRe = new RegExp(`<(?:[\\w.-]+:)?${tag}(\\s[^>]*?)(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}\\s*>)`, 'g');
      for (const m of sm[1].matchAll(ptRe)) {
        const lat = Number(attr(m[1], 'lat') ?? NaN), lon = Number(attr(m[1], 'lon') ?? NaN);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) { bad++; continue; }
        const p: TrackPoint = { lat, lon };
        const e = m[2] ? child(m[2], 'ele') : undefined, t = m[2] ? child(m[2], 'time') : undefined;
        if (e !== undefined && e !== '' && Number.isFinite(Number(e)) && Math.abs(Number(e)) < 12000) p.ele = Number(e);
        if (t) { const ms = Date.parse(t); if (Number.isFinite(ms)) p.t = ms / 1000; }
        seg.push(p);
      }
      if (seg.length) segments.push(seg);
    }
  };
  let kind: 'track' | 'route' = 'track';
  read('trkpt', 'trkseg');
  if (!segments.length) { kind = 'route'; read('rtept', 'rte'); }
  const points = segments.flat();
  if (points.length < 2) {
    throw new GpxError(bad ? 'The points in this file have no usable latitude and longitude.' : 'There is no recorded track in this file, only the wrapper. Waypoint-only files cannot become a route print.');
  }
  if (bad) warnings.push(`${bad} point${bad > 1 ? 's' : ''} without a valid position ${bad > 1 ? 'were' : 'was'} skipped.`);
  const withEle = points.filter(p => p.ele !== undefined).length, withT = points.filter(p => p.t !== undefined).length;
  if (withEle === 0) warnings.push('No elevation in this file. The ribbon will stand at one even height.');
  else if (withEle < points.length) warnings.push('Some points have no elevation. Gaps are filled in from their neighbours.');
  if (withT < points.length * 0.9) { points.forEach(p => { delete p.t; }); warnings.push('No usable timestamps, so there are no splits or pace.'); }
  else if (points.some((p, i) => i > 0 && p.t !== undefined && points[i - 1].t !== undefined && p.t < points[i - 1].t!)) warnings.push('Some timestamps run backwards. They were straightened out.');
  if (segments.length > 1) warnings.push(`The recording has ${segments.length} pieces. They are joined in order.`);
  const trk = src.match(/<(?:[\w.-]+:)?(?:trk|rte)(?:\s[^>]*)?>([\s\S]*?)<(?:[\w.-]+:)?(?:trkseg|rtept)/);
  const name = (trk && child(trk[1], 'name')) || child(src.slice(0, 4000), 'name') || '';
  return { name: name.slice(0, 80), segments, points, warnings, kind };
}
