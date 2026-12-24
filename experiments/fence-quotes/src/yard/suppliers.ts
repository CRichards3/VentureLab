import type { Design, House, Lead, LeadCustomer, LeadStatus, Supplier, YardSettings, YardStyle } from './model';
import { emptyCustomer } from './model';
import { sampleCatalog } from './catalog';
import { estimate, heightFor, leadLines, styleOf } from './estimate';
import { emptySite, runFrom } from '../engine/jobs';
import type { Gate, Run, Site } from '../engine/types';

/** The three yards below are invented. Names, addresses, prices, SKUs and people are samples. */
const svg = (s: string) => 'data:image/svg+xml,' + encodeURIComponent(s);
const LOGO = {
  tamsin: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="#f2b33d"/><path d="M12 45c7-6 13-6 20 0s13 6 20 0" fill="none" stroke="#1d4532" stroke-width="5" stroke-linecap="round"/><path d="M32 8 45 34H19z" fill="#1d4532"/><path d="M29 32h6v7h-6z" fill="#1d4532"/></svg>`),
  salt: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#fff"/><g fill="none" stroke="#0e3b52" stroke-width="5" stroke-linecap="round"><path d="M32 52V14"/><path d="M22 52c0-14-3-22-9-28"/><path d="M42 52c0-14 3-22 9-28"/></g><path d="M8 53h48" stroke="#ff7a59" stroke-width="6" stroke-linecap="round"/></svg>`),
  wells: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f6b21b"/><path d="M8 8h13v48H8zM43 8h13v48H43z" fill="#26211e"/><path d="M21 20 43 44M43 20 21 44" stroke="#26211e" stroke-width="5"/></svg>`),
};
const base: YardSettings = { priceMode: 'exact', rangePct: 10, taxPct: 0, showTax: false, delivery: true, deliveryCents: 8900, deliveryFreeOverCents: 0, frostDepthIn: 0, intro: '', promise: 'We answer within one business day.', notifyEmail: 'fence-desk@example.com' };
const st = (id: string, systemId: string, name: string, blurb: string, heights: number[], face: string, post: string, more: Partial<YardStyle> = {}): YardStyle => ({ id, systemId, name, blurb, heights, look: { face, post }, spec: {}, enabled: true, ...more });
const pad = (n: number, w: number) => String(n).padStart(w, '0');

/** Deep frost holes are dug narrower, and the yard sells the bigger bag for them. */
const DEEP: Partial<YardStyle> = { spec: { holeDiaIn: 10, gateHoleDiaIn: 14, bagLb: 80 } };
const tamsin: Supplier = {
  v: 1, slug: 'tamsin-creek', sample: true, place: 'Fictional lumber yard, cold-winter town',
  brand: { name: 'Tamsin Creek Lumber', tagline: 'Fence, deck and framing lumber', logo: LOGO.tamsin, primary: '#1d4532', accent: '#f2b33d', font: 'slab', corners: 'soft' },
  branches: [{ id: 'main', name: 'Main yard', address: '40 Mill Lane, Sampletown', phone: '(555) 010-0110' }],
  phone: '(555) 010-0110', email: 'fence@example.com', hours: 'Mon to Fri 7 to 5, Sat 8 to 12',
  settings: { ...base, frostDepthIn: 42, taxPct: 6, showTax: true, deliveryCents: 7500, deliveryFreeOverCents: 250000, intro: 'Plan your fence, see every board and bag, and send it to our counter.' },
  styles: [
    st('pine-privacy', 'wood-pine', 'Pine privacy', 'Treated boards, butted tight', [4, 6, 8], '#b98d58', '#a17843', DEEP),
    st('cedar-privacy', 'wood-cedar', 'Cedar privacy', 'Naturally rot-resistant boards', [4, 6, 8], '#c27a49', '#9c7a4d', DEEP),
    st('cedar-bob', 'wood-bob', 'Cedar board-on-board', 'Overlapped, so no gaps open up', [6, 8], '#b56a3c', '#8f6b42', DEEP),
    st('panels', 'wood-panel', 'Ready-made panels', '8 ft dog-ear panels, quick to fit', [4, 6], '#ad8a5c', '#a17843', DEEP),
    st('picket', 'wood-picket', 'Spaced picket', 'See through it, wind through it', [4], '#d9c19a', '#c0a478', DEEP),
    st('split-rail', 'split-rail', 'Split rail', 'Marks the edge of a big yard', [3, 4], '#9b8a6f', '#8a7a60'),
  ],
  catalog: sampleCatalog({ groups: ['Wood posts', 'Wood rails and boards', 'Fasteners', 'Concrete and base', 'Gate parts', 'Wood panels', 'Split rail'], factor: 1.04, sku: (r, i) => `TC-${r.startsWith('post') ? 'P' : r.startsWith('picket') ? 'B' : r.startsWith('conc') || r === 'gravel' ? 'M' : 'F'}${pad(110 + i * 7, 4)}` }),
};
const saltgrass: Supplier = {
  v: 1, slug: 'saltgrass', sample: true, place: 'Fictional fence distributor, coastal, four branches',
  brand: { name: 'Saltgrass Fence Supply', tagline: 'Vinyl, aluminum and chain link, to the trade and to you', logo: LOGO.salt, primary: '#0e3b52', accent: '#ff7a59', font: 'grotesk', corners: 'round' },
  branches: [{ id: 'harbor', name: 'Harbor Road', address: '1800 Harbor Rd, Sampleport', phone: '(555) 010-0120' }, { id: 'north', name: 'Northside', address: '55 Depot St, North Sampleport', phone: '(555) 010-0121' }, { id: 'inlet', name: 'Inlet', address: '7 Causeway Dr, Sample Inlet', phone: '(555) 010-0122' }, { id: 'pines', name: 'Pines', address: '310 Pine Hwy, Samplepines', phone: '(555) 010-0123' }],
  phone: '(555) 010-0120', email: 'quotes@example.com', hours: 'Mon to Fri 6:30 to 4:30',
  settings: { ...base, priceMode: 'range', rangePct: 8, deliveryCents: 9500, intro: 'Draw your yard and get a full parts list from our stock in a few minutes.' },
  styles: [
    st('vinyl-white', 'vinyl-privacy', 'White vinyl privacy', 'Tongue-and-groove, no painting', [4, 5, 6], '#f3f5f4', '#ffffff'),
    st('vinyl-tan', 'vinyl-privacy', 'Tan vinyl privacy', 'The same panels in a warm tan', [6], '#d8c6a6', '#e2d3b6', { line: 'Tan' }),
    st('alum-black', 'alum-flat', 'Black aluminum', 'Rust-free, good near salt air', [4, 5, 6], '#23282a', '#1b1f21'),
    st('alum-bronze', 'alum-flat', 'Bronze aluminum', 'The same panels in dark bronze', [4, 5], '#4a3a2c', '#3f3125', { line: 'Bronze' }),
    st('cl-black', 'cl-black', 'Black chain link', 'Disappears against planting', [4, 5, 6], '#2b3032', '#202426'),
  ],
  catalog: sampleCatalog({ groups: ['Vinyl', 'Aluminum', 'Chain link', 'Concrete and base', 'Gate parts'], factor: 0.97, skip: /^(gate-frame|conc-50|cl-fabric-galv)/, sku: r => 'SG-' + r.replace(/^gl-/, 'GATE-').toUpperCase(), rename: (n, r) => (/^(vy|gl-vy)/.test(r) ? `${n}, white` : /^(al-(line|end|corner|gate|panel)|gl-al)/.test(r) ? `${n}, black` : n), lines: [{ line: 'Tan', match: /^(vy-(line|end|corner|blank|panel)|gl-vy|vy-cap)/, tag: 'TAN', up: 1.12 }, { line: 'Bronze', match: /^(al-(line|end|corner|gate|panel)|gl-al)/, tag: 'BRZ', up: 1.08 }] }).map(c => (c.line ? { ...c, name: c.name.replace(/, (white|black), (Tan|Bronze)$/, (_, __, l: string) => `, ${l.toLowerCase()}`) } : c)),
};
const wells: Supplier = {
  v: 1, slug: 'two-wells', sample: true, place: 'Fictional fence and wire yard, high desert',
  brand: { name: 'Two Wells Fence & Wire', tagline: 'Chain link, ranch rail and gates since the first post went in', logo: LOGO.wells, primary: '#26211e', accent: '#f6b21b', font: 'condensed', corners: 'square' },
  branches: [{ id: 'yard', name: 'The yard', address: '9 Pump House Rd, Two Wells', phone: '(555) 010-0130' }],
  phone: '(555) 010-0130', email: 'counter@example.com', hours: 'Mon to Sat 7 to 4',
  settings: { ...base, priceMode: 'hidden', delivery: true, deliveryCents: 12500, frostDepthIn: 24, intro: 'Lay out the job, send us the list, and we will text back your price.', promise: 'We price every list by hand, usually the same day.' },
  styles: [
    st('cl-galv', 'cl-galv', 'Galvanized chain link', 'The workhorse', [4, 5, 6, 8], '#aeb7bb', '#9aa4a8'),
    st('cl-black', 'cl-black', 'Black chain link', 'Coated mesh, posts and rail', [4, 5, 6], '#2b3032', '#202426'),
    st('ranch', 'split-rail', 'Split rail', 'Two or three rails', [3, 4], '#a18866', '#8d7657'),
    st('cedar', 'wood-cedar', 'Cedar privacy', 'Tight cedar boards', [6, 8], '#bd7747', '#98754a'),
  ],
  catalog: sampleCatalog({ groups: ['Chain link', 'Split rail', 'Concrete and base', 'Gate parts', 'Wood posts', 'Wood rails and boards', 'Fasteners'], skip: /^(picket-pine|gate-hinges-x)/, factor: 1, sku: (_, i) => String(10400 + i * 3) }),
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export const demoSuppliers = (): Supplier[] => clone([tamsin, saltgrass, wells]);

// ---------- starting shapes ----------
export type ShapeId = 'back' | 'straight' | 'corner' | 'around';
export const SHAPES: { id: ShapeId; name: string; hint: string }[] = [{ id: 'back', name: 'Back yard', hint: 'House on one side' }, { id: 'around', name: 'All the way round', hint: 'A closed box' }, { id: 'corner', name: 'One corner', hint: 'Two sides' }, { id: 'straight', name: 'Straight line', hint: 'One side' }];
const g = (seg: string, offset: number, opening: number, kind: Gate['kind'] = 'walk'): Gate => ({ id: 'g' + seg + offset, segmentId: seg, offset, opening, kind });
const tag = (r: Run, p: string): Run => ({ ...r, id: p, segments: r.segments.map((s, i) => ({ ...s, id: p + i })) });
export function shape(id: ShapeId): { site: Site; house: House | null } {
  const S = (runs: Run[], gates: Gate[]): Site => ({ ...emptySite(), runs, gates });
  if (id === 'straight') return { site: S([tag(runFrom([{ len: 80 }]), 'a')], []), house: null };
  if (id === 'corner') return { site: S([tag(runFrom([{ len: 60 }, { len: 40, turn: 90 }]), 'a')], [g('a0', 28, 4)]), house: null };
  if (id === 'around') { const r = tag(runFrom([{ len: 70 }, { len: 50, turn: 90 }, { len: 70, turn: 90 }]), 'a'); return { site: S([{ ...r, closed: true, segments: [...r.segments, { id: 'a3', slopePct: 0, grade: 'rack', tearOut: 'none' }] }], [g('a2', 30, 4)]), house: null }; }
  // Back yard: a short return from each side of the house, then three sides.
  const r = tag(runFrom([{ len: 10 }, { len: 45, turn: 90 }, { len: 64, turn: 90 }, { len: 45, turn: 90 }, { len: 10, turn: 90 }], { x: 54, y: 0 }), 'a');
  return { site: S([r], [g('a0', 3, 4)]), house: { x: 10, y: -24, w: 44, h: 30 } };
}
export function freshDesign(s: Supplier): Design { const f = s.styles.find(x => x.enabled) ?? s.styles[0]!; return { v: 1, styleId: f.id, heightFt: heightFor(f, 6), ...shape('back'), pool: false, leaveOut: [], name: '' }; }

/** Requests already in the inbox when a demo opens. All invented. */
export function demoLeads(suppliers: Supplier[]): Lead[] {
  const out: Lead[] = [];
  const add = (slug: string, n: number, days: number, status: LeadStatus, styleId: string, h: number, sh: ShapeId, scale: number, c: Partial<LeadCustomer>, staffNote = '') => {
    const s = suppliers.find(x => x.slug === slug); if (!s) return;
    const b = shape(sh), k = (v: number) => Math.round(v * scale), d: Design = { v: 1, styleId, heightFt: h, pool: false, leaveOut: [], name: '', house: b.house && { x: k(b.house.x), y: k(b.house.y), w: k(b.house.w), h: k(b.house.h) }, site: { ...b.site, runs: b.site.runs.map(r => ({ ...r, points: r.points.map(p => ({ x: k(p.x), y: k(p.y) })) })), gates: b.site.gates } };
    const e = estimate(s, d);
    out.push({ id: `sample-${slug}-${n}`, ref: `${refPrefix(s)}-${1000 + n}`, slug, sample: true, createdAt: new Date(Date.now() - days * 864e5).toISOString(), status, customer: { ...emptyCustomer(), branchId: s.branches[0]!.id, ...c }, design: d, styleName: `${styleOf(s, styleId).name}, ${e.spec.heightFt} ft`, feet: e.feet, gates: e.layout.gates.length, lines: leadLines(e), subtotalCents: e.subtotal, staffNote });
  };
  add('tamsin-creek', 4, 0.1, 'new', 'cedar-privacy', 6, 'back', 1.1, { name: 'Ines Sample', email: 'ines@example.com', phone: '555-010-0151', zip: '00000', when: 'In the next month', receive: 'delivery', installer: 'self', notes: 'Can you match the cedar on my neighbor\'s side?' });
  add('tamsin-creek', 3, 1.2, 'contacted', 'panels', 6, 'corner', 1.5, { name: 'Theo Sample', email: 'theo@example.com', zip: '00000', receive: 'pickup', installer: 'self', when: 'As soon as I can' }, 'Left a voicemail. Wants to borrow the auger.');
  add('tamsin-creek', 2, 6, 'quoted', 'cedar-bob', 6, 'back', 1.35, { name: 'Marta Sample (Sample Fencing)', phone: '555-010-0152', role: 'contractor', receive: 'delivery', when: 'In 1 to 3 months', installer: 'have' }, 'Trade price sent.');
  add('saltgrass', 3, 0.3, 'new', 'vinyl-white', 6, 'back', 1.2, { name: 'Dev Sample', email: 'dev@example.com', phone: '555-010-0161', zip: '00000', receive: 'delivery', installer: 'need', branchId: 'north', notes: 'Looking for someone to install it too.' });
  add('saltgrass', 2, 2, 'new', 'alum-black', 4, 'around', 1, { name: 'Paz Sample', email: 'paz@example.com', role: 'homeowner', receive: 'unsure', installer: 'self', branchId: 'inlet' });
  add('saltgrass', 1, 9, 'won', 'cl-black', 5, 'around', 1.6, { name: 'Coastline Sample Fence', phone: '555-010-0163', role: 'contractor', receive: 'pickup', installer: 'have' }, 'Picked up Tuesday.');
  add('two-wells', 2, 0.5, 'new', 'cl-galv', 6, 'straight', 3, { name: 'Ranch Hand Sample', phone: '555-010-0171', role: 'contractor', receive: 'delivery', when: 'As soon as I can', installer: 'have' });
  add('two-wells', 1, 4, 'quoted', 'ranch', 4, 'back', 2.4, { name: 'Lou Sample', email: 'lou@example.com', receive: 'delivery', installer: 'self', when: 'Just planning' });
  return out;
}
export const refPrefix = (s: Supplier) => s.brand.name.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]!.toUpperCase()).join('').slice(0, 3) || 'PL';
