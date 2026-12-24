import { useState } from 'react';
import type { Inspection, Property } from '../core/types';
import { fmtDate, fmtStamp, groupHash, plural, stampNow } from '../core/format';
import { TYPE_LABEL } from '../core/labels';
import { allPhotos, lockBlockers, nudges, progress, roomProgress } from '../core/completeness';
import { orderPair } from '../core/diff';
import { ROOM_TEMPLATES, roomFromTemplate, uid } from '../core/templates';
import { checkIntegrity, lockInspection, placeOf, type IntegrityResult } from '../core/seal';
import { noteHint } from '../core/statements';
import { db } from '../storage/db';
import { edit, flush, getState, removeInspection, replaceInspection, useStore } from './store';
import { go } from './router';
import { Bar, Confirm, Dialog, Scope, Shell } from './bits';
import { PdfDialog } from './PdfDialog';

export function InspectionPage({ inspection: i, property, baseline }: { inspection: Inspection; property: Property; baseline?: Inspection }) {
  const s = useStore(), [dlg, setDlg] = useState<'' | 'pdf' | 'lock' | 'del' | 'rooms' | 'add'>(''), [all, setAll] = useState(false), [chk, setChk] = useState<IntegrityResult | 'busy' | null>(null);
  const g = progress(i), ns = nudges(i, baseline), title = `${TYPE_LABEL[i.type]}, ${fmtDate(i.date)}`, blockers = lockBlockers(i), place = placeOf(i, property);
  const others = s.inspections.filter((x) => x.propertyId === i.propertyId && x.id !== i.id).sort((a, b) => a.date.localeCompare(b.date)), other = baseline ?? others[0];
  const next = i.rooms.find((r) => r.items.some((it) => !it.view && it.condition === 'not_checked'));
  const compare = other && (() => { const [a, b] = orderPair(i, other); return `#/app/compare/${a.id}/${b.id}`; })();
  const verify = async () => { setChk('busy'); setChk(await checkIntegrity(i, await db.photos(allPhotos(i).map((x) => x.photo.id)))); };
  const bar = i.locked ? <><button type="button" onClick={() => setDlg('pdf')} className="primary">Make PDF</button>{compare && <a className="btn" href={compare}>Compare</a>}</>
    : <>{next ? <a className="btn primary" href={`#/app/i/${i.id}/r/${next.id}`}>{g.checked ? 'Continue' : 'Start'}: {next.name}</a> : <button type="button" className="primary" onClick={() => setDlg('lock')}>Finish and lock</button>}</>;
  return (
    <Shell title={title} back={`/app/p/${property.id}`} backLabel={property.unit || property.address} bar={bar}>
      <p className="lead">{[place.unit, place.address].filter(Boolean).join(', ')}</p>
      {i.locked ? <section className="panel" aria-label="Lock status"><p><b>Locked {fmtStamp(i.locked.at)}</b></p><p className="help">Conditions, notes and photos can no longer be changed here. Send the PDF to the other side now: the code below only means something if they hold a copy that shows it.</p><code className="code">{groupHash(i.locked.fingerprint)}</code>
        <div className="row"><button type="button" onClick={verify} disabled={chk === 'busy'}>{chk === 'busy' ? 'Checking…' : 'Check this record'}</button></div>
        {chk && chk !== 'busy' && <p role="status" className={chk.ok ? 'help' : 'err'}>{chk.ok ? `Matches. The record code and all ${plural(chk.checked, 'photo hash', 'photo hashes')} are the same as when it was locked.` : `Does not match. ${chk.recordOk ? '' : 'The record differs from its code. '}${chk.badPhotos.length ? `${plural(chk.badPhotos.length, 'photo')} changed. ` : ''}${chk.missingPhotos.length ? `${plural(chk.missingPhotos.length, 'photo file')} missing.` : ''}`}</p>}</section>
        : <Bar value={g.checked} total={g.total} label={`${g.checked} of ${g.total} items checked, ${plural(g.photos, 'photo')}`} />}
      <h2>Rooms</h2>
      <ul className="list rooms">{i.rooms.map((r) => { const q = roomProgress(r); return <li key={r.id}><a href={`#/app/i/${i.id}/r/${r.id}`}><span className="list-main"><b>{r.name}</b><span className="dim">{q.checked === q.total ? `All ${q.total} checked` : `${q.checked} of ${q.total} checked`}, {plural(q.photos, 'photo')}</span></span>{!i.locked && <span className="mini" aria-hidden="true"><span style={{ width: `${q.percent}%` }} /></span>}</a></li>; })}</ul>
      {!i.locked && <button type="button" onClick={() => setDlg('rooms')}>Add a room</button>}
      {!i.locked && g.checked > 0 && ns.length > 0 && <section><h2>Still open ({ns.length})</h2><ul className="nudges">{(all ? ns : ns.slice(0, 5)).map((n) => <li key={n.itemId}><a href={`#/app/i/${i.id}/r/${n.roomId}/${n.itemId}`}><b>{n.roomName}: {n.itemName}</b><span>{n.text}</span></a></li>)}</ul>{ns.length > 5 && <button type="button" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${ns.length}`}</button>}</section>}
      {!i.locked && <Details i={i} />}
      {i.locked && i.tenantRemarks && <section><h2>Remarks by the tenant or representative</h2><p className="quote">{i.tenantRemarks}</p></section>}
      {i.locked && <section><h2>Added after locking</h2>{!i.addenda.length && <p className="help">Nothing added. Use this for later comments from either side. Each one is dated and kept apart from the locked record.</p>}{i.addenda.map((a) => <div key={a.id} className="quote"><b>{a.by === 'tenant' ? 'Tenant or representative' : 'Landlord or agent'}, {fmtStamp(a.at)}</b><p>{a.text}</p></div>)}<button type="button" onClick={() => setDlg('add')}>Add a dated note</button></section>}
      {!i.locked && <section className="panel"><h2>Finish</h2><p>Locking fixes every condition, note and photo and gives the record a code. You can still add dated notes afterwards.</p><div className="row"><button type="button" className={next ? '' : 'strong'} disabled={!!blockers.length} onClick={() => setDlg('lock')}>Finish and lock</button><button type="button" onClick={() => setDlg('pdf')}>Draft PDF</button></div>{blockers.map((b) => <p key={b} className="help">{b}</p>)}</section>}
      <div className="row"><button type="button" onClick={() => setDlg('del')}>Delete inspection</button></div>
      <Scope />
      {dlg === 'pdf' && <PdfDialog property={property} list={[i]} onClose={() => setDlg('')} />}
      {dlg === 'del' && <Confirm title="Delete this inspection?" action="Delete it" onClose={() => setDlg('')} onYes={async () => { await removeInspection(i); go(`/app/p/${property.id}`, true); }}><p>{title} and its {plural(g.photos, 'photo')} will be removed from this device. There is no undo unless you have a backup file.</p></Confirm>}
      {dlg === 'lock' && <Confirm title="Finish and lock?" action="Lock the record" onClose={() => setDlg('')} onYes={async () => { await flush(); const cur = getState().inspections.find((x) => x.id === i.id)!; await replaceInspection(await lockInspection(cur, property, stampNow())); window.scrollTo(0, 0); }}>
        <p>After this, nothing in the record can be changed.</p>{ns.length > 0 ? <><p><b>Still open:</b></p><ul className="plain">{g.total - g.checked > 0 && <li>{plural(g.total - g.checked, 'item')} not checked</li>}{(() => { const m = ns.filter((n) => n.kind === 'photo_of_mark').length, p = ns.filter((n) => n.kind === 'photo' || n.kind === 'photo_to_match').length, t = ns.filter((n) => n.kind === 'note').length; return <>{m > 0 && <li>{plural(m, 'item')} recorded as marked, damaged or missing without a photo</li>}{p > 0 && <li>{plural(p, 'other item')} without a photo</li>}{t > 0 && <li>{plural(t, 'item')} without a note</li>}</>; })()}</ul><p>You can lock anyway. The report lists what was not checked and what has no photo.</p></> : <p>Every item is checked and has a photo.</p>}</Confirm>}
      {dlg === 'rooms' && <Dialog title="Add a room" onClose={() => setDlg('')}><ul className="pick">{ROOM_TEMPLATES.map((t) => <li key={t.id}><button type="button" onClick={() => { edit(i.id, (x) => ({ ...x, rooms: [...x.rooms, roomFromTemplate(t, x.rooms)] })); setDlg(''); }}>{t.name}</button></li>)}</ul></Dialog>}
      {dlg === 'add' && <AddNote i={i} onClose={() => setDlg('')} />}
    </Shell>
  );
}

function Details({ i }: { i: Inspection }) {
  const [ten, setTen] = useState(i.tenants.join('\n'));
  return (
    <details className="panel"><summary>Visit details and tenant remarks</summary>
      <label htmlFor="d1">Date of the visit<input id="d1" type="date" value={i.date} onChange={(e) => e.target.value && edit(i.id, (x) => ({ ...x, date: e.target.value }))} /></label>
      <label htmlFor="d2">Recorded by<input id="d2" value={i.inspector} onChange={(e) => edit(i.id, (x) => ({ ...x, inspector: e.target.value }), 400)} /></label>
      <label htmlFor="d3">Tenant names, one per line<textarea id="d3" rows={2} value={ten} onChange={(e) => { setTen(e.target.value); const t = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); edit(i.id, (x) => ({ ...x, tenants: t }), 400); }} /></label>
      <label htmlFor="d4">Remarks by the tenant or representative<textarea id="d4" rows={4} value={i.tenantRemarks} onChange={(e) => edit(i.id, (x) => ({ ...x, tenantRemarks: e.target.value }), 400)} /></label>
      <p className="help">Write down what they say, in their words. It prints on the report unedited.</p>
    </details>
  );
}

function AddNote({ i, onClose }: { i: Inspection; onClose: () => void }) {
  const [text, setText] = useState(''), [by, setBy] = useState<'landlord' | 'tenant'>('landlord'), hint = by === 'landlord' ? noteHint(text) : null;
  return (
    <Confirm title="Add a dated note" action="Add note" onClose={onClose} onYes={async () => { if (!text.trim()) throw new Error('Write the note first.'); await replaceInspection({ ...i, addenda: [...i.addenda, { id: uid(), by, at: stampNow(), text: text.trim() }], updatedAt: new Date().toISOString() }); }}>
      <fieldset><legend>Who is it from?</legend><div className="seg two-seg">{([['landlord', 'Landlord or agent'], ['tenant', 'Tenant']] as const).map(([k, l]) => <label key={k} className={by === k ? 'on' : ''}><input type="radio" name="by" checked={by === k} onChange={() => setBy(k)} />{l}</label>)}</div></fieldset>
      <label htmlFor="an">Note<textarea id="an" rows={4} value={text} onChange={(e) => setText(e.target.value)} /></label>{hint && <p className="help">{hint}</p>}<p className="help">It cannot be edited after you add it.</p>
    </Confirm>
  );
}
