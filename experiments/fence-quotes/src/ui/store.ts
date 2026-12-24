import type { Job } from '../engine/types';
import { freshDefaults, sampleJobs, type Defaults } from '../engine/jobs';
import { defaultBook, defaultRates } from '../engine/book';
const KEY = 'postline.v1';
export interface Saved { jobs: Job[]; defaults: Defaults }
export type SaveState = 'saved' | 'saving' | 'full' | 'blocked';
export function load(): { data: Saved; recovered: boolean } {
  const fresh = (): Saved => { const defaults = freshDefaults(); return { defaults, jobs: sampleJobs(defaults) }; };
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return { data: fresh(), recovered: false };
    const v = JSON.parse(raw) as Partial<Saved>; if (!Array.isArray(v.jobs) || !v.defaults) throw new Error('shape');
    const f = freshDefaults(), d = v.defaults;
    return { data: { jobs: v.jobs, defaults: { ...f, ...d, book: { ...defaultBook(), ...d.book }, rates: { ...defaultRates(), ...d.rates } } }, recovered: false };
  } catch { try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(KEY + '.unreadable', raw); } catch { /* storage blocked */ } return { data: fresh(), recovered: true }; }
}
export function save(s: Saved): SaveState {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return 'saved'; }
  catch (e) { return e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22) ? 'full' : 'blocked'; }
}
export function download(name: string, blob: Blob) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
export const fileName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'job';
export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); return ok;
  }
}
