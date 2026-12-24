import { useMemo, useState } from 'react';
import type { Alternative, Fire, Guidance, Preferences, Project, Side, Site } from '../engine/types';
import { COST_BOOK, DEFAULT_GUIDANCE, GUIDANCE_NOTES, newId, newProject } from '../engine/defaults';
import { generateLayouts, summarise, type Layout } from '../engine/generate';
import { sideDepth, sideLength } from '../engine/geometry';
import { costOf, rate } from '../engine/costs';
import { runChecks } from '../engine/checks';
import { itemQuantities, nearestToHouse } from '../engine/quantities';
import { isHard } from '../engine/surfaces';
import { BID_QUESTIONS, levelBid, scopeLines, verdict } from '../engine/bids';
import { clear, money, moneyRound, num } from '../engine/format';
import { sampleBids } from '../engine/sample';
import { buildPacket } from '../pdf/packet';
import { fromJson } from '../engine/serialize';
import { Check, Feet, Num, Select, Text } from './fields';
import { PageView, Thumb } from './PlanSvg';
import { setProject, update } from './store';
import { saveJson, savePdf, savePng, saveSvg, today } from './exporters';

const ALL: Side[] = ['top', 'right', 'bottom', 'left'];
const go = (h: string) => { location.hash = h; };

export function openFile(f: File | undefined, done: (err: string) => void) {
  if (!f) return;
  f.text().then((t) => { setProject(fromJson(t)); done(''); go('#/app'); }).catch((e: Error) => done(e.message));
}

/* ------------------------------------------------ yard ------------------------------------------------ */
export function YardView({ project }: { project: Project | null }) {
  const p = useMemo(() => project ?? newProject(), [project]);
  const [layouts, setLayouts] = useState<Layout[] | null>(null);
  const save = (f: (q: Project) => Project) => { setLayouts(null); setProject(f(p)); };
  const site = (d: Partial<Site>) => save((q) => ({ ...q, site: fix({ ...q.site, ...d }) }));
  const house = (d: Partial<Site['house']>) => save((q) => ({ ...q, site: fix({ ...q.site, house: { ...q.site.house, ...d } }) }));
  const pref = (d: Partial<Preferences>) => save((q) => ({ ...q, prefs: { ...q.prefs, ...d } }));
  const s = p.site, h = s.house, L = sideLength(s, h.side);
  const keep = p.alternatives.find((a) => a.id === p.activeId)!.items.filter((i) => i.existing);
  const make = () => { if (!project) setProject(p); setLayouts(generateLayouts(p, p.prefs, keep)); };
  const take = (ls: Layout[]) => {
    const fresh: Alternative[] = ls.map((l) => ({ id: newId('a'), name: l.name, items: l.items.map((i) => ({ ...i, id: i.existing ? i.id : newId() })), notes: l.notes }));
    update((q) => ({ ...q, alternatives: [...q.alternatives.filter((a) => a.items.some((i) => !i.existing)), ...fresh].slice(-8), activeId: fresh[0].id }));
    go('#/app');
  };
  const wall = h.side === 'top' || h.side === 'bottom' ? 'left' : 'top';
  return <div className="yard-view">
    <form className="yard-form" onSubmit={(e) => { e.preventDefault(); make(); }}>
      <h1>Your yard</h1>
      <p className="lede">A tape measure and ten minutes. Type 48 or 48'6". You can change any of it later.</p>
      <fieldset><legend>Outline</legend><div className="grid2">
        <Feet label="Width, left to right" value={s.width} min={10} onChange={(width) => site({ width })} /><Feet label="Depth, top to bottom" value={s.depth} min={10} onChange={(depth) => site({ depth })} />
      </div></fieldset>
      <fieldset><legend>House wall</legend><div className="grid2">
        <Select<Side> label="House is along the" value={h.side} onChange={(side) => save((q) => ({ ...q, site: fix({ ...q.site, house: { ...h, side }, fences: { top: side !== 'top', bottom: side !== 'bottom', left: side !== 'left', right: side !== 'right' } }) }))} options={[['top', 'Top of the drawing'], ['bottom', 'Bottom'], ['left', 'Left side'], ['right', 'Right side']]} />
        <Feet label="Wall length" value={h.length} min={4} max={L} onChange={(length) => house({ length })} />
        <Feet label={`Wall starts, from ${wall}`} value={h.start} max={L - 4} onChange={(start) => house({ start })} />
        <Feet label="Back door, from start of wall" value={h.door} max={h.length} onChange={(door) => house({ door })} />
        <Feet label="House projects into yard" value={h.projection} max={sideDepth(s, h.side) - 5} onChange={(projection) => house({ projection })} />
        <Select label="Top of the drawing faces" value={String(((s.northDeg % 360) + 360) % 360)} onChange={(v) => site({ northDeg: +v })} options={[...[['0', 'North'], ['45', 'North-east'], ['90', 'East'], ['135', 'South-east'], ['180', 'South'], ['225', 'South-west'], ['270', 'West'], ['315', 'North-west']], ...(s.northDeg % 45 ? [[String(((s.northDeg % 360) + 360) % 360), `${s.northDeg} degrees`]] : [])] as [string, string][]} />
      </div>
        <div className="row wrap" role="group" aria-label="Fences">{ALL.map((x) => <Check key={x} label={`Fence, ${x}`} checked={s.fences[x]} onChange={(v) => site({ fences: { ...s.fences, [x]: v } })} />)}</div>
        <Num label="Narrowest gate or gap to the yard" suffix="in" blank placeholder="not measured" min={12} max={400} value={s.facts.gateWidthIn} onChange={(v) => site({ facts: { ...s.facts, gateWidthIn: v } })} hint="Decides whether machinery can get in, which moves bids a lot." />
      </fieldset>
      <fieldset><legend>What you want</legend><div className="grid2">
        <Num label="Budget" prefix="$" value={p.prefs.budget} onChange={(v) => pref({ budget: v! })} />
        <Select label="Eating outside" value={String(p.prefs.diners)} onChange={(v) => pref({ diners: +v as 0 | 4 | 6 | 8 })} options={[['0', 'No table'], ['4', 'Table for 4'], ['6', 'Table for 6'], ['8', 'Table for 8']]} />
        <Select<Fire | 'none'> label="Fire" value={p.prefs.fire} onChange={(fire) => pref({ fire })} options={[['gas', 'Gas, built in'], ['portable', 'Portable, wood'], ['wood', 'Open wood fire'], ['none', 'No fire']]} />
        <Num label="Lounge chairs" value={p.prefs.loungeSeats} max={8} onChange={(v) => pref({ loungeSeats: Math.round(v!) })} />
        <Select label="Paving you would like" value={p.prefs.surface} onChange={(surface) => pref({ surface })} options={[['pavers', 'Concrete pavers'], ['flagstone', 'Flagstone'], ['concrete', 'Poured concrete'], ['gravel', 'Compacted gravel']]} />
        <Select label="Planting" value={p.prefs.planting} onChange={(planting) => pref({ planting })} options={[['light', 'One bed'], ['medium', 'Two beds and a tree'], ['full', 'Beds all round']]} />
      </div></fieldset>
      <div className="row wrap"><button className="btn">Give me a starting layout</button><button type="button" className="btn ghost" onClick={() => { if (!project) setProject(p); go('#/app'); }}>Draw it myself</button></div>
      {!!keep.length && <p className="muted fine">Layouts will be planned around {keep.length} thing{keep.length > 1 ? 's' : ''} you marked as already there.</p>}
      {!keep.length && <p className="muted fine">Big tree staying? Choose "Draw it myself", add it as an existing tree, then come back here.</p>}
    </form>
    <div className="yard-out" aria-live="polite">
      {!layouts ? <figure><Thumb site={s} items={keep} label="Your yard to scale" /><figcaption>{num(s.width * s.depth, 0)} sq ft, before anything is added</figcaption></figure>
        : <><div className="out-head"><h2>Three ways to start</h2><button type="button" className="btn small" onClick={() => take(layouts)}>Open all three</button></div>
          <p className="muted">Worked out from your measurements and the clearance distances. The same measurements always give the same drawings.</p>
          {layouts.map((l) => { const r = summarise(l, p); return <article key={l.name} className="layout"><Thumb site={s} items={l.items} label={l.name} /><div><h3>{l.name}</h3><p>{l.blurb}</p><p className="mono">{moneyRound(r.total.likely)} likely <small>({moneyRound(r.total.low)} to {moneyRound(r.total.high)})</small></p>{l.notes.map((n) => <p key={n} className="muted fine">{n}</p>)}<button type="button" className="btn small ghost" onClick={() => take([l])}>Open {l.name}</button></div></article>; })}</>}
    </div>
  </div>;
}
/** keep the house on its edge when the yard changes size */
function fix(s: Site): Site {
  const L = sideLength(s, s.house.side), start = Math.min(s.house.start, L - 4), length = Math.max(4, Math.min(s.house.length, L - start));
  return { ...s, house: { ...s.house, start, length, door: Math.min(s.house.door, length), projection: Math.min(s.house.projection, sideDepth(s, s.house.side) - 5) } };
}

/* ------------------------------------------------ prices ------------------------------------------------ */
export function PricesView({ project: p }: { project: Project }) {
  const setRate = (key: string, f: 'low' | 'likely' | 'high', v: number) => update((q) => ({ ...q, costs: { ...q.costs, [key]: { ...rate(q.costs, key), [f]: v } } }));
  const g = (f: (x: Guidance) => Guidance) => update((q) => ({ ...q, guidance: f(q.guidance) }));
  const fireSet = (k: Fire, d: Partial<Guidance['fire']['gas']>) => g((x) => ({ ...x, fire: { ...x.fire, [k]: { ...x.fire[k], ...d } } }));
  const spec = (k: keyof Project['specs'], label: string, suffix: string, max = 24) => <Num key={k} label={label} suffix={suffix} value={p.specs[k]} max={max} min={k === 'sqftPerPlant' || k === 'compaction' ? 1 : 0} onChange={(v) => update((q) => ({ ...q, specs: { ...q.specs, [k]: v! } }))} />;
  const F: [Fire, string][] = [['gas', 'Gas, built in'], ['portable', 'Portable, wood'], ['wood', 'Open wood fire']];
  return <div className="doc">
    <h1>Prices and distances</h1>
    <p className="lede">Every number behind the estimate and the checks. Change any of them: get one local quote and the rest of your plan gets sharper.</p>
    <h2>Unit prices, installed</h2>
    <div className="scroll"><table className="prices"><thead><tr><th>Item</th><th>Per</th><th>Low</th><th>Likely</th><th>High</th><th>Where it comes from</th></tr></thead><tbody>
      {COST_BOOK.map((c) => { const r = rate(p.costs, c.key), mine = !!p.costs[c.key], odd = r.low > r.likely || r.likely > r.high; return <tr key={c.key}><th scope="row">{c.label}</th><td>{c.unit}</td>
        {(['low', 'likely', 'high'] as const).map((f) => <td key={f}><Num hideLabel label={`${c.label}, ${f}`} prefix="$" value={r[f]} onChange={(v) => setRate(c.key, f, v!)} /></td>)}
        <td className="basis">{odd ? <b className="flag">Low, likely and high are out of order.</b> : mine ? <><b>Your price.</b> <button type="button" className="link" onClick={() => update((q) => { const { [c.key]: _, ...costs } = q.costs; return { ...q, costs }; })}>Put back ours</button></> : <><b>{c.basis === 'searched' ? 'Published guides.' : 'Assumption.'}</b> {c.source}</>}</td></tr>; })}
    </tbody></table></div>
    <h2>Your own lines</h2>
    <p className="muted">Drain, retaining wall, lighting, a quote you already have. These go on the bid form too.</p>
    {p.allowances.map((a) => <div className="allow" key={a.id}><Text label="What" value={a.label} onChange={(label) => update((q) => ({ ...q, allowances: q.allowances.map((x) => (x.id === a.id ? { ...x, label } : x)) }), 'al' + a.id)} />{(['low', 'likely', 'high'] as const).map((f) => <Num key={f} label={f[0].toUpperCase() + f.slice(1)} prefix="$" value={a[f]} onChange={(v) => update((q) => ({ ...q, allowances: q.allowances.map((x) => (x.id === a.id ? { ...x, [f]: v! } : x)) }))} />)}<button type="button" className="btn small ghost" onClick={() => update((q) => ({ ...q, allowances: q.allowances.filter((x) => x.id !== a.id) }))}>Remove</button></div>)}
    <div className="row"><button type="button" className="btn small ghost" onClick={() => update((q) => ({ ...q, allowances: [...q.allowances, { id: newId('l'), label: 'Drain', low: 500, likely: 1000, high: 2000 }] }))}>Add a line</button><Num className="inline" label="Contingency" suffix="%" value={p.contingencyPct} max={100} onChange={(v) => update((q) => ({ ...q, contingencyPct: v! }))} /></div>
    <h2>Clearances</h2>
    <p className="muted">These are starting points from published guides, not your local rules. Cities, HOAs and manufacturers set their own fire distances: look yours up and type it in.</p>
    <div className="grid2 narrow"><Feet label="Walkway width" value={p.guidance.walkway} min={1} max={10} hint={GUIDANCE_NOTES.walkway} onChange={(walkway) => g((x) => ({ ...x, walkway }))} /><Feet label="Chair pull-out, from table edge" value={p.guidance.chairPull} min={1} max={8} hint={GUIDANCE_NOTES.chairPull} onChange={(chairPull) => g((x) => ({ ...x, chairPull }))} /></div>
    <div className="scroll"><table className="prices"><thead><tr><th>Fire pit distance to</th><th>House</th><th>Fence</th><th>Overhead</th><th>Seats</th><th>Where it comes from</th></tr></thead><tbody>
      {F.map(([k, t]) => <tr key={k}><th scope="row">{t}</th>{(['structure', 'fence', 'overhead', 'seat'] as const).map((f) => <td key={f}><Feet hideLabel label={`${t}, distance to ${f === 'structure' ? 'house' : f}`} value={p.guidance.fire[k][f]} max={100} onChange={(v) => fireSet(k, { [f]: v })} /></td>)}<td className="basis">{GUIDANCE_NOTES[k]}</td></tr>)}
    </tbody></table></div>
    <p className="muted fine">{GUIDANCE_NOTES.overhead} {GUIDANCE_NOTES.seat}</p>
    <button type="button" className="btn small ghost" onClick={() => g(() => structuredClone(DEFAULT_GUIDANCE))}>Put the distances back</button>
    <h2>Depths and waste</h2>
    <p className="muted">Used for the materials take-off. The 4 in. compacted base and 1 in. sand follow the paver industry detail for patios; the rest are common planning figures.</p>
    <div className="grid4">{spec('baseIn', 'Gravel base, compacted', 'in')}{spec('sandIn', 'Bedding sand', 'in')}{spec('paverIn', 'Paver thickness', 'in')}{spec('concreteIn', 'Concrete slab', 'in')}{spec('gravelTopIn', 'Surface gravel', 'in')}{spec('mulchIn', 'Mulch', 'in')}{spec('wastePct', 'Waste, pavers and bulk', '%', 60)}{spec('flagWastePct', 'Waste, flagstone', '%', 60)}{spec('compaction', 'Loose volume per compacted', 'x', 3)}{spec('sqftPerPlant', 'Bed area per plant', 'sq ft', 100)}</div>
  </div>;
}

/* ------------------------------------------------ compare ------------------------------------------------ */
export function CompareView({ project: p }: { project: Project }) {
  const rows = useMemo(() => p.alternatives.map((a) => {
    const c = costOf(a.items, p), k = runChecks(a.items, p.site, p.guidance), q = itemQuantities(a.items, p.site).filter((e) => !e.item.existing);
    const fire = a.items.find((i) => i.kind === 'firepit');
    return { a, c, k, hard: q.filter((e) => isHard(e.item)).reduce((s, e) => s + e.area, 0), bed: q.filter((e) => e.item.kind === 'bed').reduce((s, e) => s + e.area, 0), seats: a.items.reduce((s, i) => s + (i.kind === 'dining' ? i.seats ?? 4 : i.kind === 'seating' ? { chair: 1, sofa: 3, bench: 2 }[i.seat ?? 'chair'] : 0), 0), fire: fire ? clear(nearestToHouse(fire, p.site)) : 'none' };
  }), [p]);
  const cheapest = Math.min(...rows.map((r) => r.c.total.likely));
  const alts = (f: (a: Alternative[]) => Alternative[], active?: string) => update((q) => { const alternatives = f(q.alternatives); return { ...q, alternatives, activeId: active ?? (alternatives.some((a) => a.id === q.activeId) ? q.activeId : alternatives[0].id) }; });
  const line = (label: string, f: (r: (typeof rows)[number]) => React.ReactNode, cls = '') => <tr className={cls}><th scope="row">{label}</th>{rows.map((r) => <td key={r.a.id}>{f(r)}</td>)}</tr>;
  return <div className="doc wide">
    <h1>Compare options</h1>
    <p className="lede">Same yard, same prices, same rules. Only the layout changes.</p>
    <div className="scroll"><table className="compare" style={{ minWidth: 100 + rows.length * 205 }}><thead><tr><td />{rows.map((r) => <th key={r.a.id} scope="col"><Thumb site={p.site} items={r.a.items} label={`Plan of ${r.a.name}`} /><Text hideLabel label="Option name" value={r.a.name} onChange={(name) => alts((as) => as.map((a) => (a.id === r.a.id ? { ...a, name } : a)))} /></th>)}</tr></thead><tbody>
      {line('Likely cost', (r) => <><b className="mono big2">{moneyRound(r.c.total.likely)}</b>{rows.length > 1 && <small>{r.c.total.likely === cheapest ? 'lowest' : `+${moneyRound(r.c.total.likely - cheapest)}`}</small>}</>)}
      {line('Low to high', (r) => <span className="mono">{moneyRound(r.c.total.low)} to {moneyRound(r.c.total.high)}</span>)}
      {line(`Against ${money(p.prefs.budget)}`, (r) => { const d = p.prefs.budget - r.c.total.likely; return d >= 0 ? <span>{moneyRound(d)} to spare</span> : <b className="flag">{moneyRound(-d)} over</b>; })}
      {line('Fit', (r) => (r.k.stops ? <b className="flag">{r.k.stops} not fitting</b> : r.k.warns ? <><b className="flag">{r.k.warns} to look at</b><small>{r.k.checks[0].title}{r.k.warns > 1 ? ' and more' : ''}</small></> : r.a.items.length ? 'All clear' : 'Empty'))}
      {line('Paving', (r) => <span className="mono">{num(r.hard, 0)} sq ft</span>)}
      {line('Planting', (r) => <span className="mono">{num(r.bed, 0)} sq ft</span>)}
      {line('Seats', (r) => <span className="mono">{r.seats}</span>)}
      {line('Fire to house', (r) => <span className="mono">{r.fire}</span>)}
      {line('', (r) => <div className="stack"><button type="button" className={`btn small ${r.a.id === p.activeId ? '' : 'ghost'}`} onClick={() => { update((q) => ({ ...q, activeId: r.a.id })); go('#/app'); }}>{r.a.id === p.activeId ? 'Keep working on this' : 'Work on this'}</button><button type="button" className="link" onClick={() => { const id = newId('a'); alts((as) => [...as, { ...r.a, id, name: `${r.a.name} copy` }]); }} disabled={rows.length >= 8}>Copy</button>{rows.length > 1 && <button type="button" className="link" onClick={() => alts((as) => as.filter((a) => a.id !== r.a.id))}>Delete</button>}</div>)}
    </tbody></table></div>
  </div>;
}

/* ------------------------------------------------ packet ------------------------------------------------ */
export function PacketView({ project: p }: { project: Project }) {
  const alt = p.alternatives.find((a) => a.id === p.activeId)!;
  const [copy, setCopy] = useState<'contractor' | 'owner'>('contractor'), [busy, setBusy] = useState(''), [msg, setMsg] = useState('');
  const pages = useMemo(() => buildPacket(p, { copy, date: today() }), [p, copy]);
  const fact = (k: keyof Site['facts'], label: string, placeholder: string, area = false) => <Text key={k} label={label} area={area} placeholder={placeholder} value={(p.site.facts[k] as string) ?? ''} onChange={(v) => update((q) => ({ ...q, site: { ...q.site, facts: { ...q.site.facts, [k]: v } } }), 'fact' + k)} />;
  const run = async (what: string, f: () => Promise<void> | void) => { setBusy(what); setMsg(''); try { await f(); setMsg(`Saved ${what}. Look in your downloads.`); } catch (e) { setMsg((e as Error).message || 'That did not save. Try again.'); } setBusy(''); };
  return <div className="packet-view">
    <section className="packet-form">
      <h1>Scope packet</h1>
      <p className="lede">Give every contractor the same drawing, quantities and blank bid form. Then their prices answer the same question.</p>
      <Text label="Project name on the sheets" value={p.name} onChange={(name) => update((q) => ({ ...q, name }), 'name')} />
      <Select label="Option to send out" value={p.activeId} onChange={(activeId) => update((q) => ({ ...q, activeId }))} options={p.alternatives.map((a) => [a.id, a.name])} />
      <h2>What bidders ask first</h2>
      <p className="muted">Skip what you do not know. The packet will say "confirm on the site visit".</p>
      {fact('existingSurface', 'On the ground now', 'Lawn, old concrete slab, roots')}{fact('slope', 'Slope', 'Falls about 6 in. toward the fence')}{fact('drainage', 'Water', 'Puddles by the steps after rain')}{fact('utilities', 'Buried pipes and cables', 'Sprinkler line along the left fence')}{fact('hoa', 'HOA or permit limits', 'HOA must approve paving color')}{fact('notes', 'Anything else', 'Dog in the yard, work after May', true)}
    </section>
    <section className="packet-out">
      <div className="save">
        <div className="seg" role="radiogroup" aria-label="Which copy">{(['contractor', 'owner'] as const).map((c) => <label key={c}><input type="radio" name="copy" checked={copy === c} onChange={() => setCopy(c)} /><span>{c === 'contractor' ? 'Contractor copy' : 'Your copy'}</span></label>)}</div>
        <p>{copy === 'contractor' ? 'Plan, quantities, site notes and a fillable bid form. Your budget and cost ranges are left out.' : 'Everything in the contractor copy, plus your cost ranges, fit checks and the bid comparison sheet.'}</p>
        <button type="button" className="btn" disabled={!!busy || !alt.items.length} onClick={() => run(copy === 'contractor' ? 'the contractor PDF' : 'your PDF', () => savePdf(p, copy))}>{busy.includes('PDF') ? 'Writing PDF…' : `Save ${copy === 'contractor' ? 'contractor' : 'your'} PDF`}</button>
        <div className="row wrap"><button type="button" className="btn small ghost" disabled={!!busy} onClick={() => run('the plan as SVG', () => saveSvg(p, alt.items))}>Plan as SVG</button><button type="button" className="btn small ghost" disabled={!!busy} onClick={() => run('the plan as PNG', () => savePng(p, alt.items))}>Plan as PNG</button><button type="button" className="btn small ghost" onClick={() => run('your plan file', () => saveJson(p))}>Save plan file</button>
          <input id="open-json" type="file" accept=".json,application/json" className="sr" onChange={(e) => { openFile(e.target.files?.[0], setMsg); e.target.value = ''; }} /><label htmlFor="open-json" className="btn small ghost">Open plan file</label></div>
        {msg && <p className="note" role="status">{msg}</p>}
        {!alt.items.length && <p className="note flagged">This option is empty. Add something to the plan first.</p>}
      </div>
      <div className="sheets">{pages.map((pg, i) => <PageView key={i} page={pg} className={pg.w > pg.h ? 'land' : ''} />)}</div>
    </section>
  </div>;
}

/* ------------------------------------------------ bids ------------------------------------------------ */
export function BidsView({ project: p }: { project: Project }) {
  const items = p.alternatives.find((a) => a.id === p.activeId)!.items;
  const scope = useMemo(() => scopeLines(costOf(items, p).lines), [items, p]);
  const rs = p.bids.map((b) => levelBid(b, scope)), v = verdict(rs);
  const bid = (id: string, f: (b: Project['bids'][number]) => Project['bids'][number], key = '') => update((q) => ({ ...q, bids: q.bids.map((b) => (b.id === id ? f(b) : b)) }), key);
  const add = () => update((q) => ({ ...q, bids: [...q.bids, { id: newId('b'), name: `Contractor ${q.bids.length + 1}`, prices: {}, extras: 0, answers: {} }] }));
  if (!p.bids.length) return <div className="doc"><h1>Compare bids</h1><p className="lede">When the bid forms come back, type each price in here. Lines a contractor left blank are filled with your own likely figure, so you can see what each bid might cost once it covers the same work.</p><div className="row wrap"><button type="button" className="btn" onClick={add}>Add the first bid</button><button type="button" className="btn ghost" onClick={() => update((q) => ({ ...q, bids: sampleBids(scope) }))}>Show me with made-up bids</button></div></div>;
  return <div className="doc wide">
    <h1>Compare bids</h1>
    {p.bids.some((b) => b.name.startsWith('Sample')) && <p className="note flagged">These are made-up bids for trying the sheet. <button type="button" className="link" onClick={() => update((q) => ({ ...q, bids: [] }))}>Clear them</button></p>}
    {v && <p className="lede verdict-line">{v.flips ? <><b>{v.cheapestQuoted.bid.name}</b> has the lowest price on paper, {money(v.cheapestQuoted.quoted)}. Once missing lines are filled in, <b>{v.cheapestLevelled.bid.name}</b> is lowest at about {money(v.cheapestLevelled.levelled)}.</> : <><b>{v.cheapestQuoted.bid.name}</b> is lowest on paper and still lowest once missing lines are filled in, at about {money(v.cheapestLevelled.levelled)}.</>}</p>}
    <div className="scroll"><table className="bids" style={{ minWidth: 200 + rs.length * 136 }}><thead><tr><th>Line</th><th>Your likely</th>{rs.map((r) => <th key={r.bid.id}><Text hideLabel label="Contractor name" value={r.bid.name} onChange={(name) => bid(r.bid.id, (b) => ({ ...b, name }), 'bn' + r.bid.id)} /></th>)}</tr></thead><tbody>
      {scope.map((l) => <tr key={l.key}><th scope="row"><span className="mono">{l.tag}</span> {l.label}{l.qty !== null && <small>{num(l.qty, 0)} {l.unit}</small>}</th><td className="mono">{l.likely === null ? <small>ask</small> : moneyRound(l.likely)}</td>
        {rs.map((r) => { const o = r.outliers.find((x) => x.line.key === l.key); return <td key={r.bid.id}><Num hideLabel blank placeholder="blank" prefix="$" label={`${r.bid.name}, ${l.tag} ${l.label}`} value={r.bid.prices[l.key] ?? null} onChange={(x) => bid(r.bid.id, (b) => ({ ...b, prices: { ...b.prices, [l.key]: x } }))} />{o && <small className="flag">{o.dir === 'above' ? 'above your high figure' : 'below your low figure'}</small>}</td>; })}</tr>)}
      <tr><th scope="row">Extras not in the scope</th><td />{rs.map((r) => <td key={r.bid.id}><Num hideLabel prefix="$" label={`${r.bid.name}, extras`} value={r.bid.extras} onChange={(x) => bid(r.bid.id, (b) => ({ ...b, extras: x! }))} /></td>)}</tr>
    </tbody><tfoot>
      <tr><th scope="row">Total as quoted</th><td />{rs.map((r) => <td key={r.bid.id} className="mono">{r.started ? money(r.quoted) : ''}</td>)}</tr>
      <tr><th scope="row">Blank lines</th><td />{rs.map((r) => <td key={r.bid.id}>{r.started && (r.missing.length ? <><b className="flag">{r.missing.length} blank</b><small>{r.missing.map((m) => m.tag).join(', ')}, adds about {money(r.filled)}{r.missing.some((m) => m.likely === null) ? ' and more to ask about' : ''}</small></> : 'none')}</td>)}</tr>
      <tr className="total"><th scope="row">Like for like</th><td />{rs.map((r) => <td key={r.bid.id} className="mono">{r.started ? money(r.levelled) : ''}</td>)}</tr>
      {BID_QUESTIONS.map((b) => <tr key={b.key} className="q"><th scope="row">{b.q}</th><td />{rs.map((r) => <td key={r.bid.id}><Text hideLabel label={`${r.bid.name}: ${b.q}`} value={r.bid.answers[b.key] ?? ''} onChange={(x) => bid(r.bid.id, (y) => ({ ...y, answers: { ...y.answers, [b.key]: x } }), b.key + r.bid.id)} /></td>)}</tr>)}
      <tr className="q"><td /><td />{rs.map((r) => <td key={r.bid.id}><button type="button" className="link" onClick={() => update((q) => ({ ...q, bids: q.bids.filter((b) => b.id !== r.bid.id) }))}>Remove</button></td>)}</tr>
    </tfoot></table></div>
    <div className="row">{p.bids.length < 4 && <button type="button" className="btn small ghost" onClick={add}>Add a bid</button>}</div>
    <p className="muted fine">Your own cost figures fill the blanks, so the like-for-like row is an estimate, not an offer. A low price is a question to ask, not a verdict on the contractor.</p>
  </div>;
}
