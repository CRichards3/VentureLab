import type { Design, Lead, LeadCustomer, Supplier } from './model';
import { checkCustomer, emptyCustomer } from './model';
import { estimate } from './estimate';
import { cleanDesign } from './share';
import { refPrefix } from './suppliers';
import { fmtFt, money } from '../engine/units';

const text = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
/** Turns whatever arrived into a clean customer record, keeping only the fields we know. */
export function cleanCustomer(c: any): LeadCustomer {
  const e = emptyCustomer(), pick = <T extends string>(v: unknown, ok: readonly T[], d: T) => (ok.includes(v as T) ? (v as T) : d);
  return { name: text(c?.name, 120), email: text(c?.email, 160).replace(/[\r\n]/g, ''), phone: text(c?.phone, 40), zip: text(c?.zip, 12), role: pick(c?.role, ['homeowner', 'contractor'], e.role), when: text(c?.when, 60) || e.when, receive: pick(c?.receive, ['pickup', 'delivery', 'unsure'], e.receive), installer: pick(c?.installer, ['self', 'have', 'need', ''], ''), branchId: text(c?.branchId, 40), notes: text(c?.notes, 2000) };
}
export type MakeLead = { ok: true; lead: Lead } | { ok: false; error: string; fields?: Record<string, string> };
/** Quantities and prices are worked out again here from the yard's own catalogue. Figures sent by the page are never trusted. */
export function makeLead(s: Supplier, rawDesign: unknown, rawCustomer: unknown, existing: string[], now = new Date(), rand = Math.random): MakeLead {
  const design = cleanDesign(rawDesign); if (!design) return { ok: false, error: 'The plan could not be read.' };
  const customer = cleanCustomer(rawCustomer), fields = checkCustomer(customer); if (Object.keys(fields).length) return { ok: false, error: 'Some details need fixing.', fields };
  if (!s.branches.some(b => b.id === customer.branchId)) customer.branchId = s.branches[0]?.id ?? '';
  const e = estimate(s, design); if (!e.lines.length) return { ok: false, error: 'There is no fence on the plan yet.' };
  const used = new Set(existing); let ref = ''; do ref = `${refPrefix(s)}-${1000 + Math.floor(rand() * 9000)}`; while (used.has(ref) && used.size < 8900);
  return { ok: true, lead: { id: `${now.getTime().toString(36)}${Math.floor(rand() * 1e9).toString(36)}`, ref, slug: s.slug, sample: false, createdAt: now.toISOString(), status: 'new', customer, design: { ...design, styleId: e.style.id, heightFt: e.spec.heightFt }, styleName: `${e.style.name}, ${e.spec.heightFt} ft`, feet: e.feet, gates: e.layout.gates.length, lines: e.lines.filter(l => !l.leftOut).map(l => ({ sku: l.sku, name: l.name, unit: l.unit, qty: l.qty, cents: l.cents, group: l.group })), subtotalCents: e.subtotal, staffNote: '' } };
}
/** What a visitor's browser may see. Private settings are removed, and prices too when the yard hides them. */
export function publicSupplier(s: Supplier): Supplier {
  const hide = s.settings.priceMode === 'hidden';
  return { ...s, settings: { ...s.settings, notifyEmail: '' }, catalog: hide ? s.catalog.map(c => ({ ...c, cents: 0 })) : s.catalog };
}
export const WORDS = { receive: { pickup: 'Pick up at the yard', delivery: 'Delivery', unsure: 'Not sure yet' }, installer: { self: 'Installing it themselves', have: 'Has an installer', need: 'Looking for an installer', '': 'Not said' }, role: { homeowner: 'Homeowner', contractor: 'Contractor' } } as const;
/** Plain-text message for the yard's inbox. It is saved as a draft file; nothing in this product sends mail. */
export function leadEmail(s: Supplier, l: Lead): { to: string; subject: string; body: string } {
  const c = l.customer, b = s.branches.find(x => x.id === c.branchId);
  return { to: s.settings.notifyEmail, subject: `${l.ref}: ${Math.round(l.feet)} ft of ${l.styleName}, ${c.name}`, body: [`New request ${l.ref}`, '', `${c.name} (${WORDS.role[c.role]})`, ...[c.phone, c.email, c.zip ? `ZIP ${c.zip}` : ''].filter(Boolean), '', `Fence: ${l.styleName}, ${fmtFt(l.feet)}, ${l.gates} gate${l.gates === 1 ? '' : 's'}`, `When: ${c.when}`, `Getting it: ${WORDS.receive[c.receive]}${b ? `, ${b.name}` : ''}`, `Installing: ${WORDS.installer[c.installer]}`, ...(c.notes ? [`Notes: ${c.notes}`] : []), '', 'Parts list', ...l.lines.map(x => `${String(x.qty).padStart(6)} ${x.unit.padEnd(5)} ${x.sku.padEnd(16)} ${x.name}`), '', `Materials at list price: ${money(l.subtotalCents)}`, 'Quantities come from the customer\'s own measurements. Check them before you quote.'].join('\n') };
}
export function replyDraft(s: Supplier, l: Lead): { subject: string; body: string } {
  const first = l.customer.name.split(/\s+/)[0] ?? '', b = s.branches.find(x => x.id === l.customer.branchId) ?? s.branches[0];
  return { subject: `Your fence list from ${s.brand.name} (${l.ref})`, body: `Hi ${first},\n\nThanks for sending your plan: ${Math.round(l.feet)} ft of ${l.styleName}${l.gates ? ` with ${l.gates} gate${l.gates > 1 ? 's' : ''}` : ''}.\n\nThe materials come to [your price]. ${l.customer.receive === 'delivery' ? 'We can deliver on [day].' : 'It will be ready to pick up on [day].'}\n\nBefore we pull the order, please check two things: the length of each side, and which way each gate should swing.\n\nCall us at ${b?.phone || s.phone} or reply here with any changes.\n\n${s.brand.name}\n${b?.address ?? ''}` };
}
export type { Design };
