import { defaultBook } from '../engine/book';
import { LEAF_WIDTHS } from '../engine/takeoff';
import type { CatalogItem } from './model';

/** SAMPLE prices for the roles that only supply yards need. Round numbers for the demos, not quotes from any supplier. */
type Row = [role: string, group: string, name: string, unit: string, dollars: number];
const vinylPost: Row[] = ([['line', 'line, routed two sides'], ['end', 'end, routed one side'], ['corner', 'corner, routed at 90°'], ['blank', 'blank']] as const).flatMap(([t, n]) => [[6, 27], [7, 31], [8, 36], [9, 41], [10, 47], [12, 58]].map(([ft, d]) => [`vy-${t}-${ft}`, 'Vinyl', `5x5 vinyl post, ${n}, ${ft} ft`, 'each', d!] as Row));
const alumPost: Row[] = ([['line', 'line', 0], ['end', 'end', 1], ['corner', 'corner', 2], ['gate', 'gate, heavy wall', 27]] as const).flatMap(([t, n, x]) => [[6, 24], [7, 28], [8, 33], [9, 39], [10, 45]].map(([ft, d]) => [`al-${t}-${ft}`, 'Aluminum', `2 in aluminum post, ${n}, ${ft} ft`, 'each', d! + x] as Row));
const leaf = (fam: string, group: string, name: string, heights: number[], base: number, perFt: number, perH: number): Row[] => heights.flatMap(h => LEAF_WIDTHS.map(w => [`gl-${fam}-${h}-${w}`, group, `${name}, ${h} ft high, for a ${w} ft opening`, 'each', Math.round(base + perFt * w + perH * h)] as Row));
const extra: Row[] = [
  ...[7, 9].flatMap(ft => ([['line', 'Line post 1-7/8 in', 2.4], ['term', 'Terminal post 2-3/8 in', 3.5], ['gate', 'Gate post 2-7/8 in', 5]] as const).map(([t, n, per]) => [`cl-${t}-${ft}`, 'Chain link', `${n}, ${ft} ft`, 'each', Math.round(per * ft)] as Row)),
  ['cl-brace', 'Chain link', 'Brace rail and truss rod set', 'set', 24], ['gate-hinges-self', 'Gate parts', 'Self-closing hinge pair, for pool gates', 'pair', 46], ['gate-latch-pool', 'Gate parts', 'Self-latching pool gate latch, top pull', 'each', 72],
  ...vinylPost, ...alumPost,
  ['al-panel-4', 'Aluminum', 'Aluminum panel, 3 rail, 4 ft x 6 ft', 'each', 74], ['al-panel-5', 'Aluminum', 'Aluminum panel, 4 rail, 5 ft x 6 ft', 'each', 92], ['al-panel-6', 'Aluminum', 'Aluminum panel, 4 rail, 6 ft x 6 ft', 'each', 108], ['al-cap', 'Aluminum', 'Post cap, 2 in', 'each', 2.5], ['al-screws', 'Aluminum', 'Self-tapping rail screws, bag of 50', 'bag', 9],
  ['wp-panel-4', 'Wood panels', 'Dog-ear panel, treated, 4 ft x 8 ft', 'each', 49], ['wp-panel-6', 'Wood panels', 'Dog-ear panel, treated, 6 ft x 8 ft', 'each', 68], ['wp-bracket', 'Wood panels', 'Rail bracket, galvanized', 'each', 1.1], ['wp-cap', 'Wood panels', 'Post cap, 4x4', 'each', 3.25],
  ...['line', 'end', 'corner'].flatMap(t => [[2, 21], [3, 26]].map(([r, d]) => [`sr-${t}-${r}`, 'Split rail', `Split rail post, ${r} hole, ${t}`, 'each', d! + (t === 'line' ? 0 : 1)] as Row)), ['sr-rail', 'Split rail', 'Split rail, 10 ft', 'each', 17],
  ...leaf('vy', 'Vinyl', 'Vinyl privacy gate', [4, 5, 6, 8], 90, 34, 14), ...leaf('al', 'Aluminum', 'Aluminum gate', [4, 5, 6], 95, 32, 15), ...leaf('wp', 'Wood panels', 'Ready-made wood gate', [4, 6], 40, 18, 9), ...leaf('cl', 'Chain link', 'Chain link gate', [4, 5, 6, 8], 22, 17, 7), ...leaf('sr', 'Split rail', 'Split rail gate', [3, 4], 48, 24, 8),
];
const contractorOnly = /^(vy-post|vy-gate|cl-leaf|dump)/;
export const ROLES: Record<string, { name: string; group: string; unit: string; cents: number }> = Object.fromEntries([
  ...Object.values(defaultBook()).filter(i => !contractorOnly.test(i.id)).map(i => [i.id, { name: i.label, group: i.group, unit: i.unit, cents: i.cents }] as const),
  ...extra.map(([r, group, name, unit, d]) => [r, { name, group, unit, cents: Math.round(d * 100) }] as const),
]);

export interface VariantLine { line: string; match: RegExp; tag: string; up: number }
/** Build a sample catalogue: which roles, how this yard writes its SKUs, and how its prices sit against the base. */
export function sampleCatalog(o: { groups: string[]; sku: (role: string, i: number) => string; factor: number; rename?: (name: string, role: string) => string; skip?: RegExp; lines?: VariantLine[] }): CatalogItem[] {
  const out: CatalogItem[] = []; let i = 0;
  const price = (c: number) => { const v = Math.round(c * o.factor); return v < 1000 ? v : Math.round(v / 100) * 100 - 1; };
  for (const [role, r] of Object.entries(ROLES)) {
    if (!o.groups.includes(r.group) || o.skip?.test(role)) continue;
    const name = o.rename?.(r.name, role) ?? r.name, sku = o.sku(role, i++);
    out.push({ sku, role, name, unit: r.unit, group: r.group, cents: price(r.cents), inStock: true });
    for (const l of o.lines ?? []) if (l.match.test(role)) out.push({ sku: `${sku}-${l.tag}`, role, line: l.line, name: `${name}, ${l.line}`, unit: r.unit, group: r.group, cents: price(r.cents * l.up), inStock: true });
  }
  return out;
}
