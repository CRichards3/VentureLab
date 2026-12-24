/** Finds towns by name with no network. The names, positions and ranking come from GeoNames (CC BY 4.0). */
import { inflateText } from './bin';
import uri from './cities.bin?inline';
import type { LL } from '../engine/geo';
export interface City extends LL { name: string; /** state or province where it helps tell two towns apart, then the country */ country: string }
export interface Entry extends City { /** upper-case codes: state, then country */ codes: string[]; key: string }
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ʻ’'`.]/g, '').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/[-–\s]+/g, ' ').trim();
export const STATES: Record<string, string> = Object.fromEntries('US-AL Alabama|US-AK Alaska|US-AZ Arizona|US-AR Arkansas|US-CA California|US-CO Colorado|US-CT Connecticut|US-DE Delaware|US-DC District of Columbia|US-FL Florida|US-GA Georgia|US-HI Hawaii|US-ID Idaho|US-IL Illinois|US-IN Indiana|US-IA Iowa|US-KS Kansas|US-KY Kentucky|US-LA Louisiana|US-ME Maine|US-MD Maryland|US-MA Massachusetts|US-MI Michigan|US-MN Minnesota|US-MS Mississippi|US-MO Missouri|US-MT Montana|US-NE Nebraska|US-NV Nevada|US-NH New Hampshire|US-NJ New Jersey|US-NM New Mexico|US-NY New York|US-NC North Carolina|US-ND North Dakota|US-OH Ohio|US-OK Oklahoma|US-OR Oregon|US-PA Pennsylvania|US-RI Rhode Island|US-SC South Carolina|US-SD South Dakota|US-TN Tennessee|US-TX Texas|US-UT Utah|US-VT Vermont|US-VA Virginia|US-WA Washington|US-WV West Virginia|US-WI Wisconsin|US-WY Wyoming|CA-AB Alberta|CA-BC British Columbia|CA-MB Manitoba|CA-NB New Brunswick|CA-NL Newfoundland and Labrador|CA-NS Nova Scotia|CA-ON Ontario|CA-PE Prince Edward Island|CA-QC Quebec|CA-SK Saskatchewan|CA-YT Yukon|CA-NT Northwest Territories|CA-NU Nunavut|AU-ACT Australian Capital Territory|AU-NSW New South Wales|AU-NT Northern Territory|AU-QLD Queensland|AU-SA South Australia|AU-TAS Tasmania|AU-VIC Victoria|AU-WA Western Australia|GB-ENG England|GB-SCT Scotland|GB-WLS Wales|GB-NIR Northern Ireland'.split('|').map(s => [s.slice(0, s.indexOf(' ')), s.slice(s.indexOf(' ') + 1)]));
let names: Intl.DisplayNames | null = null; const country = (cc: string) => { try { return (names ??= new Intl.DisplayNames(['en'], { type: 'region' })).of(cc) ?? cc; } catch { return cc; } };
export function entry(name: string, region: string, cc: string, lat: number, lon: number): Entry { const st = STATES[`${cc}-${region}`]; return { name, country: st ? (cc === 'US' ? st : `${st}, ${country(cc)}`) : country(cc), lat, lon, codes: st ? [region, cc] : [cc], key: fold(name) }; }
let list: Entry[] | null = null;
/** largest first */
export function loadGazetteer() { return (list ??= inflateText(uri).split('\n').map(l => { const [n, r, cc, a, o] = l.split('\t'); return entry(n, r, cc, +a, +o); })); }
const inside = (c: Entry, w: string) => { const W = w.toUpperCase(); return c.codes.includes(W) || (W === 'USA' && c.codes.includes('US')) || (W === 'UK' && c.codes.includes('GB')) || (w.length > 2 && fold(c.country).split(', ').some(p => p.startsWith(w))); };
/** "portland", "Portland, ME", "portland maine" and "st moritz" all work. */
export function searchCities(q: string, n = 7, all: Entry[] = loadGazetteer()): Entry[] {
  const parts = q.split(',').map(fold).filter(Boolean); if (!parts.length) return []; const ask: [string, string][] = [[parts[0], parts.slice(1).join(' ')]]; if (parts.length === 1) { const w = parts[0].split(' '); for (let i = w.length - 1; i > 0 && i >= w.length - 2; i--) ask.push([w.slice(0, i).join(' '), w.slice(i).join(' ')]); }
  const out: Entry[] = [], seen = new Set<Entry>(), add = (f: (c: Entry) => boolean) => { for (const c of all) { if (out.length >= n) return; if (!seen.has(c) && f(c)) { seen.add(c); out.push(c); } } };
  for (const [k, w] of ask) add(c => c.key === k && (!w || w.split(' ').length > 3 || inside(c, w)));
  for (const [k, w] of ask) add(c => c.key.startsWith(k) && (!w || inside(c, w))); if (parts[0].length > 2) add(c => c.key.includes(` ${parts[0]}`) && (!parts[1] || inside(c, parts[1]))); return out;
}
