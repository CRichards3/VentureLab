import type { Design, Lead, LeadCustomer, Supplier } from './model';
import { demoLeads, demoSuppliers } from './suppliers';
import { makeLead, type MakeLead } from './leads';
/** Two ways to run: from the local server, which keeps requests in a file, or straight from the HTML file, which keeps them in this browser. */
export interface Backend { mode: 'local' | 'server'; supplier(slug: string): Promise<Supplier | null>; suppliers(): Promise<Supplier[]>; full(slug: string): Promise<Supplier | null>; saveSupplier(s: Supplier): Promise<void>; leads(slug: string): Promise<Lead[]>; send(s: Supplier, d: Design, c: LeadCustomer): Promise<MakeLead>; patch(l: Lead): Promise<void>; remove(l: Lead): Promise<void>; reset(): Promise<void> }
const KEY = 'postline.yards.v1';
interface Store { suppliers: Supplier[]; leads: Lead[] }
const fresh = (): Store => { const suppliers = demoSuppliers(); return { suppliers, leads: demoLeads(suppliers) }; };
let mem: Store | null = null;
function read(): Store { try { const r = localStorage.getItem(KEY); if (r) { const v = JSON.parse(r) as Store; if (Array.isArray(v.suppliers) && Array.isArray(v.leads)) return v; } } catch { /* unreadable or blocked: start fresh */ } return mem ?? (mem = fresh()); }
function write(s: Store) { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { throw new Error('This browser is not letting the page save. Free up space or turn off private browsing.'); } }
const local: Backend = {
  mode: 'local',
  suppliers: async () => read().suppliers, supplier: async slug => read().suppliers.find(s => s.slug === slug) ?? null, full: async slug => read().suppliers.find(s => s.slug === slug) ?? null,
  saveSupplier: async s => { const st = read(); write({ ...st, suppliers: st.suppliers.some(x => x.slug === s.slug) ? st.suppliers.map(x => (x.slug === s.slug ? s : x)) : [...st.suppliers, s] }); },
  leads: async slug => read().leads.filter(l => l.slug === slug).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  send: async (s, d, c) => { const st = read(), full = st.suppliers.find(x => x.slug === s.slug) ?? s, r = makeLead(full, d, c, st.leads.map(l => l.ref)); if (r.ok) write({ ...st, leads: [r.lead, ...st.leads] }); return r; },
  patch: async l => { const st = read(); write({ ...st, leads: st.leads.map(x => (x.id === l.id ? l : x)) }); },
  remove: async l => { const st = read(); write({ ...st, leads: st.leads.filter(x => x.id !== l.id) }); },
  reset: async () => write(fresh()),
};
async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch('/api/' + path, { method, ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
  if (!r.ok && r.status !== 422) throw new Error((await r.json().catch(() => null) as { error?: string } | null)?.error ?? `The server answered ${r.status}.`);
  return await r.json() as T;
}
const server: Backend = {
  mode: 'server',
  suppliers: () => api('suppliers'), supplier: slug => api(`suppliers/${slug}`), full: slug => api(`admin/suppliers/${slug}`),
  saveSupplier: async s => { await api(`admin/suppliers/${s.slug}`, 'PUT', s); }, leads: slug => api(`admin/leads?slug=${slug}`),
  send: (s, d, c) => api(`leads/${s.slug}`, 'POST', { design: d, customer: c }), patch: async l => { await api(`admin/leads/${l.id}`, 'PUT', { status: l.status, staffNote: l.staffNote }); },
  remove: async l => { await api(`admin/leads/${l.id}`, 'DELETE'); }, reset: async () => { await api('admin/reset', 'POST', {}); },
};
/** The server adds this marker to the page it serves, so the file on its own never makes a network call. */
export const backend: Backend = typeof document !== 'undefined' && document.querySelector('meta[name="postline-server"]') ? server : local;
export const blankSupplier = (slug: string, name: string): Supplier => { const b = demoSuppliers()[0]!; return { ...b, slug, sample: false, place: '', brand: { ...b.brand, name, tagline: '', logo: null }, branches: [{ id: 'main', name: 'Main yard', address: '', phone: '' }], phone: '', email: '', hours: '', settings: { ...b.settings, notifyEmail: '', intro: 'Plan your fence and send us the list.' } }; };
