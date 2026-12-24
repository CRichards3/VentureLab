import { useState } from 'react';
import type { Property } from '../core/types';
import { fmtDate, plural } from '../core/format';
import { TYPE_LABEL } from '../core/labels';
import { progress } from '../core/completeness';
import { orderPair } from '../core/diff';
import { removeProperty, saveProperty, useStore } from './store';
import { go } from './router';
import { Confirm, Dialog, Shell } from './bits';

export function PropertyPage({ property: p }: { property: Property }) {
  const s = useStore(), list = s.inspections.filter((i) => i.propertyId === p.id).sort((a, b) => a.date.localeCompare(b.date) || a.updatedAt.localeCompare(b.updatedAt));
  const [del, setDel] = useState(false), [ed, setEd] = useState(false), [a, setA] = useState(p.address), [u, setU] = useState(p.unit);
  const mi = list.find((i) => i.type === 'move_in') ?? list[0], [one, setOne] = useState(mi?.id ?? ''), [two, setTwo] = useState([...list].reverse().find((i) => i.id !== mi?.id)?.id ?? '');
  const x = list.find((i) => i.id === one), y = list.find((i) => i.id === two), ok = x && y && x.id !== y.id;
  const opt = (id: string, label: string, v: string, f: (s: string) => void) => <label htmlFor={id}>{label}<select id={id} value={v} onChange={(e) => f(e.target.value)}>{list.map((i) => <option key={i.id} value={i.id}>{TYPE_LABEL[i.type]}, {fmtDate(i.date)}{i.locked ? '' : ' (draft)'}</option>)}</select></label>;
  return (
    <Shell title={p.unit || p.address} back="/app" backLabel="Properties" bar={<a className="btn primary" href={`#/app/p/${p.id}/new`}>New inspection</a>}>
      {p.unit && <p className="lead">{p.address}</p>}
      {p.sample && <p className="hint-box">This is a made-up unit with made-up people. The photos are computer-drawn. Both records are locked; start a new inspection to try recording.</p>}
      <h2>Inspections</h2>
      {!list.length && <div className="empty"><p>None yet. Start with a move-in record, ideally before anyone brings furniture in.</p></div>}
      <ul className="list">{list.map((i) => { const g = progress(i); return <li key={i.id}><a href={`#/app/i/${i.id}`}><span className="list-main"><b>{TYPE_LABEL[i.type]}, {fmtDate(i.date)}</b><span className="dim">{i.locked ? 'Locked' : 'Draft'}. {g.checked} of {g.total} checked, {plural(g.photos, 'photo')}</span></span></a></li>; })}</ul>
      {list.length > 1 && <section className="panel"><h2>Compare two inspections</h2><div className="two">{opt('c1', 'First', one, setOne)}{opt('c2', 'Second', two, setTwo)}</div>
        <button type="button" className="strong" disabled={!ok} onClick={() => { const [q, r] = orderPair(x!, y!); go(`/app/compare/${q.id}/${r.id}`); }}>Compare</button>{!ok && <p className="help">Choose two different inspections.</p>}</section>}
      <div className="row"><button type="button" onClick={() => setEd(true)}>Edit address</button><button type="button" onClick={() => setDel(true)}>Delete property</button></div>
      {ed && <Dialog title="Edit address" onClose={() => setEd(false)}><form onSubmit={async (e) => { e.preventDefault(); if (!a.trim()) return; await saveProperty({ ...p, address: a.trim(), unit: u.trim(), updatedAt: new Date().toISOString() }); setEd(false); }}>
        <label htmlFor="ea">Street address<input id="ea" value={a} required onChange={(e) => setA(e.target.value)} /></label><label htmlFor="eu">Unit<input id="eu" value={u} onChange={(e) => setU(e.target.value)} /></label>
        <p className="help">Locked records keep the address they were locked with.</p><div className="row end"><button type="button" onClick={() => setEd(false)}>Cancel</button><button type="submit" className="strong">Save</button></div></form></Dialog>}
      {del && <Confirm title="Delete this property?" action="Delete it" onClose={() => setDel(false)} onYes={async () => { await removeProperty(p); go('/app', true); }}><p>This removes {p.unit || p.address}, {plural(list.length, 'inspection')} and every photo in them from this device. There is no undo unless you have a backup file.</p></Confirm>}
    </Shell>
  );
}
