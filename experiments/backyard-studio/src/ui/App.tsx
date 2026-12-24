import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Landing } from './Landing';
import { PlanView } from './Plan';
import { BidsView, CompareView, openFile, PacketView, PricesView, YardView } from './Views';
import { redo, setProject, undo, update, useStore } from './store';
import { sampleProject } from '../engine/sample';

const useHash = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash.replace(/^#/, '') || '/');
const NAV: [string, string][] = [['/app/yard', 'Yard'], ['/app', 'Plan'], ['/app/prices', 'Prices'], ['/app/compare', 'Compare'], ['/app/packet', 'Packet'], ['/app/bids', 'Bids']];

export function App() {
  const route = useHash().split('?')[0], s = useStore();
  useEffect(() => { scrollTo(0, 0); }, [route]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || (e.target as Element).closest?.('input,textarea')) return;
      e.preventDefault(); if (e.shiftKey) redo(); else undo();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  if (route === '/sample') return <Sample />;
  if (!route.startsWith('/app')) return <Landing />;
  const p = s.project;
  return <div className="app">
    <header className="app-head">
      <a className="brand" href="#/">Backyard Studio</a>
      <nav aria-label="Steps">{NAV.map(([h, t]) => <a key={h} href={`#${h}`} aria-current={route === h ? 'page' : undefined} className={!p && h !== '/app/yard' && h !== '/app' ? 'off' : ''}>{t}</a>)}</nav>
      {p && <div className="tools"><button type="button" onClick={undo} disabled={!s.past.length}>Undo</button><button type="button" onClick={redo} disabled={!s.future.length}>Redo</button></div>}
    </header>
    {s.saved === 'failed' && <p className="banner" role="alert">This browser is not letting the plan be stored. Use Packet, then "Save plan file", before you close the page.</p>}
    {p && route !== '/app/yard' && route !== '/app/compare' && p.alternatives.length > 0 && <div className="alts" role="group" aria-label="Layout options">{p.alternatives.map((a) => <button type="button" key={a.id} aria-pressed={a.id === p.activeId} onClick={() => update((q) => ({ ...q, activeId: a.id }))}>{a.name}</button>)}<a href="#/app/compare">Compare all</a></div>}
    <main>
      {route === '/app/yard' ? <YardView project={p} /> : !p ? <Start /> : route === '/app/prices' ? <PricesView project={p} /> : route === '/app/compare' ? <CompareView project={p} /> : route === '/app/packet' ? <PacketView project={p} /> : route === '/app/bids' ? <BidsView project={p} /> : <PlanView key={p.activeId} project={p} />}
    </main>
  </div>;
}

function Start() {
  const [err, setErr] = useState('');
  return <div className="doc start"><h1>Start with a yard</h1>
    <p className="lede">You need two measurements and where the house sits. Or look round a finished example first.</p>
    <div className="row wrap"><a className="btn" href="#/app/yard">Enter my measurements</a><button type="button" className="btn ghost" onClick={() => setProject(sampleProject())}>Load the sample yard</button>
      <input id="start-json" type="file" accept=".json,application/json" className="sr" onChange={(e) => { openFile(e.target.files?.[0], setErr); e.target.value = ''; }} /><label htmlFor="start-json" className="btn ghost">Open a plan file</label></div>
    {err && <p className="note flagged" role="alert">{err}</p>}</div>;
}

/** Opens the sample, but never silently replaces a plan someone has drawn. */
function Sample() {
  const { project } = useStore(), dlg = useRef<HTMLDialogElement>(null), mine = !!project && project.name !== 'Sample yard';
  const open = () => { setProject(sampleProject()); location.replace('#/app'); };
  useEffect(() => { if (mine) dlg.current?.showModal(); else if (project) location.replace('#/app'); else open(); }, []); // eslint-disable-line
  return <dialog ref={dlg} className="ask" onCancel={() => { location.hash = '#/app'; }}><h2>Replace your plan with the sample?</h2><p>You have "{project?.name}" open. You can undo this from the planner until you close the page.</p><div className="row wrap"><button type="button" className="btn" onClick={() => { location.hash = '#/app'; }}>Keep mine</button><button type="button" className="btn ghost" onClick={open}>Open the sample</button></div></dialog>;
}
