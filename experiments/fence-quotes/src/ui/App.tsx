import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Job, Pt, Site } from '../engine/types';
import { importJob, newJob, sampleJobs } from '../engine/jobs';
import { priceJob } from '../engine/pricing';
import { trioFor } from '../engine/systems';
import { fmtFt, money, num, uid } from '../engine/units';
import { load, save, type Saved, type SaveState } from './store';
import { Landing } from './Landing';
import { Plan, type Mode } from './Plan';
import { AddSide, GroundRules, Obstacles, PhotoTrace, Sides } from './LineStep';
import { CustomerStep, FenceStep, PriceStep, SendStep } from './steps';
import { Check, Segmented } from './fields';

const STEPS = [['customer', 'Customer'], ['line', 'Line'], ['fence', 'Fence'], ['price', 'Price'], ['proposal', 'Proposal']] as const;
type Step = (typeof STEPS)[number][0];
const route = () => location.hash.replace(/^#/, '') || '/';
export function App() {
  const init = useMemo(load, []), [data, setData] = useState<Saved>(init.data), [path, setPath] = useState(route), [state, setState] = useState<SaveState>('saved'), [recovered, setRecovered] = useState(init.recovered);
  useEffect(() => { const f = () => { const p = route(); if (!p.startsWith('/')) return; setPath(p); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const latest = useRef(data); latest.current = data;
  useEffect(() => { setState('saving'); const t = setTimeout(() => setState(save(data)), 350); return () => clearTimeout(t); }, [data]);
  useEffect(() => { const f = () => { save(latest.current); }; addEventListener('pagehide', f); return () => removeEventListener('pagehide', f); }, []);
  const go = (p: string) => { location.hash = p; };
  const addJob = (j: Job, step: Step = 'customer') => { setData(d => ({ defaults: { ...d.defaults, nextNumber: d.defaults.nextNumber + 1 }, jobs: [j, ...d.jobs] })); go(`/app/${j.id}/${step}`); };
  const up = useCallback((id: string, f: (j: Job) => Job) => setData(d => ({ ...d, jobs: d.jobs.map(j => (j.id === id ? { ...f(j), updatedAt: new Date().toISOString() } : j)) })), []);
  const m = path.match(/^\/app(?:\/([^/]+)(?:\/([a-z]+))?)?/);
  if (!m) return <Landing onOpen={() => go('/app')} onTake={(site: Site, sys) => { const options = trioFor(sys); addJob(newJob(data.defaults, { name: 'Fence from the front page', options, crewOptionId: options[0]!.id, site: structuredClone(site) }), 'fence'); }} />;
  const job = m[1] ? data.jobs.find(j => j.id === m[1]) : null, step = (STEPS.find(s => s[0] === m[2])?.[0] ?? 'line') as Step;
  const banner = <>{state === 'full' && <p className="banner" role="alert">This browser has run out of storage, so your last change is not saved. Export this job, then delete old jobs or remove a traced picture.</p>}{state === 'blocked' && <p className="banner" role="alert">This browser will not let Postline save. Export your job file before you close the page.</p>}{recovered && <p className="banner" role="alert">Your saved jobs could not be read, so Postline started fresh. The old data was kept aside in this browser. <button type="button" className="how" onClick={() => setRecovered(false)}>OK</button></p>}</>;
  if (!m[1]) return <Jobs data={data} setData={setData} addJob={addJob} go={go} banner={banner} />;
  if (!job) return <div className="app"><header className="bar"><a className="mark" href="#/app">Postline</a></header><main className="missing"><h1>That job is not in this browser</h1><p>It may have been deleted, or saved on another device. If you have its job file, import it.</p><a className="btn ink" href="#/app">All jobs</a></main></div>;
  return <Work key={job.id} job={job} step={step} go={go} state={state} banner={banner} up={f => up(job.id, f)} saveDefaults={() => setData(d => ({ ...d, defaults: { ...d.defaults, book: structuredClone(job.book), rates: structuredClone(job.rates), company: { ...job.company } } }))} />;
}

function Jobs({ data, setData, addJob, go, banner }: { data: Saved; setData: (f: (d: Saved) => Saved) => void; addJob: (j: Job, s?: Step) => void; go: (p: string) => void; banner: React.ReactNode }) {
  const file = useRef<HTMLInputElement>(null), [err, setErr] = useState<string | null>(null), [gone, setGone] = useState<Job | null>(null);
  const read = async (f: File) => { setErr(null); try { const r = importJob(await f.text(), data.defaults); if (!r.ok) setErr(r.error); else addJob({ ...r.job, id: uid('job') }, 'line'); } catch { setErr('That file could not be read.'); } finally { if (file.current) file.current.value = ''; } };
  return <div className="app"><header className="bar"><a className="mark" href="#/">Postline</a><span className="grow" /><input ref={file} id="imp" type="file" className="vh" accept=".json,application/json" onChange={e => { const f = e.target.files?.[0]; if (f) void read(f); }} /><label htmlFor="imp" className="btn">Import</label><button type="button" className="btn go" onClick={() => addJob(newJob(data.defaults))}>New job</button></header>{banner}
    <main className="jobs"><h1>Jobs</h1>{err && <p className="err block" role="alert">{err}</p>}{gone && <p className="warn block" role="status">Deleted "{gone.name}". <button type="button" className="how" onClick={() => { const g = gone; setData(d => ({ ...d, jobs: [g, ...d.jobs] })); setGone(null); }}>Put it back</button></p>}
      {!data.jobs.length ? <div className="empty tall"><h2>No jobs yet</h2><p>Start a new job on site, or load the three samples to look around.</p><button type="button" className="btn ink" onClick={() => setData(d => ({ ...d, jobs: sampleJobs(d.defaults) }))}>Load the sample jobs</button></div> :
        <ul>{data.jobs.map(j => { const p = priceJob(j), on = p.filter(x => x.option.enabled), l = p[0]!.takeoff.layout, lo = Math.min(...on.map(x => x.price)), hi = Math.max(...on.map(x => x.price)); return <li key={j.id}><a href={`#/app/${j.id}/line`} onClick={() => go(`/app/${j.id}/line`)}><div className="thumb"><Plan site={j.site} layout={l} still mini label={`Fence line for ${j.name}`} /></div><div className="tx"><h2>{j.name}{j.sample && <em>Sample</em>}</h2><p>{j.customer.name || 'No customer yet'}{j.customer.address && `, ${j.customer.address}`}</p><p className="nums"><b>{fmtFt(l.drawnFt)}</b><b>{p[0]!.takeoff.posts.length} posts</b><b>{on.length && lo ? (lo === hi ? money(lo, true) : `${money(lo, true)} to ${money(hi, true)}`) : 'Not priced'}</b></p></div></a><button type="button" className="how" aria-label={`Delete ${j.name}`} onClick={() => { setGone(j); setData(d => ({ ...d, jobs: d.jobs.filter(x => x.id !== j.id) })); }}>Delete</button></li>; })}</ul>}
      <p className="hint">Jobs are saved in this browser only. Export a job file to back it up or move it.</p></main></div>;
}

function Work({ job, step, go, up, state, banner, saveDefaults }: { job: Job; step: Step; go: (p: string) => void; up: (f: (j: Job) => Job) => void; state: SaveState; banner: React.ReactNode; saveDefaults: () => void }) {
  const hist = useRef<Site[]>([]), [mode, setMode] = useState<Mode>(job.site.runs.length ? 'move' : 'draw'), [snap, setSnap] = useState(true), [sel, setSel] = useState<string | null>(null), [fresh, setFresh] = useState(false), [scale, setScale] = useState<[Pt, Pt] | null>(null), [fitKey, setFit] = useState(0), [showId, setShow] = useState(job.options[0]!.id);
  const priced = useMemo(() => priceJob(job), [job]), on = priced.filter(p => p.option.enabled), shown = priced.find(p => p.option.id === showId) ?? priced[0]!, l = shown.takeoff.layout;
  const setSite = (s: Site, how: 'tap' | 'drag' = 'tap') => { if (how === 'tap') hist.current = [...hist.current.slice(-49), job.site]; up(j => ({ ...j, site: s })); };
  const typed = (s: Site, how: 'tap' | 'drag' = 'tap') => { setSite(s, how); if (how === 'tap') setFit(k => k + 1); };
  const undo = () => { const s = hist.current.pop(); if (s) { up(j => ({ ...j, site: s })); setFit(k => k + 1); } };
  const errs = l.issues.filter(i => i.code !== 'empty'), tip = mode === 'draw' ? (job.site.runs.length && !fresh ? 'Tap for the next corner. Tap the first corner to close the yard.' : 'Tap where the fence starts.') : mode === 'gate' ? 'Tap the string where the gate goes.' : mode === 'obstacle' ? 'Tap where the obstacle is.' : mode === 'scale' ? (scale ? 'Type the real distance below.' : 'Tap two points you know the distance between.') : 'Drag a corner, gate or obstacle. Tap a side to edit it.';
  const nav = <nav className="steps" aria-label="Job steps">{STEPS.map(([k, t]) => <a key={k} href={`#/app/${job.id}/${k}`} aria-current={k === step ? 'step' : undefined}>{t}</a>)}</nav>;
  const idx = STEPS.findIndex(s => s[0] === step), next = STEPS[idx + 1];
  return <div className={'app work s-' + step}><header className="bar"><a className="mark" href="#/app" aria-label="Postline, all jobs">Postline</a><div className="jn"><b>{job.name || 'Untitled job'}</b><span>{state === 'saved' ? 'Saved on this device' : state === 'saving' ? 'Saving…' : 'Not saved'}</span></div>{nav}</header>{banner}
    <div className="tally" aria-live="polite"><span><b>{fmtFt(l.drawnFt)}</b> line</span><span><b>{shown.takeoff.posts.length}</b> posts</span>{on.map(p => <span key={p.option.id} className="tp"><b>{money(p.price, true)}</b> {p.option.tier}</span>)}</div>
    <main>
      {step === 'line' ? <div className="linestep"><div className="draw"><div className="tools"><Segmented label="Drawing tool" hideLabel value={mode === 'scale' ? 'move' : mode} onChange={m => { setMode(m); }} options={[['draw', 'Corners'], ['move', 'Move'], ['gate', 'Gate'], ['obstacle', 'Obstacle']]} /><button type="button" className="btn" disabled={!hist.current.length} onClick={undo}>Undo</button><p className="tip" role="status">{tip}</p></div>
          <Plan site={job.site} layout={l} mode={mode} snap={snap} selected={sel} newLine={fresh} fitKey={fitKey} onLineStarted={() => setFresh(false)} onChange={setSite} onSelect={s => { setSel(s); }} onScalePoints={(a, b) => setScale([a, b])} label={`Fence line drawing. ${num(l.drawnFt, 1)} feet, ${shown.takeoff.posts.length} posts, ${job.site.gates.length} gates. Every part can also be edited in the list of sides.`} /></div>
        <div className="panel"><h1 className="vh">Fence line</h1>{errs.map((i, k) => <p key={k} className={i.level === 'error' ? 'err block' : 'warn block'} role="status">{i.message}</p>)}
          <h3>Sides</h3><Sides site={job.site} setSite={typed} layout={l} selected={sel} onSelect={setSel} />
          <AddSide site={job.site} setSite={typed} fresh={fresh} onStarted={() => setFresh(false)} />
          <div className="btns"><Check label="Snap to whole feet and square corners" checked={snap} onChange={setSnap} />{job.site.runs.length > 0 && <button type="button" className="btn" disabled={fresh} onClick={() => { setFresh(true); setMode('draw'); }}>{fresh ? 'Tap or type to start the new line' : 'Start a separate line'}</button>}</div>
          <Segmented label="Show posts for" value={shown.option.id} onChange={setShow} options={job.options.map(o => [o.id, o.tier] as const)} />
          <GroundRules job={job} setSite={typed} />
          <details className="fold" open={job.site.obstacles.length > 0 || undefined}><summary>Obstacles, {job.site.obstacles.length}</summary><Obstacles site={job.site} setSite={typed} /></details>
          <details className="fold" open={job.site.background !== null || undefined}><summary>Trace a plan or photo</summary><PhotoTrace site={job.site} setSite={typed} setMode={m => { setMode(m); setScale(null); }} scale={scale} clearScale={() => setScale(null)} /></details>
        </div></div>
        : <div className="page"><h1>{step === 'customer' ? 'Customer and site' : step === 'fence' ? 'Three ways to build it' : step === 'price' ? 'Takeoff and price' : 'Proposal and crew sheet'}</h1>
          {step === 'customer' ? <CustomerStep job={job} up={up} /> : step === 'fence' ? <FenceStep up={up} priced={priced} /> : step === 'price' ? <PriceStep job={job} up={up} priced={priced} onSaveDefaults={saveDefaults} /> : <SendStep job={job} up={up} priced={priced} />}</div>}
      {next && <div className="next"><button type="button" className="btn go" onClick={() => go(`/app/${job.id}/${next[0]}`)}>Next: {next[1]}</button></div>}
    </main></div>;
}
