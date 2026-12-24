/** Reads a position out of whatever someone pastes: plain coordinates, degrees and minutes, or a map link. Nothing is looked up online. */
import type { LL } from '../engine/geo';
const ok = (lat: number, lon: number): LL | null => (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat: +lat.toFixed(6), lon: +lon.toFixed(6) } : null);
const PAIR = '([-+]?\\d{1,3}(?:\\.\\d+)?)(?:,|%2C|\\s)+([-+]?\\d{1,3}(?:\\.\\d+)?)';
/** Google, Apple, OpenStreetMap, Bing and geo: links. A dropped pin beats the middle of the map. */
function fromLink(s: string): LL | null {
  const tries: RegExp[] = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, new RegExp(`[?&](?:q|query|ll|sll|coordinate|daddr|destination|center|markers)=(?:loc:|geo:)?${PAIR}`, 'i'), /[?&]mlat=(-?\d+(?:\.\d+)?)&mlon=(-?\d+(?:\.\d+)?)/, new RegExp(`/@${PAIR}`), new RegExp(`/(?:search|place|dir)/(?:[^/@]*/)?${PAIR}`), /#map=\d+(?:\.\d+)?\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/, /[?&]cp=(-?\d+\.\d+)~(-?\d+\.\d+)/, new RegExp(`^geo:${PAIR}`, 'i')];
  let t = s; try { t = decodeURIComponent(s.replace(/\+/g, ' ')); } catch { /* keep as typed */ } for (const re of tries) { const m = t.match(re) ?? s.match(re); if (m) { const p = ok(+m[1], +m[2]); if (p) return p; } } return null;
}
const HEM: Record<string, number> = { N: 1, S: -1, E: 1, W: -1 };
function fromAngles(s: string): LL | null {
  const num = `([-+]?\\d{1,3}(?:\\.\\d+)?)\\s*(?:°|º|deg|d)?\\s*(?:(\\d{1,2}(?:\\.\\d+)?)\\s*(?:'|′|’|min|m)?\\s*(?:(\\d{1,2}(?:\\.\\d+)?)\\s*(?:"|″|”|''|sec|s(?![a-z]))?)?)?`, lead = new RegExp(`([NSEW])\\s*${num}()`, 'iy'), trail = new RegExp(`()${num}\\s*([NSEW])?`, 'iy'), got: { v: number; h?: string }[] = []; const t = s.trim().replace(/−/g, '-'); let i = 0;
  while (i < t.length && got.length < 3) { const sep = /[\s,;/]*/y; sep.lastIndex = i; sep.exec(t); i = sep.lastIndex; if (i >= t.length) break; const part = /[NSEW]/i.test(t[i]) ? lead : trail; part.lastIndex = i; const m = part.exec(t); if (!m) return null; const v = Math.abs(+m[2]) + (m[3] ? +m[3] / 60 : 0) + (m[4] ? +m[4] / 3600 : 0); if (+(m[3] ?? 0) >= 60 || +(m[4] ?? 0) >= 60) return null; const h = (m[1] || m[5])?.toUpperCase(); got.push({ v: (h ? HEM[h] : 1) * (m[2].startsWith('-') ? -1 : 1) * v, h }); i = part.lastIndex; }
  if (got.length !== 2) return null; let [a, b] = got; if (a.h && /[EW]/.test(a.h)) [a, b] = [b, a]; if ((a.h && !/[NS]/.test(a.h)) || (b.h && !/[EW]/.test(b.h))) return null; return ok(a.v, b.v);
}
/** null means "not a position", so the caller can treat the text as a town instead. */
export function readPosition(text: string): LL | null {
  const s = text.trim().slice(0, 2000); if (!s) return null; if (/^(https?:|geo:|www\.|maps\.)/i.test(s)) return fromLink(s);
  const m = s.match(new RegExp(`^\\(?\\s*([-+−]?\\d{1,3}(?:\\.\\d+)?)\\s*°?\\s*([NS])?\\s*[,;\\s]\\s*([-+−]?\\d{1,3}(?:\\.\\d+)?)\\s*°?\\s*([EW])?\\s*\\)?$`, 'i'));
  if (m) { const n = (x: string) => +x.replace('−', '-'), lat = m[2] ? Math.abs(n(m[1])) * HEM[m[2].toUpperCase()] : n(m[1]), lon = m[4] ? Math.abs(n(m[3])) * HEM[m[4].toUpperCase()] : n(m[3]); return ok(lat, lon); }
  return /\d/.test(s) && /[°ºNSEW'′]/i.test(s) && !/[a-z]{4,}/i.test(s) ? fromAngles(s) : null;
}
/** Why some text could not be read, in words that say what to do next. */
export function positionHelp(text: string): string {
  if (/goo\.gl|maps\.app|apple\.co|maps\.apple\/p/i.test(text)) return 'That is a shortened link. Open it in a browser, then copy the full address from the address bar.';
  if (/^(https?:|www\.|maps\.)/i.test(text.trim())) return 'There is no position in that link. Drop a pin on the map first, then copy the address again.';
  if (/^\s*\d+[a-z]?\s+\S+.*\b(st|street|ave|avenue|rd|road|dr|drive|ln|lane|blvd|way|court|ct|place|pl|rue|calle|via)\b/i.test(text)) return 'Street addresses need an online lookup, which Hachure does not use. Find the address in any map, right-click it, and paste the coordinates here.';
  return 'No town by that name in the list. Try a larger town nearby, or paste coordinates such as 43.6655, -71.4085.';
}
