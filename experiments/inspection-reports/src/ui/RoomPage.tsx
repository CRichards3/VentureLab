import { useEffect, useRef, useState } from 'react';
import type { Condition, Inspection, Item, PhotoMeta, Room } from '../core/types';
import { fmtCameraTime, fmtDate, fmtStamp, groupHash, plural, shortHash } from '../core/format';
import { CONDITIONS, CONDITION_LABEL, CONDITION_MEANING, TYPE_LABEL } from '../core/labels';
import { itemNudge, roomProgress } from '../core/completeness';
import { noteHint } from '../core/statements';
import { newItem, uniqueName } from '../core/templates';
import { addPhotos, dropOrphans, edit, editItem, errorText, removePhotos } from './store';
import { go } from './router';
import { Bar, Confirm, Dialog, Mark, Photo, Shell, State } from './bits';

const PICK = CONDITIONS.filter((c) => c !== 'not_checked');

export function RoomPage({ inspection: i, room, baseline, focusItem }: { inspection: Inspection; room: Room; baseline?: Inspection; focusItem?: string }) {
  const at = i.rooms.indexOf(room), next = i.rooms[at + 1], g = roomProgress(room), base = baseline?.rooms.find((r) => r.key === room.key), locked = !!i.locked;
  const [dlg, setDlg] = useState<'' | 'item' | 'room' | 'name' | 'scale'>(''), [name, setName] = useState('');
  useEffect(() => { if (focusItem) { const el = document.getElementById(`item-${focusItem}`); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); } }, [focusItem]);
  const addItem = () => { const n = name.trim(); if (!n) return; edit(i.id, (x) => ({ ...x, rooms: x.rooms.map((r) => (r.id === room.id ? { ...r, items: [...r.items, newItem(uniqueName(n, r.items.map((q) => q.name)))] } : r)) })); setName(''); setDlg(''); };
  return (
    <Shell title={room.name} back={`/app/i/${i.id}`} backLabel={`${TYPE_LABEL[i.type]}, ${fmtDate(i.date)}`}
      bar={next ? <a className="btn primary" href={`#/app/i/${i.id}/r/${next.id}`}>Next: {next.name}</a> : <a className="btn primary" href={`#/app/i/${i.id}`}>{locked ? 'Back to the record' : 'Review and finish'}</a>}>
      {locked ? <p className="lead">Locked record, read only.</p> : <Bar value={g.checked} total={g.total} label={`${g.checked} of ${g.total} checked`} />}
      <button type="button" className="linkish" onClick={() => setDlg('scale')}>What the condition words mean</button>
      <div className="items">{room.items.map((it) => <ItemCard key={it.id} i={i} item={it} base={base?.items.find((b) => b.key === it.key)} baseDate={baseline ? fmtDate(baseline.date) : ''} locked={locked} />)}</div>
      {!locked && <div className="row"><button type="button" onClick={() => { setName(''); setDlg('item'); }}>Add an item</button><button type="button" onClick={() => { setName(room.name); setDlg('name'); }}>Rename room</button><button type="button" onClick={() => setDlg('room')}>Remove room</button></div>}
      {dlg === 'scale' && <Dialog title="Condition words" onClose={() => setDlg('')}><dl className="scale">{CONDITIONS.map((c) => <div key={c}><dt><State c={c} /></dt><dd>{CONDITION_MEANING[c]}</dd></div>)}</dl><p className="help">These describe what is visible on the day. They say nothing about why.</p></Dialog>}
      {(dlg === 'item' || dlg === 'name') && <Dialog title={dlg === 'item' ? 'Add an item' : 'Rename room'} onClose={() => setDlg('')}><form onSubmit={(e) => { e.preventDefault(); if (dlg === 'item') addItem(); else if (name.trim()) { edit(i.id, (x) => ({ ...x, rooms: x.rooms.map((r) => (r.id === room.id ? { ...r, name: uniqueName(name.trim(), x.rooms.filter((q) => q.id !== room.id).map((q) => q.name)) } : r)) })); setDlg(''); } }}><label htmlFor="nm">Name<input id="nm" value={name} autoFocus onChange={(e) => setName(e.target.value)} /></label><div className="row end"><button type="button" onClick={() => setDlg('')}>Cancel</button><button type="submit" className="strong">{dlg === 'item' ? 'Add' : 'Save'}</button></div></form></Dialog>}
      {dlg === 'room' && <Confirm title={`Remove ${room.name}?`} action="Remove room" onClose={() => setDlg('')} onYes={async () => { const ids = room.items.flatMap((x) => x.photos.map((p) => p.id)); edit(i.id, (x) => ({ ...x, rooms: x.rooms.filter((r) => r.id !== room.id) })); await dropOrphans(ids); go(`/app/i/${i.id}`, true); }}><p>This removes the room, its notes and {plural(g.photos, 'photo')} from this inspection.</p></Confirm>}
    </Shell>
  );
}

function ItemCard({ i, item, base, baseDate, locked }: { i: Inspection; item: Item; base?: Item; baseDate: string; locked: boolean }) {
  const [noteOpen, setNoteOpen] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [view, setView] = useState<PhotoMeta | null>(null), [earlier, setEarlier] = useState<PhotoMeta | null>(null), [rm, setRm] = useState(false);
  const cam = useRef<HTMLInputElement>(null), file = useRef<HTMLInputElement>(null), matchId = useRef<string | undefined>(undefined);
  const nudge = locked ? null : itemNudge(item, base), hint = locked ? null : noteHint(item.note), showNote = noteOpen || !!item.note || ['marked', 'damaged', 'missing'].includes(item.condition), hid = `h-${item.id}`;
  const add = async (list: FileList | null) => {
    if (!list?.length) return; const files = [...list], m = matchId.current; matchId.current = undefined; setBusy(true); setErr('');
    try { await addPhotos(i.id, item.id, files, m); setEarlier(null); } catch (e) { setErr(errorText(e)); }
    setBusy(false); if (cam.current) cam.current.value = ''; if (file.current) file.current.value = '';
  };
  const set = (c: Condition) => editItem(i.id, item.id, (x) => ({ ...x, condition: x.condition === c ? 'not_checked' : c }));
  return (
    <section className="item" id={`item-${item.id}`} tabIndex={-1} aria-labelledby={hid}>
      <div className="item-head"><h2 id={hid}>{item.name}</h2>{locked ? (item.view ? <span className="dim">Photo only</span> : <State c={item.condition} />) : <button type="button" className="linkish" onClick={() => setRm(true)} aria-label={`Remove ${item.name} from the list`}>Remove</button>}</div>
      {base && !locked && <div className="earlier">{base.photos[0] && <button type="button" className="thumb" onClick={() => setEarlier(base.photos[0])} aria-label={`Open the ${baseDate} photo of ${item.name}`}><Photo p={base.photos[0]} alt="" /></button>}<div><span className="dim">{base.view ? `Earlier photo, ${baseDate}` : baseDate}</span>{!base.view && <State c={base.condition} />}{base.note && <span className="dim">{base.note}</span>}</div></div>}
      {!locked && !item.view && <div className="conds" role="group" aria-label={`Condition of ${item.name}`}>{PICK.map((c) => <button type="button" key={c} aria-pressed={item.condition === c} onClick={() => set(c)}><Mark c={c} size={16} />{CONDITION_LABEL[c]}</button>)}</div>}
      {item.photos.length > 0 && <div className="thumbs">{item.photos.map((p, k) => <button type="button" className="thumb" key={p.id} onClick={() => setView(p)} aria-label={`Open photo ${k + 1} of ${item.name}`}><Photo p={p} alt="" /></button>)}</div>}
      {!locked && <div className="shots"><button type="button" className="cam" disabled={busy} onClick={() => cam.current?.click()}><svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true"><path d="M1.5 4h4l1.8-2.5h7.4L16.5 4h4v12.5h-19z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="11" cy="9.8" r="3.6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>{busy ? 'Saving…' : 'Take photo'}</button><button type="button" disabled={busy} onClick={() => file.current?.click()} aria-label={`Files: choose photos of ${item.name}`}>Files</button>{!showNote && <button type="button" onClick={() => setNoteOpen(true)} aria-label={`Note: add one for ${item.name}`}>Note</button>}
        <input ref={cam} hidden type="file" accept="image/*" capture="environment" data-kind="camera" aria-label={`Take a photo of ${item.name}`} onChange={(e) => void add(e.target.files)} /><input ref={file} hidden type="file" accept="image/*" multiple data-kind="files" aria-label={`Choose photos of ${item.name}`} onChange={(e) => void add(e.target.files)} /></div>}
      {err && <p className="err" role="alert">{err}</p>}
      {locked ? item.note && <p className="note">{item.note}</p> : showNote && <label className="notebox" htmlFor={`n-${item.id}`}>Note<textarea id={`n-${item.id}`} rows={2} autoFocus={noteOpen && !item.note} value={item.note} placeholder="What, where, how big" onChange={(e) => { const v = e.target.value; editItem(i.id, item.id, (x) => ({ ...x, note: v }), 400); }} /></label>}
      {hint && <p className="help" role="status">{hint}</p>}
      {nudge && nudge.kind !== 'unchecked' && <p className="nudge">{nudge.text}</p>}
      {earlier && <Dialog wide title={`${item.name}, ${baseDate}`} onClose={() => setEarlier(null)}><Photo p={earlier} alt={`${item.name} on ${baseDate}`} className="full" /><p className="help">Stand where this was taken and frame it the same way. The new photo will be paired with this one.</p>{base!.photos.length > 1 && <div className="thumbs">{base!.photos.map((p, k) => <button type="button" className={`thumb${p.id === earlier.id ? ' on' : ''}`} key={p.id} onClick={() => setEarlier(p)} aria-label={`Earlier photo ${k + 1}`}><Photo p={p} alt="" /></button>)}</div>}
        {err && <p className="err" role="alert">{err}</p>}<div className="row end"><button type="button" onClick={() => { matchId.current = earlier.id; file.current?.click(); }}>Choose file</button><button type="button" className="strong" disabled={busy} onClick={() => { matchId.current = earlier.id; cam.current?.click(); }}>{busy ? 'Saving…' : 'Take matching photo'}</button></div></Dialog>}
      {view && <PhotoDialog p={view} title={item.name} onClose={() => setView(null)} onRemove={locked ? undefined : async () => { await removePhotos(i.id, item.id, [view.id]); setView(null); }} />}
      {rm && <Confirm title={`Remove ${item.name}?`} action="Remove item" onClose={() => setRm(false)} onYes={async () => { const ids = item.photos.map((p) => p.id); edit(i.id, (x) => ({ ...x, rooms: x.rooms.map((r) => ({ ...r, items: r.items.filter((q) => q.id !== item.id) })) })); await dropOrphans(ids); }}><p>Use this when the item does not exist here. {item.photos.length ? `Its ${plural(item.photos.length, 'photo')} will be deleted too.` : ''} If it should be here but is not, record it as Missing instead.</p></Confirm>}
    </section>
  );
}

export function PhotoDialog({ p, title, onClose, onRemove }: { p: PhotoMeta; title: string; onClose: () => void; onRemove?: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  return (
    <Dialog wide title={title} onClose={onClose}><Photo p={p} alt={title} className="full" />
      <dl className="facts"><div><dt>Added</dt><dd>{fmtStamp(p.added)} <span className="dim">(this device's clock)</span></dd></div><div><dt>Camera date</dt><dd>{p.cameraTime ? fmtCameraTime(p.cameraTime) : 'Not in the file'}</dd></div><div><dt>Stored copy</dt><dd>{p.width} × {p.height}, {Math.max(1, Math.round(p.bytes / 1024))} KB</dd></div><div><dt>SHA-256</dt><dd><code className="code" title={shortHash(p.sha256)}>{groupHash(p.sha256)}</code></dd></div></dl>
      {onRemove && <div className="row end">{sure ? <><span>Delete this photo?</span><button type="button" onClick={() => setSure(false)}>Keep</button><button type="button" className="strong" onClick={() => void onRemove()}>Delete</button></> : <button type="button" onClick={() => setSure(true)}>Delete photo</button>}</div>}
    </Dialog>
  );
}
