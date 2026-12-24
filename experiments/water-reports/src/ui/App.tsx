import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Project } from '../engine/types';
import { emptyProject, loadProject, sampleClean, sampleMessy, saveProject } from '../engine/project';
import { evaluate, isFinal, type Step } from '../engine/checks';
import { render, type Why } from '../engine/report';
import { ReportView } from './ReportView';
import { StepSystem } from './StepSystem';
import { StepResults } from './StepResults';
import { StepEvents } from './StepEvents';
import { StepWording } from './StepWording';
import { StepChecks } from './StepChecks';
import { StepReport } from './StepReport';
import { download } from './bits';

export type Update = (fn: (p: Project) => void) => void;
export interface StepProps { p: Project; update: Update; ev: ReturnType<typeof evaluate>; go: (s: Step, focusId?: string) => void; me: string; setMe: (s: string) => void; fontUri: string }

const KEY = 'plainwater.project';
const STEPS: [Step, string][] = [['system', 'Your system'], ['results', 'Lab results'], ['events', 'Year’s events'], ['wording', 'Official wording'], ['checks', 'Checks'], ['report', 'Finish']];
const readOwn = (): Project | null => { try { const t = localStorage.getItem(KEY); return t ? loadProject(t) : null; } catch { return null; } };

export function App({ source, fontUri }: { source: 'own' | 'larkmoor' | 'quarry-bend'; fontUri: string }) {
  const [p, setP] = useState<Project>(() => (source === 'larkmoor' ? sampleMessy(false) : source === 'quarry-bend' ? sampleClean() : readOwn() ?? emptyProject()));
  const [step, setStep] = useState<Step>(source === 'own' ? 'system' : 'results');
  const [me, setMe] = useState(''); const [why, setWhy] = useState<Why | null>(null); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const past = useRef<Project[]>([]); const [undoable, setUndoable] = useState(false); const [showReport, setShowReport] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null), file = useRef<HTMLInputElement>(null), head = useRef<HTMLHeadingElement>(null);
  const focusTo = useRef<string | undefined>(undefined);

  const update: Update = useCallback(fn => setP(prev => {
    const n = structuredClone(prev); fn(n);
    if (prev.final && n.final) { n.final = false; n.attestation.tableCompared = n.attestation.stateRules = false; } // changed after sign-off
    if (past.current.at(-1) !== prev) { past.current.push(prev); if (past.current.length > 40) past.current.shift(); }
    setUndoable(true); return n;
  }), []);
  const ev = useMemo(() => evaluate(p), [p]); const view = useMemo(() => render(p, ev, true), [p, ev]); const final = isFinal(p, ev);

  useEffect(() => { if (source !== 'own') return; const t = setTimeout(() => { try { localStorage.setItem(KEY, saveProject(p)); } catch { setErr('This browser will not keep your work between visits. Save a file before you close the page.'); } }, 400); return () => clearTimeout(t); }, [p, source]);
  useEffect(() => { if (why) dlg.current?.showModal(); }, [why]);

  const go = useCallback((s: Step, id?: string) => { focusTo.current = id; setStep(s); setShowReport(false); }, []);
  useEffect(() => {
    const id = focusTo.current; focusTo.current = undefined;
    requestAnimationFrame(() => {
      const t = id ? document.getElementById(id) : null;
      if (t) { const d = t.closest('details'); if (d) d.open = true; t.scrollIntoView({ block: 'center' }); (t.matches('input,select,textarea,button') ? t : t.querySelector<HTMLElement>('input,select,textarea,button'))?.focus({ preventScroll: true }); }
    });
  });
  const nav = (s: Step) => { setStep(s); setShowReport(false); requestAnimationFrame(() => { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }); };

  const open = async (f: File | undefined) => {
    setErr(''); setMsg(''); if (!f) return;
    try { const n = loadProject(await f.text()); update(x => { Object.assign(x, n); }); setMsg(`Opened ${f.name}.`); } catch (e) { setErr((e as Error).message); }
    if (file.current) file.current.value = '';
  };
  const count = (s: Step) => ev.openBlocks.filter(c => c.step === s).length + ev.openReviews.filter(c => c.step === s).length;
  const total = ev.openBlocks.length + ev.openReviews.length;
  const props: StepProps = { p, update, ev, go, me, setMe, fontUri };
  const i = STEPS.findIndex(x => x[0] === step);

  return <div className={`app ${showReport ? 'showreport' : ''}`}>
    <header className="top appbar"><a className="brand" href="#/" aria-label="Plainwater, home"><span>Plainwater</span></a>
      <p className="who">{p.system.name || 'New report'}<span>{source !== 'own' ? 'Sample. Changes are not kept.' : final ? 'Final' : 'Draft, kept in this browser'}</span></p>
      <div className="tools">
        <button type="button" onClick={() => { const q = past.current.pop(); if (q) setP(q); setUndoable(past.current.length > 0); }} disabled={!undoable}>Undo</button>
        <label className="filebtn">Open<input ref={file} type="file" accept=".json,application/json" onChange={e => open(e.target.files?.[0])} /></label>
        <button type="button" onClick={() => { download(`plainwater-${p.system.pwsid || 'report'}-${p.year}.json`, saveProject(p), 'application/json'); setMsg('Project file saved.'); }}>Save file</button>
      </div></header>
    {(err || msg) && <p className={err ? 'banner bad' : 'banner'} role={err ? 'alert' : 'status'}>{err || msg} <button type="button" onClick={() => { setErr(''); setMsg(''); }}>Dismiss</button></p>}
    <nav className="steps" aria-label="Steps"><ol>{STEPS.map(([s, l], n) => { const c = s === 'checks' ? total : count(s); return <li key={s}><button type="button" aria-current={step === s && !showReport ? 'step' : undefined} onClick={() => nav(s)}><span>{n + 1}. {l}</span>{s !== 'report' && <em className={c ? 'todo' : ''}>{c ? `${c} to do` : 'done'}</em>}</button></li>; })}</ol></nav>
    <button type="button" className="peek" onClick={() => setShowReport(v => !v)} aria-pressed={showReport}>{showReport ? 'Back to the form' : 'Show the report'}</button>
    <div className="cols">
      <main className="work"><h1 ref={head} tabIndex={-1}>{STEPS[i][1]}</h1>
        {step === 'system' && <StepSystem {...props} />}{step === 'results' && <StepResults {...props} />}{step === 'events' && <StepEvents {...props} />}
        {step === 'wording' && <StepWording {...props} />}{step === 'checks' && <StepChecks {...props} />}{step === 'report' && <StepReport {...props} />}
        <div className="pager">{i > 0 && <button type="button" onClick={() => nav(STEPS[i - 1][0])}>Back: {STEPS[i - 1][1]}</button>}{i < STEPS.length - 1 && <button type="button" className="btn" onClick={() => nav(STEPS[i + 1][0])}>Next: {STEPS[i + 1][1]}</button>}</div>
        <p className="disc">Plainwater drafts a report. You and your state drinking water office decide whether it meets the rules.</p>
      </main>
      <aside className="preview" aria-label="Report preview"><p className="ptitle">The report so far <span>Point at any part to ask why it is there</span></p><div className="sheet"><ReportView html={view.body} onWhy={id => setWhy(view.why[id])} /></div></aside>
    </div>
    <dialog ref={dlg} onClose={() => setWhy(null)} aria-labelledby="whyh" onClick={e => { if (e.target === dlg.current) dlg.current?.close(); }}>{why && <div>
      <h2 id="whyh">{why.title}</h2><p>{why.why}</p>
      <p><b>Rule:</b> <a href={why.cite.url} target="_blank" rel="noreferrer">{why.cite.ref}</a>. {why.cite.status === 'search-confirmed' ? 'We saw this section described in official search results, not the full page.' : 'We have not confirmed this section number. Check it.'}</p>
      {why.provNote && <p><b>Wording:</b> {why.provNote}</p>}
      <p className="row">{why.todo && <button type="button" className="btn" onClick={() => { const k = why.todo!; dlg.current?.close(); go('wording', `w-${k}`); }}>Paste the official text</button>}<button type="button" onClick={() => dlg.current?.close()}>Close</button></p></div>}</dialog>
  </div>;
}
