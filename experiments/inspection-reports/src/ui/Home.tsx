import { useState } from 'react';
import { fmtDate, plural } from '../core/format';
import { TYPE_LABEL } from '../core/labels';
import { progress } from '../core/completeness';
import { SAMPLE_PROPERTY } from '../demo/build';
import { db } from '../storage/db';
import { errorText, loadAll, useStore } from './store';
import { go } from './router';
import { Scope, Shell } from './bits';

export async function openSample() {
  const { makeSample } = await import('../demo/pictures');
  await db.write(await makeSample()); await loadAll();
}

export function Home() {
  const s = useStore(), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const props = [...s.properties].sort((a, b) => a.address.localeCompare(b.address, undefined, { numeric: true }) || a.unit.localeCompare(b.unit, undefined, { numeric: true }));
  const sample = async () => { setBusy(true); setErr(''); try { await openSample(); go(`/app/p/${SAMPLE_PROPERTY}`); } catch (e) { setErr(errorText(e)); } setBusy(false); };
  const real = s.inspections.some((i) => !i.sample), stale = real && (!s.lastBackup || s.inspections.some((i) => !i.sample && i.updatedAt > s.lastBackup!));
  return (
    <Shell title="Properties" bar={<a className="btn primary" href="#/app/new">Add a property</a>}>
      {!props.length && <div className="empty"><p>No properties yet. Add the unit you are standing in, or open the sample unit to see a finished move-in, move-out and comparison.</p></div>}
      <ul className="list">
        {props.map((p) => {
          const list = s.inspections.filter((i) => i.propertyId === p.id).sort((a, b) => b.date.localeCompare(a.date)), last = list[0];
          return <li key={p.id}><a href={`#/app/p/${p.id}`}><span className="list-main"><b>{p.unit || p.address}</b>{p.unit && <span>{p.address}</span>}
            <span className="dim">{last ? `${plural(list.length, 'inspection')}. Latest: ${TYPE_LABEL[last.type].toLowerCase()}, ${fmtDate(last.date)}${last.locked ? '' : `, draft, ${progress(last).checked} of ${progress(last).total} checked`}` : 'No inspections yet'}</span></span>{p.sample && <span className="tag">Sample</span>}</a></li>;
        })}
      </ul>
      {!props.some((p) => p.id === SAMPLE_PROPERTY) && <button type="button" onClick={sample} disabled={busy}>{busy ? 'Opening the sample…' : 'Open the sample unit'}</button>}
      {err && <p className="err" role="alert">{err}</p>}
      {stale && <p className="hint-box"><b>{s.lastBackup ? 'There are changes since your last backup.' : 'These records exist only on this device.'}</b> If the browser clears its data they are gone. <a href="#/app/data">Save a backup file</a></p>}
      <p><a href="#/app/data">Backup, restore and delete</a></p>
      <Scope />
    </Shell>
  );
}
