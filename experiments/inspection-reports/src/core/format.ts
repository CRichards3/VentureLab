import type { Inspection, Stamp } from './types';
import { TYPE_LABEL } from './labels';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n: number) => String(n).padStart(2, '0');

/** "2026-03-03" -> "3 Mar 2026". Month is always a word so US and UK readers agree. */
export function fmtDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

export function fmtOffset(min: number): string {
  if (min === 0) return 'UTC';
  const a = Math.abs(min);
  return `UTC${min < 0 ? '\u2212' : '+'}${Math.floor(a / 60)}${a % 60 ? ':' + p2(a % 60) : ''}`;
}

export function fmtStamp(s: Stamp, zone = true): string {
  const d = new Date(Date.parse(s.utc) + s.offsetMin * 60000);
  const t = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
  return zone ? `${t} ${fmtOffset(s.offsetMin)}` : t;
}

export function fmtCameraTime(t: string): string {
  return `${fmtDate(t)}, ${t.slice(11, 16)}`;
}

export function stampNow(now = new Date()): Stamp {
  return { utc: now.toISOString(), offsetMin: -now.getTimezoneOffset() };
}

export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
}

export const shortHash = (h: string) => h.slice(0, 12);
export const groupHash = (h: string) => (h.match(/.{1,8}/g) ?? []).join(' ');

/** Label for an inspection inside a pair. Adds the type when both share a date. */
export function pairLabels(a: Inspection, b: Inspection): [string, string] {
  const da = fmtDate(a.date), db = fmtDate(b.date);
  if (da !== db) return [da, db];
  if (a.type !== b.type) return [`${da} (${TYPE_LABEL[a.type].toLowerCase()})`, `${db} (${TYPE_LABEL[b.type].toLowerCase()})`];
  return [`${da} (first record)`, `${db} (second record)`];
}

export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
