import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Design, LeadCustomer, Supplier } from './model';
import { checkCustomer, emptyCustomer, WHEN } from './model';
import { compareStyles, describeStyle, estimate, heightFor, priceText, specOf, type Estimate } from './estimate';
import { addGate, addSide, GATE_SIZES, gateSizeId, patchGate, removeSide, setSide, sides, withSite } from './edit';
import { freshDesign, shape, SHAPES, type ShapeId } from './suppliers';
import { cleanDesign, packDesign, unpackDesign } from './share';
import { bomCsv } from './csv';
import { backend } from './backend';
import { logoPng, Logo, Swatch, theme, Yard3D } from './bits';
import { Plan } from '../ui/Plan';
import { Check, FeetField, Field, Segmented, Select, TextField } from '../ui/fields';
import { copyText, download, fileName } from '../ui/store';
import { fmtFt, money, num, plural } from '../engine/units';
import { today } from '../engine/jobs';

type Step = 'fence' | 'yard' | 'gates' | 'list' | 'send' | 'done';
const STEPS: [Step, string][] = [['fence', 'Fence'], ['yard', 'Yard'], ['gates', 'Gates'], ['list', 'Parts list']];
const keyOf = (slug: string) => 'postline.plan.' + slug;
interface SavedPlan { id: string; name: string; at: string; design: Design }
const store = { get<T>(k: string, d: T): T { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) as T : d; } catch { return d; } }, set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };

export function Planner({ s, embed, shared }: { s: Supplier; embed: boolean; shared?: string | undefined }) {
  const first = useMemo(() => { const l = shared ? unpackDesign(shared) : null; return l ?? cleanDesign(store.get<unknown>(keyOf(s.slug), null)) ?? freshDesign(s); }, []); // eslint-disable-line
  const [d, setD] = useState<Design>(first), past = useRef<Design[]>([]), [step, setStep] = useState<Step>('fence'), [view, setView] = useState<'3d' | 'plan'>('3d'), [drawing, setDrawing] = useState(false), [fit, setFit] = useState(0), [sel, setSel] = useState<string | null>(null), [ref, setRef] = useState(''), [say, setSay] = useState(shared && !unpackDesign(shared) ? 'That link could not be read, so here is a fresh plan.' : '');
  const panel = useRef<HTMLDivElement>(null), h = useRef<HTMLHeadingElement>(null);
  const change = useCallback((n: Design | ((x: Design) => Design), how: 'tap' | 'drag' = 'tap') => setD(o => { const v = typeof n === 'function' ? n(o) : n; if (how === 'tap') past.current = [...past.current.slice(-60), o]; return v; }), []);
  const undo = () => { const p = past.current.pop(); if (p) { setD(p); setFit(f => f + 1); } };
  useEffect(() => { const t = setTimeout(() => store.set(keyOf(s.slug), d), 250); return () => clearTimeout(t); }, [d, s.slug]);
  const e = useMemo(() => estimate(s, d), [s, d]), side = useMemo(() => sides(d), [d]);
  const go = (n: Step) => { setStep(n); setDrawing(false); requestAnimationFrame(() => { panel.current?.scrollTo({ top: 0 }); if (window.innerWidth < 980) panel.current?.scrollIntoView({ block: 'start' }); h.current?.focus({ preventScroll: true }); }); };
  const scene = useMemo(() => ({ site: d.site, layout: e.layout, spec: e.spec, look: e.style.look, house: d.house, labels: side.filter(x => x.len >= 6).map(x => { const r = d.site.runs.find(r => r.id === x.runId)!, a = r.points[x.i]!, b = r.points[(x.i + 1) % r.points.length]!, all = d.site.runs.flatMap(r => r.points), c = { x: all.reduce((m, p) => m + p.x, 0) / all.length, y: all.reduce((m, p) => m + p.y, 0) / all.length }, L = Math.hypot(b.x - a.x, b.y - a.y) || 1; let n = { x: (b.y - a.y) / L, y: -(b.x - a.x) / L }; const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (n.x * (m.x - c.x) + n.y * (m.y - c.y) < 0) n = { x: -n.x, y: -n.y }; return { at: { x: m.x + n.x * 5, y: m.y + n.y * 5 }, text: fmtFt(x.len) }; }) }), [d.site, d.house, e.layout, e.spec, e.style, side]);
  const label = `${describeStyle(e)}, ${fmtFt(e.feet)} of fence, ${plural(e.layout.gates.length, 'gate')}.`, empty = !e.layout.posts.length;
  const at = STEPS.findIndex(x => x[0] === step), plan = (step === 'yard' || step === 'gates') && drawing;
  const next = () => { if (step === 'list') go('send'); else go(STEPS[at + 1]![0]); };

  return <div className={'planner' + (embed ? ' embed' : '')} style={theme(s)}>
    {!embed && <header className="bar"><a className="who" href={`#/site/${s.slug}`}><Logo s={s} /><span><b>{s.brand.name}</b><i>{s.brand.tagline}</i></span></a><span className="reach"><a href={`tel:${s.phone.replace(/\D/g, '')}`}>{s.phone}</a><i>{s.hours}</i></span></header>}
    {s.sample && <p className="sample">Demo. {s.brand.name} is not a real business, and every price is a sample.</p>}
    <main>
      <section className="stage" aria-label="Your fence">
        <div className="tabs2" role="group" aria-label="View"><button type="button" aria-pressed={view === '3d' && !plan} onClick={() => { setView('3d'); setDrawing(false); }}>3D</button><button type="button" aria-pressed={view === 'plan' || plan} onClick={() => setView('plan')}>From above</button></div>
        <button type="button" className="undo" onClick={undo} disabled={!past.current.length}>Undo</button>
        {view === '3d' && !plan && !empty ? <Yard3D scene={scene} label={label} />
          : <><Plan site={d.site} layout={e.layout} mode={drawing ? 'draw' : 'move'} selected={sel} label={label} fitKey={fit} onSelect={setSel} onChange={(n, how) => change(x => withSite(x, n), how)} />{(drawing || empty) && <p className="tiphint">{empty && !drawing ? 'No fence yet. Pick a shape, or draw your own.' : 'Tap each corner. Tap the first corner again to close the shape.'}</p>}</>}
        <p className="stats" aria-live="polite"><b>{fmtFt(Math.round(e.feet * 2) / 2)}</b> of fence <b>{e.layout.posts.length}</b> posts <b>{e.layout.gates.length}</b> {e.layout.gates.length === 1 ? 'gate' : 'gates'}</p>
      </section>
      <section className="panel" ref={panel}>
        {step !== 'done' && <nav className="steps" aria-label="Steps">{STEPS.map(([k, t], i) => <button key={k} type="button" aria-current={step === k || (k === 'list' && step === 'send') ? 'step' : undefined} onClick={() => go(k)}><span>{i + 1}</span>{t}</button>)}</nav>}
        <div className="body">
          {say && <p className="flash" role="status">{say}</p>}
          {step === 'fence' && <FenceStep s={s} d={d} e={e} change={change} h={h} />}
          {step === 'yard' && <YardStep d={d} e={e} change={change} h={h} drawing={drawing} sel={sel} setSel={setSel} onDraw={on => { setDrawing(on); setView(on ? 'plan' : '3d'); if (on) change(x => ({ ...x, house: null, site: { ...x.site, runs: [], gates: [] } })); setFit(f => f + 1); }} refit={() => setFit(f => f + 1)} />}
          {step === 'gates' && <GateStep d={d} e={e} change={change} h={h} />}
          {step === 'list' && <ListStep s={s} d={d} e={e} change={change} h={h} say={setSay} load={x => { change(x); setFit(f => f + 1); }} />}
          {step === 'send' && <SendStep s={s} d={d} e={e} h={h} back={() => go('list')} sent={r => { setRef(r); go('done'); }} />}
          {step === 'done' && <Done s={s} d={d} e={e} h={h} refNo={ref} again={() => { change({ ...freshDesign(s), styleId: d.styleId }); setFit(f => f + 1); go('fence'); }} />}
        </div>
        {step !== 'send' && step !== 'done' && <footer className="foot"><div className="sum"><span>{s.settings.priceMode === 'hidden' ? 'Materials' : 'Materials, before tax and delivery'}</span><b aria-live="polite">{empty ? 'No fence yet' : priceText(s, e.subtotal, money)}</b></div><button type="button" className="go" disabled={empty} onClick={next}>{step === 'list' ? 'Send to the yard' : `Next: ${STEPS[at + 1]![1].toLowerCase()}`}</button></footer>}
      </section>
    </main>
  </div>;
}
type H = { h: React.RefObject<HTMLHeadingElement | null> };
type Ch = { change: (n: Design | ((x: Design) => Design)) => void };

function FenceStep({ s, d, e, change, h }: { s: Supplier; d: Design; e: Estimate } & H & Ch) {
  const all = useMemo(() => compareStyles(s, d), [s, d]), cur = e.style, base = all.find(x => x.style.id === cur.id)!;
  return <><h2 ref={h} tabIndex={-1}>Which fence?</h2><p className="lead">{s.settings.intro}</p>
    <div className="styles" role="radiogroup" aria-label="Fence">{all.map(({ style: st, subtotal, heightFt }) => { const on = st.id === cur.id, diff = subtotal - base.subtotal;
      return <label key={st.id} className={'style' + (on ? ' on' : '')}><input type="radio" name="style" checked={on} onChange={() => change(x => ({ ...x, styleId: st.id, heightFt: heightFor(st, x.heightFt), leaveOut: [] }))} /><Swatch spec={specOf(st, heightFt)} look={st.look} /><span className="t"><b>{st.name}</b><i>{st.blurb}</i>{s.settings.priceMode !== 'hidden' && <em>{on ? 'Your pick' : Math.abs(diff) < 500 ? 'About the same' : `${diff > 0 ? '+' : '−'}${money(Math.round(Math.abs(diff) / 1000) * 1000, true)}`}</em>}</span></label>; })}</div>
    <Segmented label="Height" value={String(e.spec.heightFt)} options={cur.heights.map(v => [String(v), `${v} ft`] as const)} onChange={v => change(x => ({ ...x, heightFt: Number(v) }))} />
    {e.spec.heightFt > 6 && <p className="note check">{e.notes.find(n => n.code === 'tall')?.text}</p>}</>;
}
const SHAPE_ART: Record<ShapeId, string> = { back: 'M14 12H8v24h40V12h-6', around: 'M8 8h40v28H8z', corner: 'M8 10h38v28', straight: 'M6 24h44' };
function YardStep({ d, e, change, h, drawing, onDraw, sel, setSel, refit }: { d: Design; e: Estimate; drawing: boolean; onDraw: (on: boolean) => void; sel: string | null; setSel: (v: string | null) => void; refit: () => void } & H & Ch) {
  const side = sides(d), [more, setMore] = useState<string | null>(null);
  return <><h2 ref={h} tabIndex={-1}>What shape is it?</h2>
    <div className="shapes">{SHAPES.map(x => <button key={x.id} type="button" onClick={() => { if (drawing) onDraw(false); change(o => ({ ...o, ...shape(x.id) })); refit(); }}><svg viewBox="0 0 56 44" aria-hidden="true">{x.id === 'back' && <rect x="14" y="2" width="28" height="14" className="hs" />}<path d={SHAPE_ART[x.id]} /></svg><b>{x.name}</b></button>)}<button type="button" aria-pressed={drawing} onClick={() => onDraw(!drawing)}><svg viewBox="0 0 56 44" aria-hidden="true"><path d="M8 34 20 12l16 14 12-16" strokeDasharray="5 4" /></svg><b>{drawing ? 'Done drawing' : 'Draw my own'}</b></button></div>
    <h3>Type the length of each side</h3><p className="lead">Pace it out or use a tape. Write it like 45 or 45' 6". You can also drag the corners in the view from above.</p>
    {!side.length && <p className="empty">Tap two corners on the plan to make the first side.</p>}
    <ol className="sides">{side.map((x, i) => <li key={x.id} className={sel === x.id ? 'on' : ''} onFocus={() => setSel(x.id)}><span className="n">{i + 1}</span><span className="nm">{x.name}</span>{x.canType ? <FeetField bare min={2} label={`Length of ${x.name}`} value={x.len} onChange={v => change(o => setSide(o, x.runId, x.i, v))} /> : <span className="fixed">{fmtFt(x.len)} closes the shape</span>}<button type="button" className="link" aria-expanded={more === x.id} onClick={() => setMore(more === x.id ? null : x.id)}>{x.slopePct ? `${x.slopePct}% slope` : 'Slope'}</button>
      {more === x.id && <div className="slope"><Segmented label="How steep is this side?" value={x.slopePct === 0 ? '0' : x.slopePct <= 8 ? '6' : x.slopePct <= 16 ? '12' : '25'} options={[['0', 'Flat'], ['6', 'Gentle'], ['12', 'Sloped'], ['25', 'Steep']]} onChange={v => change(o => ({ ...o, site: { ...o.site, runs: o.site.runs.map(r => ({ ...r, segments: r.segments.map(g => (g.id === x.id ? { ...g, slopePct: Number(v) } : g)) })) } }))} /><p className="hint">Gentle drops about 6 ft over 100 ft, sloped 12 ft, steep 25 ft.</p>{x.slopePct > 0 && <Segmented label="How should the fence follow it?" value={d.site.runs.flatMap(r => r.segments).find(g => g.id === x.id)?.grade ?? 'rack'} options={[['rack', 'Angled with the ground'], ['step', 'Level steps']]} onChange={v => change(o => ({ ...o, site: { ...o.site, runs: o.site.runs.map(r => ({ ...r, segments: r.segments.map(g => (g.id === x.id ? { ...g, grade: v } : g)) })) } }))} />}<button type="button" className="link bad" onClick={() => change(o => removeSide(o, x.runId, x.i))}>Remove this side</button></div>}</li>)}</ol>
    <div className="row"><button type="button" className="ghost" onClick={() => { change(o => addSide(o, 20, 90)); refit(); }}>Add a side</button><button type="button" className="ghost" onClick={() => { change(o => addSide(o, 30, 0, true)); refit(); }}>Add a separate section</button></div>
    <Check label="There is a pool inside this fence" checked={d.pool} onChange={v => change(o => ({ ...o, pool: v }))} /><Check label="The ground is open and windy, or near the coast" checked={!!d.windy} onChange={v => change(o => ({ ...o, windy: v }))} /><Check label="Part of it stands on or near a retaining wall" checked={!!d.wall} onChange={v => change(o => ({ ...o, wall: v }))} />
    <Notes e={e} only={['pool', 'pool-type', 'pool-height', 'wind', 'wall', 'vinyl-rack', 'panel-rack']} /></>;
}
function GateStep({ d, e, change, h }: { d: Design; e: Estimate } & H & Ch) {
  const side = sides(d);
  return <><h2 ref={h} tabIndex={-1}>Where do you need gates?</h2><p className="lead">A 4 ft gate fits most mowers. A 10 ft double gate lets a trailer through.</p>
    {!d.site.gates.length && <p className="empty">No gates yet.</p>}
    {d.site.gates.map((g, i) => { const on = side.find(x => x.id === g.segmentId), max = Math.max(0, (on?.len ?? 0) - g.opening - 0.5), iss = e.layout.issues.find(x => x.gateId === g.id && x.level === 'error');
      return <fieldset key={g.id} className="gate"><legend>Gate {i + 1}</legend><div className="two"><Select label="Size" value={gateSizeId(g)} options={GATE_SIZES.map(z => [z.id, z.label] as const)} onChange={v => { const z = GATE_SIZES.find(x => x.id === v)!; change(o => patchGate(o, g.id, { opening: z.opening, kind: z.kind })); }} /><Select label="On" value={g.segmentId} options={side.map(x => [x.id, `${x.name}, ${fmtFt(x.len)}`] as const)} onChange={v => { const x = side.find(q => q.id === v)!; change(o => patchGate(o, g.id, { segmentId: v, offset: Math.max(0, Math.round((x.len - g.opening) / 2)) })); }} /></div>
        <Field label="Slide it along the side">{p => <input {...p} type="range" min={0} max={Math.max(1, Math.floor(max * 2) / 2)} step={0.5} value={Math.min(g.offset, max)} onChange={ev => change(o => patchGate(o, g.id, { offset: Number(ev.target.value) }))} aria-valuetext={`${fmtFt(g.offset)} from the start of the side`} />}</Field>
        {iss && <p className="note stop" role="alert">{iss.message}</p>}<button type="button" className="link bad" onClick={() => change(o => ({ ...o, site: { ...o.site, gates: o.site.gates.filter(x => x.id !== g.id) } }))}>Remove gate {i + 1}</button></fieldset>; })}
    <div className="row"><button type="button" className="ghost" onClick={() => change(o => addGate(o, 'w4'))}>Add a walk gate</button><button type="button" className="ghost" onClick={() => change(o => addGate(o, 'd10'))}>Add a double gate</button></div></>;
}
const Notes = ({ e, only, not }: { e: Estimate; only?: string[]; not?: string }) => <ul className="notes">{e.notes.filter(n => (!only || only.includes(n.code)) && n.level !== not).map(n => <li key={n.code + n.text.slice(0, 20)} className={'note ' + n.level}>{n.text}</li>)}</ul>;
function ListStep({ s, d, e, change, h, say, load }: { s: Supplier; d: Design; e: Estimate; say: (t: string) => void; load: (d: Design) => void } & H & Ch) {
  const [saved, setSaved] = useState<SavedPlan[]>(() => store.get('postline.saved.' + s.slug, [])), [busy, setBusy] = useState(false), show = s.settings.priceMode === 'exact', groups = [...new Set(e.lines.map(l => l.group))];
  const pdf = async () => { setBusy(true); try { const m = await import('./pdf'); m.planPdf(s, d, e, { kind: 'customer', prices: s.settings.priceMode, date: today(), logoPng: await logoPng(s.brand.logo) }).save(`${fileName(s.brand.name)}-fence-plan.pdf`); } catch (x) { console.warn(x); say('The PDF could not be made. Your plan is safe; try again.'); } finally { setBusy(false); } };
  const keep = (l: SavedPlan[]) => { setSaved(l); if (!store.set('postline.saved.' + s.slug, l)) say('This browser would not save the plan. Copy the link instead.'); };
  return <><h2 ref={h} tabIndex={-1}>Your parts list</h2><p className="lead">{describeStyle(e)}. Untick anything you already have.</p>
    {e.blocked && <Notes e={{ ...e, notes: e.notes.filter(n => n.level === 'stop') }} />}
    <table className="bom"><thead><tr><th className="c"><span className="vh">Include</span></th><th className="q">Qty</th><th>Item</th>{show && <th className="m">Price</th>}</tr></thead>{groups.map(g => <tbody key={g}><tr className="g"><th colSpan={show ? 4 : 3} scope="rowgroup">{g}</th></tr>{e.lines.filter(l => l.group === g).map(l => <tr key={l.role} className={l.leftOut ? 'off' : ''}><td className="c"><input type="checkbox" aria-label={`Include ${l.name}`} checked={!l.leftOut} onChange={() => change(o => ({ ...o, leaveOut: l.leftOut ? o.leaveOut.filter(r => r !== l.role) : [...o.leaveOut, l.role] }))} /></td><td className="q">{num(l.qty)}</td><td><details><summary>{l.name}<i>{l.sku || 'ask the yard'}{!l.inStock && <u>Special order</u>}</i></summary><p>{l.why.join(' ')}</p></details></td>{show && <td className="m">{l.total === null ? 'Ask' : money(l.total)}</td>}</tr>)}</tbody>)}</table>
    {s.settings.priceMode === 'hidden' ? <p className="tot"><b>{s.settings.promise}</b></p> : <dl className="tot">{show && <><dt>Materials</dt><dd>{money(e.subtotal)}</dd>{s.settings.showTax && <><dt>Sales tax {s.settings.taxPct}%</dt><dd>{money(e.tax)}</dd></>}</>}<dt className="big">{show && s.settings.showTax ? 'Estimated total' : 'Estimated materials'}</dt><dd className="big">{show ? money(e.total) : priceText(s, e.subtotal, money)}</dd>{s.settings.delivery && <><dt>Delivery, if you want it</dt><dd>{e.delivery ? `from ${money(e.delivery, true)}` : 'free on this order'}</dd></>}</dl>}
    <Notes e={e} not="stop" />
    <div className="row"><button type="button" className="ghost" onClick={pdf} disabled={busy}>{busy ? 'Making the PDF' : 'Save as PDF'}</button><button type="button" className="ghost" onClick={() => download(`${fileName(s.brand.name)}-parts-list.csv`, new Blob([bomCsv({ yard: s.brand.name, ref: '', prices: show, lines: e.lines.filter(l => !l.leftOut) })], { type: 'text/csv' }))}>Spreadsheet (CSV)</button><button type="button" className="ghost" onClick={async () => { const u = location.href.split('#')[0] + `#/p/${s.slug}/${packDesign(d)}`; say(await copyText(u) ? 'Link copied. Anyone with it can open this plan.' : u); }}>Copy a link</button><button type="button" className="ghost" onClick={() => { keep([{ id: Date.now().toString(36), name: `${e.style.name}, ${Math.round(e.feet)} ft`, at: new Date().toLocaleDateString(), design: d }, ...saved].slice(0, 12)); say('Saved in this browser.'); }}>Save this plan</button></div>
    {saved.length > 0 && <><h3>Saved plans</h3><ul className="saved">{saved.map(p => <li key={p.id}><button type="button" className="link" onClick={() => { const c = cleanDesign(p.design); if (c) { load(c); say(`Opened ${p.name}.`); } }}>{p.name}</button><i>{p.at}</i><button type="button" className="link bad" aria-label={`Delete ${p.name}`} onClick={() => keep(saved.filter(x => x.id !== p.id))}>Delete</button></li>)}</ul></>}</>;
}
function SendStep({ s, d, e, h, back, sent }: { s: Supplier; d: Design; e: Estimate; back: () => void; sent: (ref: string) => void } & H) {
  const [c, setC] = useState<LeadCustomer>(() => ({ ...emptyCustomer(), branchId: s.branches[0]?.id ?? '' })), [err, setErr] = useState<Partial<Record<string, string>>>({}), [fail, setFail] = useState(''), [busy, setBusy] = useState(false), form = useRef<HTMLFormElement>(null);
  const set = (p: Partial<LeadCustomer>) => { setC(x => ({ ...x, ...p })); setErr(x => { const n = { ...x }; Object.keys(p).forEach(k => delete n[k]); return n; }); };
  const go = async (ev: React.FormEvent) => { ev.preventDefault(); const bad = checkCustomer(c); setErr(bad); if (Object.keys(bad).length) { requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus()); return; } setBusy(true); setFail(''); try { const r = await backend.send(s, d, c); if (r.ok) sent(r.lead.ref); else { setErr(r.fields ?? {}); setFail(r.error); } } catch (x) { setFail(x instanceof Error ? `${x.message} Nothing was lost; try again, or call ${s.phone}.` : 'It did not go through. Try again.'); } finally { setBusy(false); } };
  const In = ({ k, label, type, ac, hint }: { k: 'name' | 'email' | 'phone' | 'zip'; label: string; type?: string; ac: string; hint?: string }) => Input(label, c[k], v => set({ [k]: v }), err[k], type, ac, hint);
  return <form ref={form} noValidate onSubmit={go}><h2 ref={h} tabIndex={-1}>Send it to {s.brand.name}</h2><p className="lead">{describeStyle(e)}, {fmtFt(Math.round(e.feet))}, {plural(e.layout.gates.length, 'gate')}. {s.settings.promise}</p>
    <div className="fields">{In({ k: 'name', label: 'Name', ac: 'name' })}{In({ k: 'phone', label: 'Phone', type: 'tel', ac: 'tel' })}{In({ k: 'email', label: 'Email', type: 'email', ac: 'email', hint: 'Phone or email is enough.' })}{In({ k: 'zip', label: 'ZIP code for the job', ac: 'postal-code' })}</div>
    <Segmented label="I am" value={c.role} options={[['homeowner', 'A homeowner'], ['contractor', 'A contractor']]} onChange={v => set({ role: v })} />
    <div className="fields"><Select label="When do you need it?" value={c.when} options={WHEN.map(w => [w, w] as const)} onChange={v => set({ when: v })} />{s.branches.length > 1 && <Select label="Nearest branch" value={c.branchId} options={s.branches.map(b => [b.id, b.name] as const)} onChange={v => set({ branchId: v })} />}<Select label="Who is putting it up?" value={c.installer} options={[['', 'Choose one'], ['self', 'I am'], ['have', 'I have an installer'], ['need', 'I need an installer']]} onChange={v => set({ installer: v })} /><Select label="Pick up or delivery?" value={c.receive} options={[['unsure', 'Not sure yet'], ['pickup', 'Pick up'], ...(s.settings.delivery ? [['delivery', 'Delivery'] as const] : [])] as const} onChange={v => set({ receive: v })} /></div>
    <TextField label="Anything we should know?" rows={3} value={c.notes} onChange={v => set({ notes: v })} />
    {fail && <p className="note stop" role="alert">{fail}</p>}<div className="row end"><button type="button" className="ghost" onClick={back}>Back to the list</button><button type="submit" className="go" disabled={busy}>{busy ? 'Sending' : 'Send request'}</button></div>
    <p className="fine">Your details go to {s.brand.name} and nowhere else. Sending this does not place an order.</p></form>;
}
const Input = (label: string, value: string, on: (v: string) => void, error?: string, type = 'text', ac = 'off', hint?: string) => <Field label={label} error={error ?? null} {...(hint ? { hint } : {})}>{p => <input {...p} type={type} value={value} autoComplete={ac} onChange={e => on(e.target.value)} />}</Field>;
function Done({ s, d, e, h, refNo, again }: { s: Supplier; d: Design; e: Estimate; refNo: string; again: () => void } & H) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  return <div className="done"><h2 ref={h} tabIndex={-1}>The yard has your plan.</h2><p className="refno">{refNo}</p><p>{s.settings.promise} Quote this number if you call {s.phone}.</p>
    <ol><li>Someone at the counter checks the list against your plan.</li><li>They come back to you with a price and what is in stock.</li><li>You measure once more, then order.</li></ol>
    {bad && <p className="note stop" role="alert">{bad}</p>}<div className="row"><button type="button" className="go" disabled={busy} onClick={async () => { setBusy(true); try { const m = await import('./pdf'); m.planPdf(s, d, e, { kind: 'customer', ref: refNo, prices: s.settings.priceMode, date: today(), logoPng: await logoPng(s.brand.logo) }).save(`${refNo}-fence-plan.pdf`); } catch { setBad('The PDF could not be made. The yard still has your request.'); } finally { setBusy(false); } }}>Keep a PDF copy</button><button type="button" className="ghost" onClick={again}>Start another plan</button></div></div>;
}
