import { useId, useRef, useState, type ReactNode } from 'react';
import { checkLine, allFacts, wording, type LineCheck, type LineStatus } from '../engine/claims';
import type { Line, Photo, Project, Pt } from '../engine/types';
import type { Edit } from './store';

export const STATUS: Record<LineStatus, { word: string; tone: 'ok' | 'bad' | 'mine' | 'mute' }> = { traced: { word: 'Traced', tone: 'ok' }, copy: { word: 'Not a claim', tone: 'mute' }, confirmed: { word: 'Confirmed by you', tone: 'mine' }, unlinked: { word: 'No fact linked', tone: 'bad' }, blocked: { word: 'Not supported', tone: 'bad' } };
export function Mark({ s, label }: { s: LineStatus; label?: boolean }) {
  const { word, tone } = STATUS[s]; const d = tone === 'ok' ? 'M3 10.5l4.5 4.5L17 5' : tone === 'bad' ? 'M4 4l12 12M16 4L4 16' : tone === 'mine' ? 'M4 16l2-5 8-8 3 3-8 8z' : 'M4 10h12';
  return <span className={`mark ${tone}`}><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden={label ? true : undefined} role={label ? undefined : 'img'} aria-label={label ? undefined : word}><path d={d} fill="none" stroke="currentColor" strokeWidth="3" /></svg>{label && word}</span>;
}
export function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) { const id = useId(); return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}{hint && <p className="hint">{hint}</p>}</div>; }
export function TextField({ label, value, onChange, hint, multi, placeholder }: { label: string; value: string; onChange: (v: string) => void; hint?: string; multi?: number; placeholder?: string }) { return <Field label={label} hint={hint}>{(id) => (multi ? <textarea id={id} rows={multi} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />)}</Field>; }

export const setLine = (p: Project, sceneId: string, lineId: string, f: (l: Line) => Line): Project => ({ ...p, scenes: p.scenes.map((s) => (s.id !== sceneId ? s : { ...s, lines: s.lines.map((l) => (l.id === lineId ? f(l) : l)) })) });

/** One on-screen line with its evidence underneath. Used in the scene inspector and in the claims list. */
export function LineEditor({ p, sceneId, line, edit, name }: { p: Project; sceneId: string; line: Line; edit: Edit; name: string }) {
  const c: LineCheck = checkLine(line, sceneId, p); const [note, setNote] = useState(line.confirmed?.note ?? ''); const [own, setOwn] = useState(false); const facts = allFacts(p).filter((f) => !f.id.startsWith('ref:') || line.factIds.includes(f.id)); const up = (f: (l: Line) => Line, tag = '') => edit((q) => setLine(q, sceneId, line.id, f), tag); const open = c.status === 'blocked' || c.status === 'unlinked'; const hints = [...new Set(c.issues.map((i) => i.suggest).filter((x): x is string => !!x))];
  return <div className={`line ${open ? 'open' : ''}`} data-status={c.status} data-line={line.id}>
    <TextField label={name} value={line.text} onChange={(v) => up((l) => ({ ...l, text: v }), `t${line.id}`)} />
    {line.sub !== undefined && <TextField label="Small text" value={line.sub} onChange={(v) => up((l) => ({ ...l, sub: v }), `s${line.id}`)} />}
    <div className="trace"><Mark s={c.status} label />{c.facts.map((f) => <span className="fact-chip" key={f.id}>{f.label}: {f.value}<button aria-label={`Unlink ${f.label}`} onClick={() => up((l) => ({ ...l, factIds: l.factIds.filter((x) => x !== f.id) }))}>×</button></span>)}
      <label className="vh" htmlFor={`link-${line.id}`}>Link a fact to {name}</label><select id={`link-${line.id}`} className="linker" value="" onChange={(e) => { const v = e.target.value; if (v) up((l) => ({ ...l, factIds: [...new Set([...l.factIds, v])] })); }}><option value="">Link a fact…</option>{facts.filter((f) => !line.factIds.includes(f.id)).map((f) => <option key={f.id} value={f.id}>{f.label}: {f.value}</option>)}</select></div>
    {c.issues.map((i, k) => <p className="issue" key={k}>{i.message}</p>)}
    {c.status === 'unlinked' && <p className="issue">{c.notes.length ? c.notes.join(' ') : 'No fact says this yet. Link one, or confirm it yourself.'}</p>}
    {!open && c.notes.map((x, k) => <p className="note" key={k}>{x}</p>)}
    {hints.map((h) => { const f = facts.find((x) => x.id === h); return f && <button key={h} className="btn small" onClick={() => up((l) => ({ ...l, factIds: [...l.factIds, h] }))}>Link “{f.label}: {f.value}”</button>; })}
    {open && !own && <button className="btn small ghost" onClick={() => setOwn(true)}>I can back this up myself</button>}
    {open && own && <div className="own"><TextField label="How do you know it is true?" value={note} onChange={setNote} multi={2} hint="Kept in the claim sheet next to this line. Editing the line cancels it." /><button className="btn small" disabled={note.trim().length < 8} onClick={() => { up((l) => ({ ...l, confirmed: { wording: wording(l), note: note.trim() } })); setOwn(false); }}>Confirm this line</button></div>}
    {c.status === 'confirmed' && <button className="btn small ghost" onClick={() => up((l) => ({ ...l, confirmed: undefined }))}>Withdraw confirmation</button>}
  </div>;
}

/** Click or drag on the photo to place a point; sliders give the same control from the keyboard. */
export function PointPicker({ photo, value, onChange, label, others = [] }: { photo: Photo; value: Pt; onChange: (p: Pt) => void; label: string; others?: { p: Pt; name: string }[] }) {
  const box = useRef<HTMLDivElement>(null); const id = useId(); const at = (e: { clientX: number; clientY: number }) => { const r = box.current!.getBoundingClientRect(); const c = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000; onChange({ x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height) }); };
  return <div className="picker"><div ref={box} className="pick-pic" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}><img src={photo.src} alt={photo.name} draggable={false} />{others.map((o) => <span key={o.name} className="dot dim" style={{ left: `${o.p.x * 100}%`, top: `${o.p.y * 100}%` }} title={o.name} />)}<span className="dot" style={{ left: `${value.x * 100}%`, top: `${value.y * 100}%` }} /></div>
    <div className="pick-sl"><p className="hint">{label}</p><label htmlFor={id + 'x'}>Across</label><input id={id + 'x'} type="range" min={0} max={1} step={0.01} value={value.x} onChange={(e) => onChange({ ...value, x: +e.target.value })} /><label htmlFor={id + 'y'}>Down</label><input id={id + 'y'} type="range" min={0} max={1} step={0.01} value={value.y} onChange={(e) => onChange({ ...value, y: +e.target.value })} /></div></div>;
}
