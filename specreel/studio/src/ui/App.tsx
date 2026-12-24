import { useEffect, useRef, useState } from 'react';
import { open as openFlags } from '../engine/claims';
import { RIGHTS, Checks } from './Checks';
import { Dialog, Mark, read, save as saveFile } from './bits';
import { Details } from './Details';
import { ExportDialog } from './Export';
import { slug } from './export';
import { LookPanel } from './Look';
import { Photos, queue } from './Photos';
import { Stage, type StageApi } from './Stage';
import { act, blank, customerBrief, forget, parse, save, saved, title, uid, useStore, type Saved } from './store';
import { Words } from './Words';
const TABS = ['Photos', 'Details', 'Look', 'Scenes', 'Checks'] as const; type Tab = (typeof TABS)[number];
interface Sample { id: string; name: string; direction: string; photo: string }
export function App() {
  const p = useStore((s) => s.p), past = useStore((s) => s.past.length), future = useStore((s) => s.future.length), sv = useStore((s) => s.saved), [tab, setTab] = useState<Tab>('Photos'), [dlg, setDlg] = useState<'' | 'open' | 'export'>(''), stage = useRef<StageApi>(null), left = openFlags(p).length + (p.photos.length && p.proof?.[RIGHTS] !== 'yes' ? 1 : 0);
  useEffect(() => { document.title = title(p) + ' | Specreel Studio'; }, [p.brief.name, p.brief.brand]);
  useEffect(() => { saved().then((l) => { if (l[0] && !p.photos.length) act.open(l[0].project); }).catch(() => {}); const hide = () => { if (document.visibilityState === 'hidden') save(); }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide); }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { const el = e.target as HTMLElement, typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) && (el as HTMLInputElement).type !== 'range'; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !dlg && !document.querySelector('dialog[open]')) { e.preventDefault(); (document.activeElement as HTMLElement)?.blur?.(); e.shiftKey ? act.redo() : act.undo(); } else if (e.key === ' ' && !typing && el.tagName !== 'BUTTON' && !document.querySelector('dialog[open]')) { e.preventDefault(); stage.current?.toggle(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [dlg]);
  const tabs = useRef<HTMLDivElement>(null);
  return <div className="app">
    <header className="top"><div className="brand"><Mark /><b>Specreel</b><span>Studio</span></div><h1>{title(p)}</h1><span className={sv === 'no' ? 'sv warn' : 'sv'} aria-live="polite">{sv === 'yes' ? 'Kept in this browser' : sv === 'saving' ? 'Saving' : 'Could not be kept. Save a file.'}</span>
      <nav aria-label="Project"><button className="icon" aria-label="Undo" disabled={!past} onClick={act.undo}>↶</button><button className="icon" aria-label="Redo" disabled={!future} onClick={act.redo}>↷</button><button className="btn" onClick={() => setDlg('open')}>Open</button><button className="btn" disabled={!p.photos.length} onClick={() => saveFile(new Blob([JSON.stringify(p)], { type: 'application/json' }), slug(title(p)) + '.specreel.json')}>Save file</button><button className="btn main" disabled={!p.scenes.length} onClick={() => setDlg('export')}>Export</button></nav></header>
    <main><div className="side"><div className="tabs" role="tablist" aria-label="Steps" ref={tabs} onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const i = (TABS.indexOf(tab) + d + TABS.length) % TABS.length; setTab(TABS[i]); (tabs.current!.children[i] as HTMLElement).focus(); }}>{TABS.map((t) => <button key={t} role="tab" id={'t-' + t} aria-selected={tab === t} aria-controls="panel" tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}>{t}{t === 'Checks' && left > 0 && <em aria-label={`${left} open`}>{left}</em>}</button>)}</div>
      <div className="panel" role="tabpanel" id="panel" aria-labelledby={'t-' + tab} key={tab + p.id}>{tab === 'Photos' ? <Photos /> : tab === 'Details' ? <Details /> : tab === 'Look' ? <LookPanel /> : tab === 'Scenes' ? <Words go={(i) => stage.current?.go(i)} /> : <Checks />}{p.demo && <p className="demo">{p.demo}</p>}</div></div>
      <Stage ref={stage} hold={!!dlg} /></main>
    {dlg === 'open' && <OpenDialog onClose={() => setDlg('')} onBrief={() => setTab('Photos')} />}{dlg === 'export' && <ExportDialog onClose={() => setDlg('')} checks={() => { setDlg(''); setTab('Checks'); }} />}
  </div>;
}
function OpenDialog({ onClose, onBrief }: { onClose: () => void; onBrief: () => void }) {
  const cur = useStore((s) => s.p.id), [list, setList] = useState<Saved[] | null>(null), [samples, setSamples] = useState<Sample[]>([]), [err, setErr] = useState(''), [busy, setBusy] = useState(''), [ask, setAsk] = useState<string | null>(null), inp = useRef<HTMLInputElement>(null);
  const load = () => saved().then(setList).catch(() => setList([])); useEffect(() => { save().then(load); fetch('/api/samples').then((r) => r.json()).then(setSamples).catch(() => {}); }, []);
  const sample = async (id: string) => { setBusy(id); setErr(''); try { const base = '/api/samples/' + id + '/', j = await (await fetch(base + 'project.json')).json(); for (const x of j.photos) { const r = await fetch(base + x.src); if (!r.ok) throw new Error('A sample photo is missing.'); x.src = await read(await r.blob()); } await save(); act.open(parse(JSON.stringify({ ...j, id: uid() }))); onClose(); } catch (e) { setErr((e as Error).message); setBusy(''); } };
  return <Dialog title="Open" onClose={onClose} wide>
    <div className="openrow"><button className="btn main" onClick={async () => { await save(); act.open(blank()); onClose(); }}>New ad</button><button className="btn" onClick={() => inp.current!.click()}>Open a file</button><input ref={inp} id="projectfile" className="sr" tabIndex={-1} aria-label="Choose a project file" type="file" accept=".json,application/json" onChange={async (e) => { const f = e.target.files![0]; e.target.value = ''; if (!f) return; try { const t = await f.text(), c = customerBrief(t); await save(); if (c) { queue(await Promise.all(c.photos.map(async (x) => { const b = await (await fetch(x.src)).blob(); return new File([b], x.name + '.' + (b.type.split('/')[1] || 'jpg'), { type: b.type }); }))); act.open(c.project); onClose(); onBrief(); } else { act.open(parse(t)); onClose(); } } catch (x) { setErr((x as Error).message); } }} /></div>{err && <p className="hint warn" role="alert">{err}</p>}
    {!!list?.length && <><h3>In this browser</h3><ul className="files">{list.map((l) => <li key={l.id}><button className="link" onClick={async () => { await save(); act.open(l.project); onClose(); }}>{l.name}</button><span>{l.id === cur ? 'Open now' : new Date(l.at).toLocaleString()}</span>{l.id !== cur && (ask === l.id ? <button className="btn" onClick={() => forget(l.id).then(load)}>Delete for good</button> : <button className="link" aria-label={'Delete ' + l.name} onClick={() => setAsk(l.id)}>Delete</button>)}</li>)}</ul></>}
    {!!samples.length && <><h3>Samples</h3><p className="hint">Invented brands and prices. Every sample opens as a normal project you can take apart.</p><div className="samples">{samples.map((s) => <button key={s.id} disabled={!!busy} onClick={() => sample(s.id)}><span className="check"><img src={`/api/samples/${s.id}/${s.photo}`} alt="" loading="lazy" /></span><b>{busy === s.id ? 'Opening' : s.name}</b><small>{s.direction[0].toUpperCase() + s.direction.slice(1)}</small></button>)}</div></>}
  </Dialog>;
}
