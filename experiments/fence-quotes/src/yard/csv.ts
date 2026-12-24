import type { CatalogItem, Lead } from './model';
import { ROLES } from './catalog';
/** RFC 4180 reader: quotes, doubled quotes, commas and line breaks inside fields, CRLF, and a byte-order mark. */
export function parseCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, ''), rows: string[][] = []; let row: string[] = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === ',' || c === '\t') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
    else f += c;
  }
  row.push(f); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
/** Text that a spreadsheet would run as a formula gets a leading apostrophe. */
export const cell = (v: string | number) => { let s = String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows: (string | number)[][]) => '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';

const HEAD = ['sku', 'name', 'unit', 'price', 'role', 'line', 'in_stock'];
export const catalogCsv = (c: CatalogItem[]) => toCsv([HEAD, ...c.map(i => [i.sku, i.name, i.unit, (i.cents / 100).toFixed(2), i.role, i.line ?? '', i.inStock ? 'yes' : 'no'])]);
export interface ImportResult { items: CatalogItem[]; changed: number; added: number; problems: string[] }
/** Rows match on role and line, or on SKU when the role is left out, so an ERP export with only SKU and price works for updates. */
export function importCatalog(current: CatalogItem[], text: string): ImportResult {
  const rows = parseCsv(text), problems: string[] = [], items = current.map(i => ({ ...i })); let changed = 0, added = 0;
  if (rows.length < 2) return { items, changed, added, problems: ['The file has no rows under its heading.'] };
  const norm = (h: string) => h.trim().toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), alias: Record<string, string> = { item: 'sku', item_number: 'sku', item_no: 'sku', part: 'sku', product_code: 'sku', description: 'name', item_description: 'name', product: 'name', retail: 'price', unit_price: 'price', sell_price: 'price', list_price: 'price', uom: 'unit', stock: 'in_stock' };
  const head = rows[0]!.map(h => alias[norm(h)] ?? norm(h)), at = (n: string) => head.indexOf(n);
  if (at('sku') < 0 || at('price') < 0) return { items, changed, added, problems: ['The first row needs at least a "sku" and a "price" column.'] };
  rows.slice(1).forEach((r, k) => {
    const g = (n: string) => (at(n) < 0 ? '' : (r[at(n)] ?? '').trim().replace(/^'(?=[=+\-@])/, '')), sku = g('sku'), raw = g('price').replace(/[$,\s]/g, ''), role = g('role'), line = g('line') || undefined, n = k + 2;
    if (!sku) { problems.push(`Row ${n}: no SKU.`); return; }
    if (!/^\d+(\.\d+)?$/.test(raw)) { problems.push(`Row ${n}: "${g('price')}" is not a price.`); return; }
    if (role && !ROLES[role]) { problems.push(`Row ${n}: "${role}" is not a role this tool knows.`); return; }
    const cents = Math.round(parseFloat(raw) * 100), stock = at('in_stock') < 0 ? undefined : !/^(no|n|0|false|out)$/i.test(g('in_stock'));
    const hit = role ? items.find(i => i.role === role && i.line === line) : items.find(i => i.sku === sku);
    if (hit) { const before = JSON.stringify(hit); Object.assign(hit, { sku, cents }, g('name') ? { name: g('name') } : {}, g('unit') ? { unit: g('unit') } : {}, stock === undefined ? {} : { inStock: stock }); if (JSON.stringify(hit) !== before) changed++; }
    else if (role) { items.push({ sku, role, line, name: g('name') || ROLES[role]!.name, unit: g('unit') || ROLES[role]!.unit, group: ROLES[role]!.group, cents, inStock: stock ?? true }); added++; }
    else problems.push(`Row ${n}: SKU ${sku} is not in the catalogue yet. Add a role to say what it is for.`);
  });
  return { items, changed, added, problems };
}
export const bomCsv = (o: { yard: string; ref: string; lines: { sku: string; name: string; qty: number; unit: string; cents: number | null; group: string }[]; prices: boolean }) =>
  toCsv([['group', 'sku', 'item', 'qty', 'unit', ...(o.prices ? ['unit_price', 'line_total'] : [])], ...o.lines.map(l => [l.group, l.sku, l.name, l.qty, l.unit, ...(o.prices ? [l.cents === null ? '' : (l.cents / 100).toFixed(2), l.cents === null ? '' : ((l.cents * l.qty) / 100).toFixed(2)] : [])])]);
export const leadsCsv = (ls: Lead[]) => toCsv([['ref', 'received', 'status', 'name', 'email', 'phone', 'zip', 'customer_type', 'when', 'fence', 'feet', 'gates', 'materials_total', 'notes'], ...ls.map(l => [l.ref, l.createdAt, l.status, l.customer.name, l.customer.email, l.customer.phone, l.customer.zip, l.customer.role, l.customer.when, l.styleName, Math.round(l.feet), l.gates, (l.subtotalCents / 100).toFixed(2), l.customer.notes])]);
