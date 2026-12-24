import { useState } from 'react';
import type { Inspection, Property } from '../core/types';
import { allPhotos } from '../core/diff';
import { stampNow } from '../core/format';
import { slug } from '../core/templates';
import type { Paper } from '../pdf/layout';
import { db } from '../storage/db';
import { errorText, flush, getState } from './store';
import { Dialog } from './bits';

const defaultPaper = (): Paper => (/-(US|CA|MX|PH)$/i.test(navigator.language) || navigator.language === 'en' ? 'letter' : 'a4');
export function saveFile(data: BlobPart[], name: string, type: string) {
  const u = URL.createObjectURL(new Blob(data, { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60_000);
}

export function PdfDialog({ property, list, onClose }: { property: Property; list: [Inspection] | [Inspection, Inspection]; onClose: () => void }) {
  const [paper, setPaper] = useState<Paper>(defaultPaper), [redact, setRedact] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState<File | null>(null);
  const names = list.some((i) => i.tenants.length), draft = list.some((i) => !i.locked);
  const make = async () => {
    setBusy(true); setErr(''); setDone(null);
    try {
      await flush(); await document.fonts?.ready;
      const now = getState().inspections, cur = list.map((i) => now.find((x) => x.id === i.id) ?? i);
      const [{ inspectionPdf, comparisonPdf }, { loadFonts }] = await Promise.all([import('../pdf/reports'), import('../pdf/fonts')]);
      const blobs = await db.photos(cur.flatMap((i) => allPhotos(i).map((x) => x.photo.id))), o = { paper, redactNames: redact, now: stampNow() };
      const bytes = cur.length === 2 ? await comparisonPdf(property, cur[0], cur[1], blobs, loadFonts(), o) : await inspectionPdf(property, cur[0], blobs, loadFonts(), o);
      const name = `${slug(`${property.unit} ${redact ? '' : property.address}`) || 'inspection'}-${cur.length === 2 ? `comparison-${cur[0].date}-${cur[1].date}` : `${slug(cur[0].type)}-${cur[0].date}`}${redact ? '-no-names' : ''}.pdf`;
      const f = new File([bytes as Uint8Array<ArrayBuffer>], name, { type: 'application/pdf' }); setDone(f); saveFile([f], name, f.type);
    } catch (e) { setErr(`The PDF could not be made. ${errorText(e)}`); }
    setBusy(false);
  };
  const canShare = done && navigator.canShare?.({ files: [done] });
  return (
    <Dialog title={list.length === 2 ? 'Comparison PDF' : 'Inspection PDF'} onClose={onClose}>
      {draft && <p className="hint-box">{list.length === 2 ? 'One of these records is' : 'This record is'} still a draft. The PDF will say so.</p>}
      <fieldset><legend>Paper</legend><div className="seg two-seg">{(['letter', 'a4'] as Paper[]).map((p) => <label key={p} className={paper === p ? 'on' : ''}><input type="radio" name="paper" checked={paper === p} onChange={() => setPaper(p)} />{p === 'letter' ? 'US Letter' : 'A4'}</label>)}</div></fieldset>
      <label className="check"><input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} /><span><b>Leave tenant names off</b><span className="dim">{names ? 'The names you entered are also taken out of notes and remarks. Read the PDF before sending: other names, nicknames or faces in photos are not detected.' : 'No tenant names are entered on this record. Names typed into notes are not detected.'}</span></span></label>
      {err && <p className="err" role="alert">{err}</p>}
      <p role="status" className="help">{busy ? 'Making the PDF. Large photo sets can take a minute.' : done ? `Saved ${done.name} (${(done.size / 1e6).toFixed(1)} MB) to your downloads.` : ''}</p>
      <div className="row end">{canShare && <button type="button" onClick={() => void navigator.share({ files: [done] }).catch(() => {})}>Share…</button>}<button type="button" className="strong" disabled={busy} onClick={make}>{busy ? 'Working…' : done ? 'Make again' : 'Save PDF'}</button></div>
    </Dialog>
  );
}
