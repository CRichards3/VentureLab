import type { Item, Project } from '../engine/types';
import { place, box, line, type Prim } from '../draw/prims';
import { INK, INK2, HAIR, MARIGOLD, SHEET } from '../draw/palette';
import { MARGIN, northArrow, planPrims } from '../draw/sheet';
import { WIDTHS } from './widths';
import { describe, KIND_LABEL } from '../engine/defaults';
import { isHard, MATERIAL_LABEL } from '../engine/surfaces';
import { itemQuantities, location, takeoff } from '../engine/quantities';
import { budgetState, costOf } from '../engine/costs';
import { runChecks } from '../engine/checks';
import { BID_QUESTIONS, levelBid, scopeLines } from '../engine/bids';
import { ftIn, money, moneyRound, num } from '../engine/format';

export interface Field { name: string; x: number; y: number; w: number; h: number; value?: string; right?: boolean }
export interface Page { w: number; h: number; title: string; prims: Prim[]; fields: Field[] }
export interface PacketOpts { copy: 'contractor' | 'owner'; date: string; contact?: string }

type FontKey = 'sans' | 'bold' | 'mono';
export function textWidth(s: string, size: number, font: FontKey): number {
  let w = 0;
  for (const ch of s) { const c = ch.charCodeAt(0); w += c >= 32 && c < 127 ? WIDTHS[font][c - 32] : 600; }
  return (w * size) / 1000;
}
export function wrap(s: string, width: number, size: number, font: FontKey): string[] {
  const out: string[] = [];
  for (const para of s.split('\n')) {
    let cur = '';
    for (let word of para.split(/\s+/)) {
      while (textWidth(word, size, font) > width && word.length > 1) { let k = word.length; while (k > 1 && textWidth(word.slice(0, k), size, font) > width) k--; if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, k)); word = word.slice(k); }
      const next = cur ? `${cur} ${word}` : word;
      if (textWidth(next, size, font) > width && cur) { out.push(cur); cur = word; } else cur = next;
    }
    out.push(cur);
  }
  return out;
}
/** Characters the embedded fonts lack are swapped for ones they have. */
export const plain = (s: string) => s.replace(/[\u2032]/g, "'").replace(/[\u2033]/g, '"').replace(/[\u2264]/g, '<=').replace(/[\u2265]/g, '>=').replace(/\u2192/g, '->').replace(/[^\u0020-\u007e\u00a0-\u017f\u2013\u2014\u2018\u2019\u201c\u201d\u2022\n]/g, '?');

/** Common architect and engineer scales, largest first. value = PDF points per foot. */
const SCALES: [string, number][] = [['1/4" = 1\'-0"', 18], ['3/16" = 1\'-0"', 13.5], ['1/8" = 1\'-0"', 9], ['1" = 10\'', 7.2], ['3/32" = 1\'-0"', 6.75], ['1/16" = 1\'-0"', 4.5], ['1" = 20\'', 3.6], ['1" = 30\'', 2.4], ['1" = 40\'', 1.8], ['1" = 60\'', 1.2], ['1" = 100\'', 0.72]];
export function pickScale(wFt: number, hFt: number, wPt: number, hPt: number) {
  const s = SCALES.find(([, k]) => wFt * k <= wPt && hFt * k <= hPt) ?? SCALES[SCALES.length - 1];
  return { label: s[0], k: s[1] };
}

class Sheet {
  pages: Page[] = [];
  y = 0;
  constructor(private p: Project, private o: PacketOpts, private option: string) {}
  get cur() { return this.pages[this.pages.length - 1]; }
  get left() { return 44; }
  get right() { return this.cur.w - 44; }
  get bottom() { return this.cur.h - 46; }
  add(...x: Prim[]) { this.cur.prims.push(...x); }
  text(x: number, y: number, s: string, size = 9.5, font: FontKey = 'sans', fill = INK, anchor: 'start' | 'middle' | 'end' = 'start') { this.add({ t: 'text', x, y, s: plain(s), size, font, fill, anchor }); }
  rule(y: number, w = 0.6, x0 = this.left, x1 = this.right, color = INK) { this.add({ t: 'path', d: line(x0, y, x1, y), stroke: color, w }); }
  page(title: string, intro = '', w = 612, h = 792) {
    this.pages.push({ w, h, title, prims: [], fields: [] });
    this.text(this.left, 46, `${this.p.name} / ${this.option}`, 8.5, 'mono', INK2);
    this.text(this.right, 46, this.o.date, 8.5, 'mono', INK2, 'end');
    this.text(this.left, 72, title, 21, 'bold');
    this.y = 86;
    if (intro) this.para(intro, 9.5, INK2);
    this.rule(this.y, 1.2);
    this.y += 16;
  }
  para(s: string, size = 9.5, fill = INK, width = this.right - this.left, x = this.left, font: FontKey = 'sans') {
    for (const l of wrap(plain(s), width, size, font)) { this.text(x, this.y + size * 0.8, l, size, font, fill); this.y += size * 1.38; }
  }
  need(h: number, title: string) { if (this.y + h > this.bottom) { this.page(`${title}, continued`, '', this.cur.w, this.cur.h); return true; } return false; }
  heading(s: string) { this.need(48, this.cur.title.replace(', continued', '')); this.y += 8; this.text(this.left, this.y + 10, s, 12.5, 'bold'); this.y += 20; }
  table(cols: { h: string; w: number; font?: FontKey; right?: boolean }[], rows: string[][], opt: { size?: number; pad?: number; zebra?: boolean } = {}) {
    const size = opt.size ?? 9, pad = opt.pad ?? 4.5, title = this.cur.title.replace(', continued', '');
    const xs: number[] = []; let x = this.left; for (const c of cols) { xs.push(x); x += c.w; }
    const head = () => {
      const lines = cols.map((c) => wrap(plain(c.h), c.w - 8, 8, 'bold')), n = Math.max(...lines.map((l) => l.length));
      lines.forEach((l, i) => l.forEach((t, k) => this.text(cols[i].right ? xs[i] + cols[i].w - 6 : xs[i] + 2, this.y + 8 + k * 9.5, t, 8, 'bold', INK, cols[i].right ? 'end' : 'start')));
      this.y += n * 9.5 + 4; this.rule(this.y, 0.9);
    };
    head();
    const out: { y: number; h: number; page: Page }[] = [];
    for (const r of rows) {
      const cells = r.map((s, i) => wrap(plain(s), cols[i].w - 8, size, cols[i].font ?? 'sans'));
      const h = Math.max(...cells.map((c) => c.length)) * size * 1.3 + pad * 2 - 2;
      if (this.need(h, title)) head();
      cells.forEach((c, i) => c.forEach((t, k) => this.text(cols[i].right ? xs[i] + cols[i].w - 6 : xs[i] + 2, this.y + pad + size * 0.78 + k * size * 1.3, t, size, cols[i].font ?? 'sans', INK, cols[i].right ? 'end' : 'start')));
      out.push({ y: this.y, h, page: this.cur });
      this.y += h; this.rule(this.y, 0.35, this.left, this.right, HAIR);
    }
    this.y += 8;
    return { xs, rows: out };
  }
  field(page: Page, name: string, x: number, y: number, w: number, h: number, value = '', right = false) { page.fields.push({ name, x, y, w, h, value: plain(value), right }); }
}

export const itemSize = (it: Item) => (it.shape === 'ellipse' ? (Math.abs(it.w - it.h) < 0.05 ? `${ftIn(it.w)} dia.` : `${ftIn(it.w)} x ${ftIn(it.h)} oval`) : `${ftIn(it.w)} x ${ftIn(it.h)}`) + (it.rot % 180 && it.shape === 'rect' && it.rot % 90 ? `, turned ${Math.round(((it.rot % 180) + 180) % 180)} deg` : '');
const workName = (it: Item) => (it.kind === 'patio' || it.kind === 'path' ? `${it.existing ? 'Existing ' : ''}${KIND_LABEL[it.kind]}, ${MATERIAL_LABEL[it.material ?? 'pavers'].toLowerCase()}` : describe(it));

export function planPage(p: Project, items: Item[], option: string, date: string, note: string): Page {
  const W = 792, H = 612, m = 26, strip = 168, prims: Prim[] = [];
  const pw = W - 2 * m - strip, ph = H - 2 * m;
  const s = pickScale(p.site.width + 2 * MARGIN, p.site.depth + 2 * MARGIN, pw, ph);
  const ox = m + (pw - p.site.width * s.k) / 2, oy = m + (ph - p.site.depth * s.k) / 2;
  const textFt = 8 / s.k;
  const scaled = (pr: Prim[], k: number, x: number, y: number): Prim[] => pr.map((q) => (q.t === 'path'
    ? { ...q, d: q.d.map((c) => (c[0] === 'Z' ? c : [c[0], ...c.slice(1).map((v, i) => (v as number) * k + (i % 2 ? y : x))]) as typeof c), w: Math.max(0.18, (q.w ?? 0.1) * k), dash: q.dash?.map((d) => d * k) }
    : { ...q, x: q.x * k + x, y: q.y * k + y, size: q.size * k }));
  prims.push(...scaled(planPrims(p.site, items, { tags: true, textSize: textFt }), s.k, ox, oy));
  prims.push({ t: 'path', d: box(m, m, W - 2 * m, H - 2 * m), stroke: INK, w: 1.4 }, { t: 'path', d: line(W - m - strip, m, W - m - strip, H - m), stroke: INK, w: 0.8 });
  const x = W - m - strip + 10, r = W - m - 10, T = (y: number, t: string, size: number, font: FontKey = 'sans', fill = INK) => prims.push({ t: 'text', x, y, s: plain(t), size, font, fill, anchor: 'start' });
  let y = m + 22;
  for (const l of wrap(plain(p.name), strip - 20, 16, 'bold').slice(0, 3)) { T(y, l, 16, 'bold'); y += 18; }
  for (const l of wrap(plain(option), strip - 20, 10, 'sans').slice(0, 2)) { T(y, l, 10, 'sans', INK2); y += 13; }
  y += 4; prims.push({ t: 'path', d: line(x, y, r, y), stroke: INK, w: 0.6 }); y += 14;
  const q = itemQuantities(items, p.site), rows: string[] = [];
  const chairs = q.filter((e) => e.item.kind === 'seating');
  for (const e of q) if (e.item.kind !== 'seating') rows.push(`${e.tag}\t${workName(e.item)}\t${itemSize(e.item).split(',')[0]}`);
  if (chairs.length) rows.push(`${chairs[0].tag}${chairs.length > 1 ? `-${chairs[chairs.length - 1].tag.slice(1)}` : ''}\tSeating, by owner\t${chairs.length} pieces`);
  const room = H - m - 128, size = rows.length > 18 ? 6.6 : 8;
  for (const [i, row] of rows.entries()) {
    const [tag, name, sz] = row.split('\t'), nl = wrap(plain(name), strip - 48, size, 'sans'), h = (nl.length + 1) * size * 1.22 + 3;
    if (y + h > room) { T(y, `+ ${rows.length - i} more, see schedule`, size, 'sans', INK2); break; }
    T(y, tag, size, 'mono');
    nl.forEach((l, k) => prims.push({ t: 'text', x: x + 26, y: y + k * size * 1.22, s: l, size, font: 'sans', fill: INK, anchor: 'start' }));
    prims.push({ t: 'text', x: x + 26, y: y + nl.length * size * 1.22, s: plain(sz), size, font: 'mono', fill: INK2, anchor: 'start' });
    y += h;
  }
  y = H - m - 116; prims.push({ t: 'path', d: line(x, y, r, y), stroke: INK, w: 0.6 });
  prims.push(...northArrow(r - 16, y + 36, 13, p.site.northDeg));
  T(y + 16, 'Scale', 8, 'sans', INK2); T(y + 30, s.label, 11, 'mono'); T(y + 42, 'Letter paper, print at 100%', 7.5, 'sans', INK2);
  const bar = s.k >= 6 ? 10 : 20;
  [0, 1].forEach((i) => prims.push({ t: 'path', d: box(x + (i * bar * s.k) / 2, y + 58, (bar * s.k) / 2, 4), fill: i ? SHEET : INK, stroke: INK, w: 0.6 }));
  prims.push({ t: 'text', x: x + bar * s.k + 4, y: y + 63, s: `${bar} ft`, size: 7.5, font: 'mono', fill: INK, anchor: 'start' });
  T(y + 78, date, 8, 'mono', INK2);
  wrap(plain(note), strip - 20, 6.8, 'sans').slice(0, 3).forEach((l, i) => T(y + 89 + i * 8, l, 6.8, 'sans', INK2));
  return { w: W, h: H, title: 'Plan', prims, fields: [] };
}

const blank = (s: string, alt = 'Not stated. Confirm on the site visit.') => (s.trim() ? s.trim() : alt);

export function buildPacket(p: Project, o: PacketOpts): Page[] {
  const alt = p.alternatives.find((a) => a.id === p.activeId) ?? p.alternatives[0], items = alt.items;
  const cost = costOf(items, p), scope = scopeLines(cost.lines), chk = runChecks(items, p.site, p.guidance);
  const open = chk.checks.filter((c) => c.level !== 'ok');
  const S = new Sheet(p, o, alt.name);
  S.pages.push(planPage(p, items, alt.name, o.date, 'Concept plan by the homeowner. Not a survey or construction drawing.'));

  /* ---- scope ---- */
  S.page('Scope and quantities', 'Bid this scope as drawn. If you would do something differently, price the scope first and list your alternative as a separate line.');
  const wallWord = { top: 'left', bottom: 'left', left: 'top', right: 'top' }[p.site.house.side];
  S.heading('What goes where');
  const q = itemQuantities(items, p.site);
  const row = (e: (typeof q)[number]) => { const l = location(e.item, p.site); return [e.tag, workName(e.item), itemSize(e.item), e.area ? `${num(e.area, 0)} sq ft` : '', ftIn(l.fromWall), ftIn(l.along)]; };
  S.table([{ h: 'Tag', w: 34, font: 'mono' }, { h: 'Work', w: 158 }, { h: 'Size', w: 124, font: 'mono' }, { h: 'Net area', w: 66, font: 'mono', right: true }, { h: 'Center, out from house wall', w: 70, font: 'mono', right: true }, { h: `Center, along from ${wallWord} end of house`, w: 72, font: 'mono', right: true }],
    q.filter((e) => e.item.kind !== 'seating').map(row));
  S.para('Net area leaves out anything covered by another surface, so nothing is counted twice. Seating and dining furniture are supplied by the owner unless listed on the bid form.', 8.5, INK2);
  const take = takeoff(items, p.site, p.specs);
  if (take.length) {
    S.heading('Materials take-off');
    S.table([{ h: 'Material', w: 172 }, { h: 'Quantity', w: 88, font: 'mono', right: true }, { h: 'How it was worked out', w: 264 }], take.map((r) => [r.label, `${num(r.qty, r.unit === 'cu yd' ? 1 : 0)} ${r.unit}`, r.note]));
    S.para('Quantities come from the drawing and the depths stated here. Contractors should check them on site before ordering.', 8.5, INK2);
  }

  /* ---- site ---- */
  S.page('Site and ground rules', 'What the homeowner knows about the site, and what every bidder should assume so the prices can be compared.');
  const f = p.site.facts;
  S.heading('The site');
  S.table([{ h: 'Item', w: 150 }, { h: 'Known so far', w: 374 }], [
    ['Yard', `${ftIn(p.site.width)} x ${ftIn(p.site.depth)} as entered by the homeowner. House wall ${ftIn(p.site.house.length)} long.`],
    ['Narrowest access', f.gateWidthIn ? `${f.gateWidthIn} in. gate${f.gateWidthIn < 48 ? '. State whether soil and gravel will be carried by hand.' : ''}` : blank('')],
    ['On the ground now', blank(f.existingSurface)], ['Slope', blank(f.slope)], ['Drainage', blank(f.drainage)],
    ['Buried utilities', blank(f.utilities, 'Not located. Call 811 (US) before digging.')], ['HOA or permit limits', blank(f.hoa)], ['Notes', blank(f.notes, 'None')],
  ]);
  S.heading('Assume this in your price');
  const sp = p.specs, has = (m: string) => items.some((i) => isHard(i) && !i.existing && (i.material ?? 'pavers') === m), rules: string[] = [];
  if (items.some((i) => isHard(i) && !i.existing)) rules.push(`Compacted gravel base ${sp.baseIn} in. deep under all paving. If your soil or climate calls for more, price ${sp.baseIn} in. and state the extra.`);
  if (has('pavers') || has('flagstone')) rules.push(`Bedding sand ${sp.sandIn} in. Edge restraint on every exposed edge.`);
  if (has('concrete')) rules.push(`Concrete slab ${sp.concreteIn} in. thick, broom finish, with control joints.`);
  rules.push('Paving falls away from the house. Say how surface water leaves the site.', 'Clearing, soil haul-away and permits are separate lines on the bid form. Write zero if included elsewhere, not a blank.');
  if (items.some((i) => i.kind === 'firepit' && i.fire === 'gas')) rules.push('Gas work by a licensed trade, with any permit and pressure test in the price.');
  rules.forEach((r, i) => { const y0 = S.y; S.text(S.left + 2, y0 + 8, String(i + 1), 9.5, 'mono'); S.para(r, 9.5, INK, S.right - S.left - 20, S.left + 18); S.y += 3; });
  if (open.length) {
    S.heading('Open points on this drawing');
    S.table([{ h: 'Check', w: 214 }, { h: 'Detail', w: 310 }], open.map((c) => [c.title, c.detail]));
  }
  S.para('Clearances are planning guidance entered by the homeowner, not a code review. Local code, permits and manufacturer instructions decide.', 8.5, INK2);

  /* ---- bid form ---- */
  S.page('Bid form', 'One form per contractor. Fill every line. Write zero for "included" and N/A for "not offered".');
  for (const [i, l] of ['Company', 'Contact', 'License / insurance'].entries()) { const y = S.y + i * 22; S.text(S.left, y + 11, l, 9.5); S.rule(y + 15, 0.5, S.left + 110, S.right); S.field(S.cur, `bid.${i}`, S.left + 110, y, S.right - S.left - 110, 14); }
  S.y += 74;
  const bt = S.table([{ h: 'Line', w: 38, font: 'mono' }, { h: 'Work', w: 206 }, { h: 'Quantity', w: 84, font: 'mono', right: true }, { h: 'Unit price', w: 92, right: true }, { h: 'Line total', w: 104, right: true }],
    scope.map((l) => [l.tag, l.label, l.qty === null ? 'lump sum' : `${num(l.qty, 0)} ${l.unit}`, '', '']), { pad: 5.5 });
  scope.forEach((l, i) => { const r = bt.rows[i]; S.field(r.page, `unit.${l.key}`, bt.xs[3] + 6, r.y + 3, 82, r.h - 6, '', true); S.field(r.page, `total.${l.key}`, bt.xs[4] + 6, r.y + 3, 94, r.h - 6, '', true); });
  S.need(60, 'Bid form');
  for (const [k, l] of [['extras', 'Anything not listed above (describe on a separate sheet)'], ['total', 'Total']] as const) { S.text(S.left + 2, S.y + 12, l, 10, k === 'total' ? 'bold' : 'sans'); S.field(S.cur, `sum.${k}`, bt.xs[4] + 6, S.y + 1, 94, 15, '', true); S.rule(S.y + 18, k === 'total' ? 1.2 : 0.35); S.y += 20; }
  S.need(BID_QUESTIONS.length * 20 + 40, 'Bid form');
  S.heading('Please answer');
  for (const b of BID_QUESTIONS) { S.need(20, 'Bid form'); S.text(S.left + 2, S.y + 11, b.q, 9.5); S.rule(S.y + 15, 0.5, S.left + 270, S.right); S.field(S.cur, `q.${b.key}`, S.left + 270, S.y + 1, S.right - S.left - 270, 14); S.y += 20; }

  if (o.copy === 'owner') {
    /* ---- costs ---- */
    const b = budgetState(cost.total, p.prefs.budget);
    S.page('Your cost ranges', 'Owner copy only. Planning figures, not quotes. Unit prices are published US ranges or placeholders you can edit; see the Prices screen for the basis of each one.');
    S.table([{ h: 'Tag', w: 34, font: 'mono' }, { h: 'Line', w: 190 }, { h: 'Quantity', w: 84, font: 'mono', right: true }, { h: 'Low', w: 70, font: 'mono', right: true }, { h: 'Likely', w: 74, font: 'mono', right: true }, { h: 'High', w: 72, font: 'mono', right: true }],
      [...cost.lines.map((l) => [l.tag, l.label, l.unit === 'allowance' ? 'allowance' : `${num(l.qty, 0)} ${l.unit}`, moneyRound(l.low), moneyRound(l.likely), moneyRound(l.high)]),
        ['', `Contingency ${p.contingencyPct}%`, '', moneyRound(cost.contingency.low), moneyRound(cost.contingency.likely), moneyRound(cost.contingency.high)],
        ['', 'Total', '', moneyRound(cost.total.low), moneyRound(cost.total.likely), moneyRound(cost.total.high)]]);
    S.text(S.left + 2, S.y + 10, `Budget ${money(p.prefs.budget)}.`, 11, 'bold'); S.text(S.left + 2 + textWidth(`Budget ${money(p.prefs.budget)}.  `, 11, 'bold'), S.y + 10, b.text, 10); S.y += 22;
    S.para('Low adds up every low price and high adds up every high price, so the true cost is unlikely to sit at either end.', 8.5, INK2);
    S.heading('Fit checks');
    S.table([{ h: 'Result', w: 62 }, { h: 'Check', w: 200 }, { h: 'Detail', w: 262 }], chk.checks.map((c) => [c.level === 'ok' ? 'Clear' : c.level === 'warn' ? 'Look again' : 'Does not fit', c.title, c.detail]), { size: 8.5, pad: 3.5 });

    /* ---- comparison ---- */
    S.page('Bid comparison', 'Copy each bid form into a column. A blank line is work nobody has priced yet: ask before you compare totals.', 792, 612);
    const n = Math.max(3, Math.min(4, p.bids.length)), cw = 348 / n;
    const ct = S.table([{ h: 'Line', w: 36, font: 'mono' }, { h: 'Work', w: 180 }, { h: 'Your likely (low - high)', w: 140, font: 'mono', right: true }, ...Array.from({ length: n }, (_, i) => ({ h: p.bids[i]?.name || `Contractor ${i + 1}`, w: cw, right: true, font: 'mono' as FontKey }))],
      scope.map((l) => [l.tag, l.label, l.likely === null ? 'ask' : `${moneyRound(l.likely)} (${moneyRound(l.low!)} - ${moneyRound(l.high!)})`, ...Array(n).fill('')]), { size: 8.5, pad: 2.6 });
    const verticals = (pg: Page, y0: number, y1: number) => { for (let i = 0; i < n; i++) pg.prims.push({ t: 'path', d: line(ct.xs[3 + i] + 2, y0, ct.xs[3 + i] + 2, y1), stroke: HAIR, w: 0.35 }); };
    scope.forEach((l, i) => { const r = ct.rows[i]; verticals(r.page, r.y, r.y + r.h); for (let k = 0; k < n; k++) { const v = p.bids[k]?.prices[l.key]; S.field(r.page, `cmp.${k}.${l.key}`, ct.xs[3 + k] + 5, r.y + 1, cw - 10, r.h - 4, v == null ? '' : money(v), true); } });
    const lev = p.bids.map((x) => levelBid(x, scope));
    const foot: [string, (k: number) => string][] = [['Extras not in the scope', (k) => (p.bids[k]?.extras ? money(p.bids[k].extras) : '')], ['Total as quoted', (k) => (lev[k]?.started ? money(lev[k].quoted) : '')], ['Add your likely figure for blank lines', (k) => (lev[k]?.started ? money(lev[k].filled) : '')], ['Like-for-like total', (k) => (lev[k]?.started ? money(lev[k].levelled) : '')]];
    for (const [i, [label, fn]] of foot.entries()) { S.need(16, 'Bid comparison'); const last = i === foot.length - 1; S.text(S.left + 38, S.y + 11, label, 9.5, last ? 'bold' : 'sans'); verticals(S.cur, S.y - (i ? 0 : 8), S.y + 15); for (let k = 0; k < n; k++) S.field(S.cur, `cmpsum.${i}.${k}`, ct.xs[3 + k] + 5, S.y + 1, cw - 10, 13, fn(k), true); S.rule(S.y + 15, last ? 1.2 : 0.35); S.y += 15.5; }
    S.y += 4;
    for (const bq of BID_QUESTIONS) { if (S.need(15, 'Bid comparison')) S.y += 2; S.text(S.left + 38, S.y + 10, bq.q, 8.5); verticals(S.cur, S.y, S.y + 14); for (let k = 0; k < n; k++) S.field(S.cur, `cmpq.${bq.key}.${k}`, ct.xs[3 + k] + 5, S.y + 1, cw - 10, 12.5, p.bids[k]?.answers[bq.key] ?? ''); S.rule(S.y + 14, 0.35, S.left, S.right, HAIR); S.y += 14; }
  }
  const N = S.pages.length;
  S.pages.forEach((pg, i) => {
    if (i === 0) return;
    pg.prims.push({ t: 'path', d: line(44, pg.h - 38, pg.w - 44, pg.h - 38), stroke: HAIR, w: 0.35 },
      { t: 'text', x: 44, y: pg.h - 26, s: 'Concept scope prepared by the homeowner. Verify all dimensions on site.', size: 7.5, font: 'sans', fill: INK2, anchor: 'start' },
      { t: 'text', x: pg.w - 44, y: pg.h - 26, s: `${o.copy === 'owner' ? 'Owner copy' : 'Contractor copy'}  ${i + 1}/${N}`, size: 7.5, font: 'mono', fill: INK2, anchor: 'end' });
  });
  return S.pages;
}
export { place, MARIGOLD };
