import type { PDFImage } from 'pdf-lib';
import type { Condition, Inspection, Item, PhotoBlob, PhotoMeta, Property, Stamp } from '../core/types';
import { CONDITIONS, CONDITION_LABEL, CONDITION_MEANING, SCOPE_NOTE, TYPE_LABEL } from '../core/labels';
import { fmtCameraTime, fmtDate, fmtStamp, groupHash, pairLabels, plural, shortHash } from '../core/format';
import { diffInspections, type ItemDiff } from '../core/diff';
import { itemStatements, photoStatement, summaryStatements } from '../core/statements';
import { progress, roomProgress } from '../core/completeness';
import { placeOf } from '../core/seal';
import { redactText } from '../core/redact';
import { Doc, GREY, INK, LINE, WASH, YELLOW, type FontBytes, type Paper } from './layout';

export interface PdfOptions { paper: Paper; redactNames: boolean; now: Stamp }
type Photos = Map<string, PhotoBlob>;

const wordmark = (d: Doc) => { d.put('Asfound', d.m, d.m - 8, { size: 11, face: 'bold' }); };
const addressLine = (p: Pick<Property, 'address' | 'unit'>) => [p.unit, p.address].filter(Boolean).join(', ');

class Images {
  private m = new Map<string, PDFImage | null>();
  constructor(private d: Doc, private blobs: Photos) {}
  async load(list: PhotoMeta[]) {
    for (const p of list) if (!this.m.has(p.id)) {
      const b = this.blobs.get(p.id);
      this.m.set(p.id, b ? await this.d.pdf.embedJpg(b.data).catch(() => null) : null);
    }
  }
  get(id: string) { return this.m.get(id) ?? null; }
}

function band(d: Doc, title: string, sub: string) {
  d.newPage(); wordmark(d);
  const right = 'Property condition record'; d.put(right, d.w - d.m - d.width(right, 9.5), d.m - 7, { color: GREY });
  d.rect(0, 66, d.w, 82, { fill: YELLOW });
  d.put(title, d.m, 82, { size: 27, face: 'bold' }); d.put(sub, d.m, 116, { size: 13 });
  d.y = 168;
}

function facts(d: Doc, rows: [string, string][], x: number, width: number, labelW = 96) {
  for (const [k, v] of rows) {
    const h = Math.max(d.textHeight(v, width - labelW, 10), 14);
    d.line(x, d.y, x + width, d.y); d.put(k, x, d.y + 5, { size: 9, color: GREY }); d.block(v, x + labelW, d.y + 4.5, width - labelW, { size: 10 }); d.y += h + 7;
  }
  d.line(x, d.y, x + width, d.y); d.y += 10;
}

function lockText(i: Inspection) { return i.locked ? `Locked ${fmtStamp(i.locked.at)}` : 'DRAFT. Not locked, can still change.'; }

function scale(d: Doc) {
  d.heading('Condition words used', 90);
  for (const c of CONDITIONS) { d.need(16); d.mark(c, d.m, d.y + 1.5); d.put(CONDITION_LABEL[c], d.m + 16, d.y, { face: 'bold' }); d.put(CONDITION_MEANING[c], d.m + 92, d.y); d.y += 16; }
}

function signatures(d: Doc, redact: boolean) {
  const h = 206; d.heading('Signatures', h);
  d.text('Sign after reading. A signature records that the person has seen this document. Comments can be written in the space below.', { gap: 10 });
  const w = (d.cw - 24) / 2, y = d.y;
  ['Landlord or agent', redact ? 'Tenant or representative (name may be left blank)' : 'Tenant or representative'].forEach((who, k) => {
    const x = d.m + k * (w + 24); d.put(who, x, y, { face: 'bold' });
    [['Name', 40], ['Signature', 76], ['Date', 112]].forEach(([l, o]) => { d.line(x + 54, y + (o as number), x + w, y + (o as number), INK, 0.75); d.put(l as string, x, y + (o as number) - 10, { size: 9, color: GREY }); });
  });
  d.y = y + 128; d.put('Comments', d.m, d.y, { size: 9, color: GREY }); d.rect(d.m, d.y + 13, d.cw, 46, { stroke: LINE }); d.y += 70;
}

function checkSection(d: Doc, recs: { label: string; i: Inspection }[], redact: boolean) {
  d.heading('Checking this copy', 110);
  d.text('Every photo in this file is the exact copy stored in the record. The code under each photo is the first 12 characters of its SHA-256 hash: change one pixel and the code no longer matches. The record code below covers every condition, note, name and photo hash at the moment of locking.', { gap: 5 });
  d.text('These codes show whether a copy has changed since it was locked. They do not show when or where a picture was taken. Times are from the clock of the device used. A code is only useful when someone else already holds a copy that shows it, so share this file on the day.', { gap: 6 });
  if (redact) d.text('Names have been left off this copy. The record code was made from the full record, names included.', { gap: 6 });
  for (const r of recs) { d.need(28); d.put(r.label, d.m, d.y, { size: 9, color: GREY }); d.y += 12; d.put(r.i.locked ? groupHash(r.i.locked.fingerprint) : 'No code: this record is still a draft.', d.m, d.y, { size: 8.5, face: 'mono' }); d.y += 17; }
}

function remarksAndAddenda(d: Doc, i: Inspection, clean: (s: string) => string, label = '') {
  if (i.tenantRemarks.trim()) {
    d.heading(`Remarks by the tenant or representative${label}`, 40);
    d.text('Written down during the visit, as given.', { size: 9, color: GREY, gap: 3 }); d.text(clean(i.tenantRemarks), { size: 10.5, gap: 6 });
  }
  if (i.addenda.length) {
    d.heading(`Added after locking${label}`, 40);
    for (const a of i.addenda) { d.need(30); d.put(`${a.by === 'tenant' ? 'Tenant or representative' : 'Landlord or agent'}, ${fmtStamp(a.at)}`, d.m, d.y, { size: 9, face: 'bold' }); d.y += 13; d.text(clean(a.text), { gap: 7 }); }
  }
}

function caption(d: Doc, title: string, p: PhotoMeta, x: number, y: number, w: number) {
  const code = shortHash(p.sha256), cw = d.width(code, 7.5, 'mono');
  d.put(d.wrap(title, w - cw - 8, 8.5, 'bold')[0], x, y, { size: 8.5, face: 'bold' }); d.put(code, x + w - cw, y + 1, { size: 7.5, face: 'mono' });
  d.put(`Added ${fmtStamp(p.added)}`, x, y + 11.5, { size: 7.5, color: GREY });
  if (p.cameraTime) d.put(`Camera date ${fmtCameraTime(p.cameraTime)}`, x, y + 21.5, { size: 7.5, color: GREY });
}
const CAP = 34;

export async function inspectionPdf(prop: Property, i: Inspection, blobs: Photos, fonts: FontBytes, o: PdfOptions): Promise<Uint8Array> {
  const d = await Doc.create(fonts, o.paper), imgs = new Images(d, blobs), place = placeOf(i, prop), addr = addressLine(place);
  const clean = (s: string) => (o.redactNames ? redactText(s, i.tenants) : s);
  const all = i.rooms.flatMap((r) => r.items.map((item) => ({ room: r, item })));
  const conds = all.filter((x) => !x.item.view);
  await imgs.load(all.flatMap((x) => x.item.photos));
  const no = new Map<string, number>(); all.forEach((x) => x.item.photos.forEach((p) => no.set(p.id, no.size + 1)));
  const st = progress(i);

  // --- cover ---
  band(d, `${TYPE_LABEL[i.type]} inspection`, fmtDate(i.date));
  d.text(clean(place.address), { size: 20, face: 'bold', lead: 25 }); if (place.unit) d.text(clean(place.unit), { size: 14, lead: 20 }); d.y += 8;
  facts(d, [
    ['Date of visit', fmtDate(i.date)], ['Recorded by', clean(i.inspector) || 'Not entered'],
    ['Tenant', o.redactNames ? 'Names left off this copy' : i.tenants.join(', ') || 'Not entered'],
    ['Record status', lockText(i)], ['Contents', `${plural(i.rooms.length, 'room')}, ${plural(st.total, 'item')} (${st.checked} checked), ${plural(st.photos, 'photo')}`],
    ...(prop.sample ? [['Sample', 'Made-up property and people. Photos are computer-drawn illustrations.'] as [string, string]] : []),
  ], d.m, d.cw);
  const boxTop = d.y + 2, listW = 150, imgW = d.cw - listW - 20, hero = all.flatMap((x) => x.item.photos).map((p) => imgs.get(p.id)).find(Boolean);
  let ly = boxTop;
  for (const c of CONDITIONS) {
    const n = conds.filter((x) => x.item.condition === c).length; d.mark(c, d.m, ly + 4, 11); d.put(CONDITION_LABEL[c], d.m + 20, ly + 2, { size: 11 });
    const s = String(n); d.put(s, d.m + listW - d.width(s, 15, 'bold'), ly - 1, { size: 15, face: 'bold' }); ly += 26; d.line(d.m, ly - 4, d.m + listW, ly - 4);
  }
  const scopeH = d.textHeight(SCOPE_NOTE, d.cw - 24, 10) + 20, scopeY = d.bottom - scopeH;
  if (hero) { const hh = Math.min(imgW * 0.75, scopeY - boxTop - 14); d.image(hero, d.m + listW + 20, boxTop, imgW, hh); }
  d.rect(d.m, scopeY, d.cw, scopeH, { fill: WASH }); d.block(SCOPE_NOTE, d.m + 12, scopeY + 10, d.cw - 24, { size: 10 });

  // --- summary ---
  d.newPage(); const roomPages: { key: string; page: number; at?: { p: number; y: number } }[] = i.rooms.map((r) => ({ key: r.id, page: 0 }));
  d.heading('Rooms');
  const cols = [d.m, d.m + 200, d.m + 285, d.m + 385, d.w - d.m];
  ['Room', 'Checked', 'Other than Good', 'Photos', 'Page'].forEach((t, k) => d.put(t, k === 4 ? cols[4] - d.width(t, 8.5) : cols[k], d.y, { size: 8.5, color: GREY })); d.y += 14;
  i.rooms.forEach((r, k) => {
    d.need(18); d.line(d.m, d.y, d.w - d.m, d.y); const f = r.items.filter((x) => !['good', 'not_checked'].includes(x.condition)).length, q = roomProgress(r);
    d.put(d.wrap(clean(r.name), 190, 10, 'bold')[0], cols[0], d.y + 3, { size: 10, face: 'bold' }); d.put(`${q.checked} of ${q.total}`, cols[1], d.y + 3); d.put(String(f), cols[2], d.y + 3); d.put(String(q.photos), cols[3], d.y + 3);
    roomPages[k].at = { p: d.pageNo - 1, y: d.y + 3 }; d.y += 18;
  });
  d.y += 6;
  const listed = all.filter((x) => ['marked', 'damaged', 'missing'].includes(x.item.condition));
  d.heading('Recorded as other than Good');
  if (!listed.length) d.text('None. Every item that was checked was recorded as Good.');
  for (const x of listed) {
    const note = clean(x.item.note.trim()), nw = d.cw - 260, h = Math.max(note ? d.textHeight(note, nw) : 0, d.textHeight(`${clean(x.room.name)}: ${clean(x.item.name)}`, 160)) + 8; d.need(h);
    d.mark(x.item.condition, d.m, d.y + 1.5); d.put(CONDITION_LABEL[x.item.condition], d.m + 16, d.y, { face: 'bold' }); d.block(`${clean(x.room.name)}: ${clean(x.item.name)}`, d.m + 84, d.y, 160);
    d.block(note || 'No note', d.m + 260, d.y, nw, { color: note ? INK : GREY }); d.y += h; d.line(d.m, d.y - 4, d.w - d.m, d.y - 4);
  }
  const gaps: [string, typeof all][] = [['Not checked', conds.filter((x) => x.item.condition === 'not_checked')], ['Without a photo', all.filter((x) => (x.item.view || x.item.condition !== 'not_checked') && !x.item.photos.length)]];
  for (const [t, xs] of gaps) if (xs.length) { d.heading(`${t} (${xs.length})`, 20); d.text(xs.map((x) => `${clean(x.room.name)}: ${clean(x.item.name)}`).join('; ') + '.', { gap: 4 }); }

  // --- rooms ---
  for (const [ri, r] of i.rooms.entries()) {
    if (ri === 0 || !d.room(340)) d.newPage(); else d.y += 16;
    roomPages[ri].page = d.pageNo;
    d.put(d.wrap(clean(r.name), d.cw - 130, 20, 'bold')[0], d.m, d.y, { size: 20, face: 'bold' }); const q = roomProgress(r), c = `${q.checked} of ${q.total} items checked`; d.put(c, d.w - d.m - d.width(c), d.y + 9, { color: GREY });
    d.y += 30; d.line(d.m, d.y, d.w - d.m, d.y, INK, 1.5); d.y += 7;
    const cx = [d.m, d.m + 150, d.m + 236, d.w - d.m - 62], nw = cx[3] - cx[2] - 12;
    const head = () => { ['Item', 'Condition', 'Note', 'Photos'].forEach((t, k) => d.put(t, cx[k], d.y, { size: 8.5, color: GREY })); d.y += 14; }; head();
    for (const it of r.items) {
      const note = clean(it.note.trim()), refs = it.photos.map((p) => no.get(p.id)!), ref = refs.length ? refs.join(', ') : 'None';
      const h = Math.max(d.textHeight(clean(it.name), 140, 10, 'bold'), note ? d.textHeight(note, nw) : 0, d.textHeight(ref, 62)) + 8; if (d.need(h)) head();
      d.line(d.m, d.y - 1, d.w - d.m, d.y - 1); d.block(clean(it.name), cx[0], d.y + 3, 140, { size: 10, face: 'bold', lead: 13.1 }); if (it.view) d.put('Photo only', cx[1], d.y + 3, { color: GREY }); else { d.mark(it.condition, cx[1], d.y + 4); d.put(CONDITION_LABEL[it.condition], cx[1] + 15, d.y + 3); }
      if (note) d.block(note, cx[2], d.y + 3, nw); d.block(ref, cx[3], d.y + 3, 62, { color: refs.length ? INK : GREY }); d.y += h;
    }
    d.y += 12;
    const photos = r.items.flatMap((it) => it.photos.map((p) => ({ it, p }))), gw = (d.cw - 16) / 2, gh = gw * 0.75;
    for (let k = 0; k < photos.length; k += 2) {
      d.need(gh + CAP + 6);
      photos.slice(k, k + 2).forEach(({ it, p }, n) => {
        const x = d.m + n * (gw + 16), img = imgs.get(p.id);
        if (img) d.image(img, x, d.y, gw, gh); else { d.rect(x, d.y, gw, gh, { stroke: LINE }); d.put('Photo file not found on this device', x + 12, d.y + gh / 2 - 6, { color: GREY }); }
        caption(d, `${no.get(p.id)}. ${clean(it.name)}`, p, x, d.y + gh + 4, gw);
      });
      d.y += gh + CAP + 8;
    }
  }

  // --- closing ---
  d.newPage(); remarksAndAddenda(d, i, clean); signatures(d, o.redactNames); d.need(290); scale(d); checkSection(d, [{ label: 'Record code (SHA-256)', i }], o.redactNames);
  for (const rp of roomPages) if (rp.at) { const s = String(rp.page); d.put(s, d.w - d.m - d.width(s, 10, 'bold'), rp.at.y, { size: 10, face: 'bold' }, d.pdf.getPage(rp.at.p)); }
  const id = i.locked ? `Record ${shortHash(i.locked.fingerprint)}` : 'DRAFT';
  return d.finish((n, t) => [`${clean(addr)}  |  ${TYPE_LABEL[i.type]} ${fmtDate(i.date)}  |  ${id}`, `Page ${n} of ${t}`], { title: `${TYPE_LABEL[i.type]} inspection ${fmtDate(i.date)}, ${clean(addr)}` });
}

export async function comparisonPdf(prop: Property, x: Inspection, y: Inspection, blobs: Photos, fonts: FontBytes, o: PdfOptions): Promise<Uint8Array> {
  const diff = diffInspections(x, y), { before: a, after: b } = diff, [la, lb] = pairLabels(a, b);
  const d = await Doc.create(fonts, o.paper), imgs = new Images(d, blobs), names = [...a.tenants, ...b.tenants], place = placeOf(b, prop), addr = addressLine(place);
  const clean = (s: string) => (o.redactNames ? redactText(s, names) : s);
  const shown = diff.items.filter((i) => i.kind === 'changed' || i.kind === 'note_differs' || i.kind === 'view' || (i.kind === 'one_side' && i.pairs.length));
  await imgs.load(shown.flatMap((i) => i.pairs.flatMap((p) => [p.before, p.after].filter((q): q is PhotoMeta => !!q))));

  band(d, 'Comparison of two inspections', `${la} and ${lb}`);
  d.text(clean(place.address), { size: 20, face: 'bold', lead: 25 }); if (place.unit) d.text(clean(place.unit), { size: 14, lead: 20 }); d.y += 8;
  const half = (d.cw - 24) / 2, top = d.y; let maxY = top;
  [a, b].forEach((i, k) => {
    d.y = top; const px = d.m + k * (half + 24); d.put(`${TYPE_LABEL[i.type]}, ${fmtDate(i.date)}`, px, d.y, { size: 12, face: 'bold' }); d.y += 20; const s = progress(i);
    facts(d, [['Recorded by', clean(i.inspector) || 'Not entered'], ['Tenant', o.redactNames ? 'Names left off this copy' : i.tenants.join(', ') || 'Not entered'], ['Status', lockText(i)], ['Checked', `${s.checked} of ${s.total} items`], ['Photos', String(s.photos)]], px, half, 72);
    maxY = Math.max(maxY, d.y);
  });
  d.y = maxY + 4;
  if (placeOf(a, prop).address !== place.address || placeOf(a, prop).unit !== place.unit) d.text(`The ${la} record was locked with the address written as: ${clean(addressLine(placeOf(a, prop)))}.`, { gap: 6 });
  if (prop.sample) d.text('Sample: made-up property and people. Photos are computer-drawn illustrations.', { color: GREY, gap: 5 });
  const sh = d.textHeight(SCOPE_NOTE, d.cw - 24, 9.5) + 16; d.need(sh); d.rect(d.m, d.y, d.cw, sh, { fill: WASH }); d.block(SCOPE_NOTE, d.m + 12, d.y + 8, d.cw - 24, { size: 9.5 }); d.y += sh + 2;
  d.heading('Summary', 60); for (const s of summaryStatements(diff)) d.text(s, { size: 10.5, gap: 1.5 });
  const changed = diff.items.filter((i) => i.kind === 'changed'), refs: { i: ItemDiff; p: number; y: number; page?: number }[] = [];
  if (changed.length) {
    d.y += 5; const cc = [d.m, d.m + 235, d.m + 345, d.w - d.m];
    d.rect(cc[0] - 3, d.y - 1, d.width('Different recorded condition', 8.5) + 6, 13, { fill: YELLOW });
    ['Different recorded condition', la, lb, 'Page'].forEach((t, k) => d.put(t, k === 3 ? cc[3] - d.width(t, 8.5) : cc[k], d.y, { size: 8.5, color: k ? GREY : INK })); d.y += 14;
    for (const i of changed) {
      d.need(16); d.line(d.m, d.y, d.w - d.m, d.y); d.put(d.wrap(`${clean(i.roomName)}: ${clean(i.itemName)}`, 228, 9.5, 'bold')[0], cc[0], d.y + 3, { face: 'bold' });
      ([i.before!.condition, i.after!.condition] as Condition[]).forEach((c, k) => { d.mark(c, cc[1 + k], d.y + 4); d.put(CONDITION_LABEL[c], cc[1 + k] + 14, d.y + 3); });
      refs.push({ i, p: d.pageNo - 1, y: d.y + 3 }); d.y += 16;
    }
  }

  const gw = (d.cw - 16) / 2, gh = gw * 0.75;
  const detail = (i: ItemDiff) => {
    const lines = [...itemStatements(i, la, lb).map(clean), photoStatement(i, la, lb)], th = lines.reduce((n, l) => n + d.textHeight(l, d.cw, 10) + 1, 0) + 28;
    d.need(Math.min(th + (i.pairs.length ? gh + CAP + 18 : 0), d.bottom - d.m)); const r = refs.find((q) => q.i === i); if (r) r.page = d.pageNo;
    const title = d.wrap(`${clean(i.roomName)}: ${clean(i.itemName)}`, d.cw - 12, 13, 'bold')[0];
    if (i.kind === 'changed') d.rect(d.m - 4, d.y - 2, d.width(title, 13, 'bold') + 8, 19, { fill: YELLOW });
    d.put(title, d.m, d.y, { size: 13, face: 'bold' }); d.y += 22; lines.forEach((l) => d.text(l, { size: 10, gap: 1 })); d.y += 5;
    for (const p of i.pairs) {
      d.need(gh + CAP + 16);
      ([[p.before, la], [p.after, lb]] as [PhotoMeta | undefined, string][]).forEach(([ph, l], k) => {
        const px = d.m + k * (gw + 16); d.put(l, px, d.y, { size: 9.5, face: 'bold' }); const img = ph && imgs.get(ph.id), py = d.y + 14;
        if (img) d.image(img, px, py, gw, gh); else { d.rect(px, py, gw, gh, { stroke: LINE, dash: [3, 3] }); d.put(ph ? 'Photo file not found on this device' : `No photo on ${l}`, px + 12, py + gh / 2 - 6, { color: GREY }); }
        if (ph) caption(d, clean(i.itemName), ph, px, py + gh + 4, gw);
      });
      d.y += gh + CAP + 20;
    }
    d.y += 6;
  };
  if (changed.length) { d.newPage(); changed.forEach(detail); }
  const noted = diff.items.filter((i) => i.kind === 'note_differs'); if (noted.length) { d.heading('Same condition, different note', gh + CAP + 90); noted.forEach(detail); }
  const one = diff.items.filter((i) => i.kind === 'one_side');
  if (one.length) { d.heading('Cannot be compared', one[0].pairs.length ? gh + CAP + 90 : 50); const nc = (q?: Item) => q?.condition === 'not_checked', neither = one.filter((i) => nc(i.before) && nc(i.after) && !i.pairs.length && !i.before!.note && !i.after!.note); if (neither.length) { d.text(`Not checked on ${la} or ${lb}:`, { face: 'bold' }); d.text(neither.map((i) => `${clean(i.roomName)}: ${clean(i.itemName)}`).join('; ') + '.', { gap: 6 }); } for (const i of one.filter((q) => !neither.includes(q))) { if (i.pairs.length) detail(i); else { const t = itemStatements(i, la, lb).map(clean).join(' '); d.need(d.textHeight(t, d.cw) + 24); d.text(`${clean(i.roomName)}: ${clean(i.itemName)}`, { face: 'bold' }); d.text(t, { gap: 5 }); } } }
  const views = diff.items.filter((i) => i.kind === 'view' && i.pairs.length); if (views.length) { d.heading('Whole room views', gh + CAP + 60); views.forEach(detail); }
  const same = diff.items.filter((i) => i.kind === 'same');
  if (same.length) {
    d.heading('Same condition on both dates', 50); d.text(`Photos of these items are in the two inspection reports.`, { color: GREY, gap: 5 });
    const row = (l: string, cond: Condition, n: string, note: string) => { const nw = d.cw - 305, h = Math.max(15, note ? d.textHeight(note, nw, 9) + 4 : 0); d.need(h); d.line(d.m, d.y, d.w - d.m, d.y); d.put(d.wrap(l, 180)[0], d.m, d.y + 2); d.mark(cond, d.m + 190, d.y + 3.5, 8); d.put(CONDITION_LABEL[cond], d.m + 203, d.y + 2); d.put(n, d.m + 256, d.y + 2, { color: GREY, size: 9 }); if (note) d.block(note, d.m + 305, d.y + 2, nw, { size: 9 }); d.y += h; };
    d.put('Photos', d.m + 256, d.y, { size: 8.5, color: GREY }); d.put('Note, same on both dates', d.m + 305, d.y, { size: 8.5, color: GREY }); d.y += 13;
    for (const i of same) row(`${clean(i.roomName)}: ${clean(i.itemName)}`, i.after!.condition, `${i.before!.photos.length} / ${i.after!.photos.length}`, clean((i.after as Item).note.trim()));
  }
  d.newPage(); remarksAndAddenda(d, a, clean, `, ${la}`); remarksAndAddenda(d, b, clean, `, ${lb}`); signatures(d, o.redactNames); d.need(290); scale(d); checkSection(d, [{ label: `Record code, ${la}`, i: a }, { label: `Record code, ${lb}`, i: b }], o.redactNames);
  for (const r of refs) if (r.page) { const s = String(r.page); d.put(s, d.w - d.m - d.width(s, 9.5, 'bold'), r.y, { face: 'bold' }, d.pdf.getPage(r.p)); }
  return d.finish((n, t) => [`${clean(addr)}  |  Comparison ${la} and ${lb}`, `Page ${n} of ${t}`], { title: `Comparison ${la} and ${lb}, ${clean(addr)}` });
}
