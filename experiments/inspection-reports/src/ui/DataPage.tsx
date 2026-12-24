import { useEffect, useRef, useState } from 'react';
import { backupParts, parseBackup, planMerge, type ImportReport } from '../core/backup';
import { fmtStamp, plural, stampNow, todayLocal } from '../core/format';
import { db } from '../storage/db';
import { errorText, flush, getState, loadAll, noteBackup, useStore, wipe } from './store';
import { saveFile } from './PdfDialog';
import { Dialog, Shell } from './bits';

export function DataPage() {
  const s = useStore(), [est, setEst] = useState(''), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(''), [inc, setInc] = useState<ImportReport | null>(null), [del, setDel] = useState(false), [word, setWord] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { void navigator.storage?.estimate?.().then((e) => setEst(`About ${((e.usage ?? 0) / 1e6).toFixed(1)} MB used. The browser allows roughly ${((e.quota ?? 0) / 1e9).toFixed(0)} GB.`)).catch(() => {}); }, [s.inspections, s.properties]);
  const run = async (what: string, fn: () => Promise<string>) => { setBusy(what); setErr(''); setMsg(''); try { setMsg(await fn()); } catch (e) { setErr(errorText(e)); } setBusy(''); };
  const exportAll = () => run('export', async () => { await flush(); const d = await db.all(), at = stampNow(); const name = `asfound-backup-${todayLocal()}.json`; saveFile([...backupParts(d, at.utc)], name, 'application/json'); await noteBackup(at.utc); return `Saved ${name}: ${plural(d.properties.length, 'property', 'properties')}, ${plural(d.inspections.length, 'inspection')}, ${plural(d.photos.length, 'photo')}.`; });
  const read = (f?: File) => f && run('read', async () => { const r = await parseBackup(await f.text()); setInc(r); return ''; }).finally(() => { if (file.current) file.current.value = ''; });
  const restore = () => inc && run('import', async () => {
    await flush(); const now = getState(), plan = planMerge({ properties: now.properties, inspections: now.inspections, photoIds: new Set((await db.photoIds()) as string[]) }, inc.dataset);
    await db.write(plan.write); await loadAll(); setInc(null);
    return `Restored. ${plural(plan.added, 'inspection')} added, ${plan.updated} updated, ${plan.kept} already here and left alone.`;
  });
  return (
    <Shell title="Your data" back="/app" backLabel="Properties">
      <p>Every property, note and photo is stored in this browser on this device. Nothing is sent anywhere. That also means nobody can recover it for you, and clearing the browser's data deletes it.</p>
      <section className="panel"><h2>Backup</h2><p>One JSON file with everything in it, photos included. Keep a copy somewhere other than this device.</p><p className="help">{s.lastBackup ? `Last backup: ${fmtStamp({ utc: s.lastBackup, offsetMin: -new Date().getTimezoneOffset() })}.` : 'No backup saved yet.'} {est}</p><button type="button" className="strong" disabled={!!busy || !s.properties.length} onClick={exportAll}>{busy === 'export' ? 'Preparing…' : 'Save a backup file'}</button></section>
      <section className="panel"><h2>Restore</h2><p>Adds what is in a backup file to this device. Locked records already here are never replaced.</p><button type="button" disabled={!!busy} onClick={() => file.current?.click()}>{busy === 'read' ? 'Reading…' : 'Choose a backup file'}</button><input ref={file} hidden type="file" accept=".json,application/json" aria-label="Backup file" data-kind="backup" onChange={(e) => void read(e.target.files?.[0])} /></section>
      {msg && <p role="status" className="hint-box">{msg}</p>}{err && <p className="err" role="alert">{err}</p>}
      <section className="panel"><h2>Delete everything</h2><p>Removes all properties, inspections, photos and settings from this device.</p><button type="button" onClick={() => { setWord(''); setDel(true); }}>Delete everything</button></section>
      <p className="help">The file is not encrypted. It holds addresses, names and photos of someone's home, so treat it that way.</p>
      {inc && <Dialog title="Restore this backup?" onClose={() => setInc(null)}><p>{plural(inc.dataset.properties.length, 'property', 'properties')}, {plural(inc.dataset.inspections.length, 'inspection')} and {plural(inc.dataset.photos.length, 'photo')}.</p>{inc.badPhotos + inc.missingPhotos > 0 ? <p className="err">{inc.badPhotos > 0 && `${plural(inc.badPhotos, 'photo')} ${inc.badPhotos === 1 ? 'does' : 'do'} not match the hash recorded for ${inc.badPhotos === 1 ? 'it' : 'them'}. `}{inc.missingPhotos > 0 && `${plural(inc.missingPhotos, 'photo')} ${inc.missingPhotos === 1 ? 'is' : 'are'} missing from the file. `}You can still restore; "Check this record" will report the difference.</p> : <p>All photos match their recorded hashes.</p>}<div className="row end"><button type="button" onClick={() => setInc(null)}>Cancel</button><button type="button" className="strong" disabled={!!busy} onClick={restore}>{busy ? 'Restoring…' : 'Restore'}</button></div></Dialog>}
      {del && <Dialog title="Delete everything?" onClose={() => setDel(false)}><p>There is no undo. Save a backup first if you may need any of it.</p><label htmlFor="dw">Type DELETE to confirm<input id="dw" value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} /></label><div className="row end"><button type="button" onClick={() => setDel(false)}>Cancel</button><button type="button" className="strong" disabled={word.trim().toUpperCase() !== 'DELETE' || !!busy} onClick={() => void run('wipe', async () => { await wipe(); setDel(false); return 'Everything has been deleted from this device.'; })}>Delete everything</button></div></Dialog>}
    </Shell>
  );
}
