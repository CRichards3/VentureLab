import { useRef, useState } from 'react';
import type { Job, Obstacle, Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import { newSegment, nextPoint, segLength, setSegmentLength, setTurn, turnAt, dist } from '../engine/geometry';
import { fmtFt, num, parseFeet, round, uid } from '../engine/units';
import { FeetField, Field, NumField, Segmented, Select, TextField } from './fields';
import type { Mode } from './Plan';

type Set = (s: Site, how?: 'tap' | 'drag') => void;
export function AddSide({ site, setSite, fresh, onStarted }: { site: Site; setSite: Set; fresh: boolean; onStarted: () => void }) {
  const [len, setLen] = useState(''), [dir, setDir] = useState<'straight' | 'right' | 'left'>('right'), [ang, setAng] = useState(90), [err, setErr] = useState<string | null>(null);
  const run = fresh ? null : [...site.runs].reverse().find(r => !r.closed) ?? null, first = !run || run.points.length < 1;
  const add = () => {
    const L = parseFeet(len); if (L === null || L <= 0) { setErr(`Type a length like 24 or 24' 6".`); return; } setErr(null);
    const turn = first || run!.segments.length === 0 || dir === 'straight' ? 0 : dir === 'right' ? ang : -ang, seg = newSegment();
    if (first) { const y = site.runs.length ? Math.max(...site.runs.flatMap(r => r.points.map(p => p.y))) + 15 : 0; setSite({ ...site, runs: [...site.runs, { id: uid('r'), points: [{ x: 0, y }, { x: L, y }], segments: [seg], closed: false }] }); onStarted(); }
    else setSite({ ...site, runs: site.runs.map(r => (r.id === run!.id ? { ...r, points: [...r.points, nextPoint(r, L, turn)], segments: [...r.segments, seg] } : r)) });
    setLen('');
  };
  return <form className="addside" onSubmit={e => { e.preventDefault(); add(); }}><h3>{first ? 'Add the first side by typing' : 'Add the next side by typing'}</h3>
    <Field label="Length" error={err}>{p => <input {...p} value={len} placeholder={`24' 6"`} onChange={e => setLen(e.target.value)} />}</Field>
    {!first && <Segmented label="Turn" value={dir} onChange={setDir} options={[['left', 'Left'], ['straight', 'Straight'], ['right', 'Right']]} />}
    {!first && dir !== 'straight' && <NumField label="Degrees" value={ang} onChange={setAng} max={179} dp={1} unit="°" />}
    <button className="btn ink" type="submit">Add side</button></form>;
}

const TEAR = [['none', 'No old fence'], ['wood', 'Tear out wood'], ['chainlink', 'Tear out chain link'], ['vinyl', 'Tear out vinyl'], ['other', 'Tear out other']] as const;
export function Sides({ site, setSite, layout, selected, onSelect }: { site: Site; setSite: Set; layout: Layout; selected: string | null; onSelect: (s: string | null) => void }) {
  let n = 0;
  if (!site.runs.some(r => r.segments.length)) return <p className="empty">No sides yet. Tap corners on the drawing, or type the first length below.</p>;
  return <div className="sides">{site.runs.map((r, ri) => r.segments.map((s, i) => {
    n++; const no = n, open = selected === s.id, turn = turnAt(r, i), last = r.closed && i === r.segments.length - 1, gates = site.gates.filter(g => g.segmentId === s.id), L = segLength(r, i);
    const patch = (p: Partial<typeof s>) => setSite({ ...site, runs: site.runs.map(x => (x.id === r.id ? { ...x, segments: x.segments.map(y => (y.id === s.id ? { ...y, ...p } : y)) } : x)) });
    const setRun = (q: typeof r) => setSite({ ...site, runs: site.runs.map(x => (x.id === r.id ? q : x)) });
    const drop = () => { const keepGates = site.gates.filter(g => g.segmentId !== s.id); if (r.segments.length <= 1) { setSite({ ...site, gates: keepGates, runs: site.runs.filter(x => x.id !== r.id) }); return; }
      if (r.closed) { const k = i + 1, pts = [...r.points.slice(k), ...r.points.slice(0, k)], sg = [...r.segments.slice(k), ...r.segments.slice(0, i)]; setSite({ ...site, gates: keepGates, runs: site.runs.map(x => (x.id === r.id ? { ...r, closed: false, points: pts, segments: sg } : x)) }); }
      else if (i === 0 || i === r.segments.length - 1) setSite({ ...site, gates: keepGates, runs: site.runs.map(x => (x.id === r.id ? { ...r, points: i === 0 ? r.points.slice(1) : r.points.slice(0, -1), segments: r.segments.filter(y => y.id !== s.id) } : x)) });
      else setSite({ ...site, gates: keepGates, runs: site.runs.flatMap(x => (x.id === r.id ? [{ ...r, points: r.points.slice(0, i + 1), segments: r.segments.slice(0, i) }, { id: uid('r'), closed: false, points: r.points.slice(i + 1), segments: r.segments.slice(i + 1) }] : [x])) }); onSelect(null); };
    return <div key={s.id} className={'side' + (open ? ' open' : '')}>
      <div className="row"><button type="button" className="no" aria-expanded={open} onClick={() => onSelect(open ? null : s.id)}><b>{no}</b><span>{site.runs.length > 1 && i === 0 ? `Line ${ri + 1}. ` : ''}{open ? 'Close' : 'Details'}</span></button>
        {last ? <output className="fixed">{fmtFt(L)}<small>closes the line</small></output> : <FeetField bare label={`Length of side ${no}`} value={round(L, 4)} min={0.1} onChange={v => setRun(setSegmentLength(r, i, v))} />}
        <span className="tags">{s.slopePct !== 0 && <em>{s.slopePct}% {s.grade === 'step' ? 'stepped' : 'slope'}</em>}{s.tearOut !== 'none' && <em>tear-out</em>}{gates.length > 0 && <em>{gates.length} gate{gates.length > 1 ? 's' : ''}</em>}</span></div>
      {open && <div className="more">
        {turn !== null && i > 0 && !last && <NumField label="Turn into this side (+ right, − left)" min={-179} max={179} dp={1} unit="°" value={round(turn, 1)} onChange={v => setRun(setTurn(r, i, v))} />}
        <NumField label="Slope" value={s.slopePct} max={100} dp={1} unit="%" hint="Drop in feet per 100 ft along the side" onChange={v => patch({ slopePct: v })} />
        {s.slopePct !== 0 && <Segmented label="On the slope" value={s.grade} onChange={v => patch({ grade: v })} options={[['rack', 'Follow the grade'], ['step', 'Step down']]} />}
        <Select label="Old fence here" value={s.tearOut} options={TEAR} onChange={v => patch({ tearOut: v })} />
        {gates.map(g => { const gp = (p: Partial<typeof g>) => setSite({ ...site, gates: site.gates.map(x => (x.id === g.id ? { ...x, ...p } : x)) }), iss = layout.issues.find(q => q.gateId === g.id); return <fieldset key={g.id} className="gatebox"><legend>Gate</legend><Segmented label="Kind" value={g.kind} onChange={v => gp({ kind: v, opening: v === 'double' && g.opening < 6 ? 10 : v === 'walk' && g.opening > 6 ? 4 : g.opening })} options={[['walk', 'Walk gate'], ['double', 'Double gate']]} /><FeetField label="Clear opening" min={0.5} value={g.opening} onChange={v => gp({ opening: v })} /><FeetField label="Distance from the start of this side" value={g.offset} onChange={v => gp({ offset: v })} />{iss && <p className={iss.level === 'error' ? 'err' : 'hint'} role="status">{iss.message}</p>}<button type="button" className="btn danger" onClick={() => setSite({ ...site, gates: site.gates.filter(x => x.id !== g.id) })}>Delete gate</button></fieldset>; })}
        <div className="btns"><button type="button" className="btn" onClick={() => setSite({ ...site, gates: [...site.gates, { id: uid('g'), segmentId: s.id, kind: 'walk', opening: 4, offset: Math.max(0, Math.round(L / 2 - 2)) }] })}>Add a gate</button><button type="button" className="btn danger" onClick={drop}>Delete side</button></div>
      </div>}
    </div>;
  }))}</div>;
}
const KINDS = [['tree', 'Tree'], ['rock', 'Rock'], ['utility', 'Utility'], ['structure', 'Building or unit'], ['other', 'Other']] as const;
export function Obstacles({ site, setSite }: { site: Site; setSite: Set }) {
  const patch = (id: string, p: Partial<Obstacle>) => setSite({ ...site, obstacles: site.obstacles.map(o => (o.id === id ? { ...o, ...p } : o)) });
  return <>{site.obstacles.map((o, i) => <fieldset key={o.id} className="gatebox"><legend>Obstacle {i + 1}</legend><Select label="What is it" value={o.kind} options={KINDS} onChange={v => patch(o.id, { kind: v })} /><TextField label="Note" value={o.note} onChange={v => patch(o.id, { note: v })} /><NumField label="Extra crew hours" value={o.extraHours} max={500} unit="hr" onChange={v => patch(o.id, { extraHours: v })} /><button type="button" className="btn danger" onClick={() => setSite({ ...site, obstacles: site.obstacles.filter(x => x.id !== o.id) })}>Delete obstacle</button></fieldset>)}
    <button type="button" className="btn" onClick={() => { const p = site.runs[0]?.points[0] ?? { x: 0, y: 0 }; setSite({ ...site, obstacles: [...site.obstacles, { id: uid('b'), x: p.x + 8, y: p.y + 8, kind: 'tree', note: '', extraHours: 0 }] }); }}>Add an obstacle</button></>;
}
export function PhotoTrace({ site, setSite, setMode, scale, clearScale }: { site: Site; setSite: Set; setMode: (m: Mode) => void; scale: [{ x: number; y: number }, { x: number; y: number }] | null; clearScale: () => void }) {
  const f = useRef<HTMLInputElement>(null), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false), [real, setReal] = useState(''), bg = site.background;
  const read = async (file: File) => {
    setErr(null); setBusy(true);
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Pick a JPG, PNG or WebP picture.');
      const url = URL.createObjectURL(file); const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('That picture could not be opened.')); img.src = url; });
      const s = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s)); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      setSite({ ...site, background: { dataUrl: c.toDataURL('image/jpeg', 0.72), w: c.width, h: c.height, ftPerPx: 120 / c.width, x: 0, y: 0, opacity: 0.65, calibrated: false } }); setMode('scale');
    } catch (e) { setErr(e instanceof Error ? e.message : 'That picture could not be opened.'); } finally { setBusy(false); if (f.current) f.current.value = ''; }
  };
  const apply = () => { const v = parseFeet(real); if (!v || !scale || !bg) { setErr('Type the real distance, like 40 or 12\' 6".'); return; } const k = v / dist(scale[0], scale[1]), o = scale[0]; setErr(null);
    setSite({ ...site, background: { ...bg, ftPerPx: bg.ftPerPx * k, x: o.x + (bg.x - o.x) * k, y: o.y + (bg.y - o.y) * k, calibrated: true } }); setReal(''); clearScale(); setMode('draw'); };
  return <div className="trace"><p className="hint">Use a plat, site plan or straight-down aerial photo. A photo taken from the ground will not scale.</p>
    <input ref={f} type="file" accept="image/png,image/jpeg,image/webp" className="vh" id="bgfile" onChange={e => { const x = e.target.files?.[0]; if (x) void read(x); }} /><label htmlFor="bgfile" className="btn">{busy ? 'Reading the picture…' : bg ? 'Replace picture' : 'Add a picture to trace'}</label>
    {bg && <><p className={bg.calibrated ? 'ok' : 'warn'} role="status">{bg.calibrated ? 'Scale is set. Lengths you trace are to scale.' : 'Scale is not set yet. Tap two points on the picture that you know the distance between.'}</p>
      {scale ? <div className="inline"><Field label={`Real distance between your two points`}>{p => <input {...p} value={real} placeholder="40" onChange={e => setReal(e.target.value)} />}</Field><button type="button" className="btn ink" onClick={apply}>Set scale</button></div> : <button type="button" className="btn" onClick={() => setMode('scale')}>{bg.calibrated ? 'Set the scale again' : 'Pick the two points'}</button>}
      <Field label="Picture strength">{p => <input {...p} type="range" min={10} max={100} value={bg.opacity * 100} onChange={e => setSite({ ...site, background: { ...bg, opacity: +e.target.value / 100 } }, 'drag')} />}</Field>
      <button type="button" className="btn danger" onClick={() => setSite({ ...site, background: null })}>Remove picture</button></>}
    {err && <p className="err" role="alert">{err}</p>}</div>;
}
export function GroundRules({ job, setSite }: { job: Job; setSite: Set }) {
  const s = job.site; return <div className="grid2"><Segmented label="Your lengths were measured" value={s.lengthBasis} onChange={v => setSite({ ...s, lengthBasis: v })} options={[['ground', 'Along the ground'], ['level', 'Level, from a plan']]} /><NumField label="Frost depth" unit="in" max={96} value={s.frostDepthIn} hint={`Posts go at least this deep. Ask your building office. ${num(s.frostDepthIn / 12, 1)} ft now.`} onChange={v => setSite({ ...s, frostDepthIn: v })} /></div>;
}
