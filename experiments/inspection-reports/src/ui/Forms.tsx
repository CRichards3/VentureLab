import { useState, type FormEvent } from 'react';
import type { InspectionType, Property, Room } from '../core/types';
import { fmtDate, todayLocal } from '../core/format';
import { TYPE_LABEL } from '../core/labels';
import { ROOM_TEMPLATES, newInspection, roomFromTemplate, roomsFromBaseline, uid } from '../core/templates';
import { addInspection, errorText, saveProperty, useStore } from './store';
import { go } from './router';
import { Shell } from './bits';

export function NewProperty() {
  const [address, setA] = useState(''), [unit, setU] = useState(''), [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!address.trim()) { setErr('Enter the street address.'); document.getElementById('addr')?.focus(); return; }
    const now = new Date().toISOString(), p: Property = { id: uid(), address: address.trim(), unit: unit.trim(), createdAt: now, updatedAt: now };
    try { await saveProperty(p); go(`/app/p/${p.id}/new`, true); } catch (x) { setErr(errorText(x)); }
  };
  return (
    <Shell title="Add a property" back="/app" backLabel="Properties" bar={<button type="submit" form="np" className="primary">Next: set up the inspection</button>}>
      <form id="np" onSubmit={submit} noValidate>
        <label htmlFor="addr">Street address<input id="addr" value={address} onChange={(e) => { setA(e.target.value); setErr(''); }} autoComplete="off" aria-invalid={!!err} aria-describedby={err ? 'addr-e' : undefined} /></label>
        {err && <p className="err" id="addr-e" role="alert">{err}</p>}
        <label htmlFor="unit">Unit (optional)<input id="unit" value={unit} onChange={(e) => setU(e.target.value)} autoComplete="off" placeholder="Unit 3" /></label>
      </form>
    </Shell>
  );
}

const DEFAULTS: Record<string, number> = { living: 1, kitchen: 1, bedroom: 1, bathroom: 1 };

export function NewInspection({ property }: { property: Property }) {
  const s = useStore(), prior = s.inspections.filter((i) => i.propertyId === property.id && i.rooms.length).sort((a, b) => b.date.localeCompare(a.date));
  const [type, setType] = useState<InspectionType>(prior.some((i) => i.type === 'move_in') ? 'move_out' : 'move_in');
  const [date, setDate] = useState(todayLocal()), [inspector, setI] = useState(s.inspector), [tenants, setT] = useState(prior[0] && !prior[0].sample ? prior[0].tenants.join('\n') : '');
  const [base, setBase] = useState((prior.find((i) => i.type === 'move_in') ?? prior[0])?.id ?? ''), [n, setN] = useState<Record<string, number>>(DEFAULTS), [err, setErr] = useState('');
  const count = Object.values(n).reduce((a, b) => a + b, 0), step = (id: string, d: number) => setN({ ...n, [id]: Math.min(9, Math.max(0, (n[id] ?? 0) + d)) });
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!date) return setErr('Set the date of the visit.'); if (!base && !count) return setErr('Pick at least one room.');
    const from = prior.find((i) => i.id === base); let rooms: Room[] = [];
    if (from) rooms = roomsFromBaseline(from); else for (const t of ROOM_TEMPLATES) for (let k = 0; k < (n[t.id] ?? 0); k++) rooms.push(roomFromTemplate(t, rooms));
    const i = newInspection({ propertyId: property.id, type, date, inspector: inspector.trim(), tenants: tenants.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean), rooms, ...(from ? { baselineId: from.id } : {}) });
    try { await addInspection(i); void navigator.storage?.persist?.(); go(`/app/i/${i.id}`, true); } catch (x) { setErr(errorText(x)); }
  };
  return (
    <Shell title="New inspection" back={`/app/p/${property.id}`} backLabel={property.unit || property.address} bar={<button type="submit" form="ni" className="primary">Start the inspection</button>}>
      <form id="ni" onSubmit={submit} noValidate>
        <fieldset><legend>Type of visit</legend><div className="seg three">{(Object.keys(TYPE_LABEL) as InspectionType[]).map((t) => <label key={t} className={type === t ? 'on' : ''}><input type="radio" name="type" checked={type === t} onChange={() => setType(t)} />{TYPE_LABEL[t]}</label>)}</div></fieldset>
        <label htmlFor="date">Date of the visit<input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label htmlFor="insp">Your name (optional)<input id="insp" value={inspector} onChange={(e) => setI(e.target.value)} autoComplete="name" /></label>
        <label htmlFor="ten">Tenant names, one per line (optional)<textarea id="ten" rows={2} value={tenants} onChange={(e) => setT(e.target.value)} aria-describedby="ten-h" /></label>
        <p className="help" id="ten-h">You can leave names off any PDF later.</p>
        <fieldset><legend>Rooms</legend>
          {prior.length > 0 && <div className="choices">
            {prior.map((i) => <label key={i.id} className={base === i.id ? 'on' : ''}><input type="radio" name="base" checked={base === i.id} onChange={() => setBase(i.id)} /><span><b>Same rooms and items as {TYPE_LABEL[i.type].toLowerCase()}, {fmtDate(i.date)}</b><span className="dim">Earlier photos appear next to each item, so you can stand in the same spot.</span></span></label>)}
            <label className={base ? '' : 'on'}><input type="radio" name="base" checked={!base} onChange={() => setBase('')} /><span><b>Choose rooms again</b></span></label></div>}
          {!base && <ul className="steppers">{ROOM_TEMPLATES.map((t) => <li key={t.id}><span><b>{t.name}</b><span className="dim">{t.items.length} items</span></span>
            <span className="stepper"><button type="button" onClick={() => step(t.id, -1)} disabled={!n[t.id]} aria-label={`One fewer: ${t.name}`}>−</button><output aria-label={`${t.name} count`}>{n[t.id] ?? 0}</output><button type="button" onClick={() => step(t.id, 1)} aria-label={`One more: ${t.name}`}>+</button></span></li>)}</ul>}
        </fieldset>
        {err && <p className="err" role="alert">{err}</p>}
      </form>
    </Shell>
  );
}
