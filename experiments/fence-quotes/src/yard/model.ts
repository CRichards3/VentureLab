import type { FenceSpec, Site } from '../engine/types';

/** One row of a yard's own price list. `role` tells the engine what the item is for; the SKU, name and price are the yard's. */
export interface CatalogItem { sku: string; role: string; line?: string | undefined; name: string; unit: string; group: string; cents: number; inStock: boolean }
export interface Look { face: string; post: string; cap?: string }
/** A fence the yard offers. `line` picks a colour or brand variant from the catalogue when one role has several SKUs. */
export interface YardStyle { id: string; name: string; blurb: string; systemId: string; heights: number[]; line?: string; look: Look; spec: Partial<FenceSpec>; enabled: boolean }
export interface Branch { id: string; name: string; address: string; phone: string }
export type HeadFont = 'slab' | 'grotesk' | 'condensed' | 'plain';
export interface Brand { name: string; tagline: string; logo: string | null; primary: string; accent: string; font: HeadFont; corners: 'square' | 'soft' | 'round' }
export interface YardSettings {
  priceMode: 'exact' | 'range' | 'hidden'; rangePct: number; taxPct: number; showTax: boolean;
  delivery: boolean; deliveryCents: number; deliveryFreeOverCents: number;
  frostDepthIn: number; intro: string; promise: string; notifyEmail: string;
}
export interface Supplier { v: 1; slug: string; sample: boolean; place: string; brand: Brand; branches: Branch[]; phone: string; email: string; hours: string; settings: YardSettings; styles: YardStyle[]; catalog: CatalogItem[] }

export interface House { x: number; y: number; w: number; h: number }
export interface Design { v: 1; styleId: string; heightFt: number; site: Site; house: House | null; pool: boolean; /** open, coastal or hilltop ground */ windy?: boolean; /** on or close to a retaining wall */ wall?: boolean; leaveOut: string[]; name: string }

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
export const LEAD_STATUS: [LeadStatus, string][] = [['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']];
export interface LeadCustomer { name: string; email: string; phone: string; zip: string; role: 'homeowner' | 'contractor'; when: string; receive: 'pickup' | 'delivery' | 'unsure'; installer: 'self' | 'have' | 'need' | ''; branchId: string; notes: string }
export interface LeadLine { sku: string; name: string; unit: string; qty: number; cents: number | null; group: string }
export interface Lead { id: string; ref: string; slug: string; sample: boolean; createdAt: string; status: LeadStatus; customer: LeadCustomer; design: Design; styleName: string; feet: number; gates: number; lines: LeadLine[]; subtotalCents: number; staffNote: string }

export const WHEN = ['As soon as I can', 'In the next month', 'In 1 to 3 months', 'Just planning'];
/** What is wrong with a request form, by field. Used by the page and again by the server. */
export function checkCustomer(c: Partial<LeadCustomer>): Partial<Record<keyof LeadCustomer, string>> {
  const e: Partial<Record<keyof LeadCustomer, string>> = {}, email = (c.email ?? '').trim(), digits = (c.phone ?? '').replace(/\D/g, '');
  if (!(c.name ?? '').trim()) e.name = 'Add your name so the yard knows who to ask for.';
  if (!email && !digits) e.email = 'Add an email address or a phone number.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = 'That email address looks incomplete.';
  if (digits && digits.length < 10) e.phone = 'A US phone number has 10 digits.';
  if (c.zip && !/^\d{5}(-\d{4})?$/.test(c.zip.trim())) e.zip = 'A ZIP code has 5 digits.';
  return e;
}
export const emptyCustomer = (): LeadCustomer => ({ name: '', email: '', phone: '', zip: '', role: 'homeowner', when: WHEN[1]!, receive: 'unsure', installer: '', branchId: '', notes: '' });
