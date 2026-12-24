import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Fire, Item, Kind, Material, Project, Seat, Shape } from '../engine/types';
import { describe, makeItem, newId } from '../engine/defaults';
import { runChecks, type Check } from '../engine/checks';
import { budgetState, costOf, savings, type CostResult } from '../engine/costs';
import { MATERIAL_LABEL } from '../engine/surfaces';
import { tags } from '../engine/quantities';
import { houseToYard, yardToHouse, sideLength, sideDepth } from '../engine/geometry';
import { money, moneyRound, num } from '../engine/format';
import { symbol } from '../draw/symbols';
import { primsSvg } from '../draw/svg';
import { MARIGOLD } from '../draw/palette';
import { PlanCanvas } from './PlanCanvas';
import { Check as Tick, Feet, Num, Select } from './fields';
import { setItems, setPhoto, update, useStore } from './store';
import { shrinkPhoto } from './exporters';

const PALETTE: { label: string; kind: Kind; over?: Partial<Item> }[] = [
  { label: 'Patio', kind: 'patio' }, { label: 'Round patio', kind: 'patio', over: { shape: 'ellipse', w: 14, h: 14, material: 'gravel' } }, { label: 'Path', kind: 'path' },
  { label: 'Fire pit', kind: 'firepit' }, { label: 'Dining set', kind: 'dining' }, { label: 'Lounge chair', kind: 'seating' },
  { label: 'Sofa', kind: 'seating', over: { seat: 'sofa', w: 6.5, h: 3 } }, { label: 'Bench', kind: 'seating', over: { seat: 'bench', w: 5, h: 1.7 } }, { label: 'Planting bed', kind: 'bed' },
  { label: 'New tree', kind: 'tree' }, { label: 'Existing tree', kind: 'tree', over: { existing: true, w: 16, h: 16 } }, { label: 'Pergola', kind: 'pergola' }, { label: 'New lawn', kind: 'lawn' },
];
const ICONS = PALETTE.map((e) => { const it = makeItem(e.kind, 0, 0, { id: 'ico', ...e.over, ...(e.kind === 'patio' && !e.over ? { w: 9, h: 7 } : e.kind === 'path' ? { w: 9, h: 3 } : e.kind === 'bed' ? { w: 9, h: 3.6 } : e.kind === 'lawn' ? { w: 8, h: 6 } : e.kind === 'pergola' ? { w: 8, h: 6 } : {}) }); const r = Math.max(it.w, it.h) / 2 + (it.kind === 'dining' ? 1.7 : 0.7); return { html: primsSvg(symbol(it)), r }; });

export function PlanView({ project: p }: { project: Project }) {
  const items = p.alternatives.find((a) => a.id === p.activeId)!.items;
  const alt = p.alternatives.find((a) => a.id === p.activeId)!;
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [tab, setTab] = useState<'fit' | 'cost' | 'photo'>('fit');
  const [focus, setFocus] = useState<Check | null>(null);
  const [showTags, setTags] = useState(true), [showRoutes, setRoutes] = useState(true), [snap, setSnap] = useState(true);
  const live = draft ?? items, slow = useDeferredValue(live);
  const result = useMemo(() => runChecks(slow, p.site, p.guidance), [slow, p.site, p.guidance]);
  const cost = useMemo(() => costOf(slow, p), [slow, p]);
  const selected = live.find((i) => i.id === sel) ?? null;

  const add = (k: number) => {
    const e = PALETTE[k], c = spot(e.kind, items, p);
    const it = makeItem(e.kind, c.x, c.y, e.over);
    setItems([...items, it]); setSel(it.id);
  };
  const patch = (id: string, d: Partial<Item>, key = '') => setItems(items.map((i) => (i.id === id ? { ...i, ...d } : i)), key);
  const remove = (id: string) => { setItems(items.filter((i) => i.id !== id)); setSel(null); };
  const duplicate = (id: string) => { const it = items.find((i) => i.id === id); if (!it) return; const c = { ...it, id: newId(), x: Math.min(p.site.width - 1, it.x + 2), y: Math.min(p.site.depth - 1, it.y + 2), group: undefined }; setItems([...items, c]); setSel(c.id); };
  const b = budgetState(cost.total, p.prefs.budget);
  const failFocus = focus && result.checks.find((c) => c.id === focus.id) ? result.checks.find((c) => c.id === focus.id)! : null;

  return <div className="plan-view">
    <div className="palette" role="group" aria-label="Add to the plan">
      {PALETTE.map((e, i) => <button type="button" key={e.label} onClick={() => add(i)}><svg viewBox={`${-ICONS[i].r} ${-ICONS[i].r} ${ICONS[i].r * 2} ${ICONS[i].r * 2}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[i].html }} /><span>{e.label}</span></button>)}
    </div>
    <section className="board" aria-label="Plan">
      <PlanCanvas site={p.site} items={live} selected={sel} onSelect={setSel} onPreview={setDraft} onCommit={setItems} result={result} focusCheck={failFocus} showTags={showTags} showRoutes={showRoutes} snap={snap} onDelete={remove} onDuplicate={duplicate} label={`${alt.name}, plan of a ${num(p.site.width)} by ${num(p.site.depth)} foot yard`} />
      {!live.length && <div className="empty"><h2>An empty yard, to scale</h2><p>Add a patio from the list, or let the measurements suggest a layout.</p><a className="btn" href="#/app/yard">Give me a starting layout</a></div>}
      <div className="board-bar"><Tick label="Snap" checked={snap} onChange={setSnap} /><Tick label="Tags" checked={showTags} onChange={setTags} /><Tick label="Walking routes" checked={showRoutes} onChange={setRoutes} />
        <span className="keys">Arrow keys nudge 3 in. Shift moves 1 ft. R turns. Alt-drag moves one piece out of its group.</span></div>
    </section>
    <aside className="side" aria-label="Checks and cost">
      <a className="verdict" href="#/app" onClick={(e) => { e.preventDefault(); setTab(result.stops + result.warns ? 'fit' : 'cost'); }}>
        <span><b className={result.stops || result.warns ? 'flag' : ''}>{result.stops ? `${result.stops} ${result.stops > 1 ? 'things do' : 'thing does'} not fit` : result.warns ? `${result.warns} to look at` : live.length ? 'Everything fits' : 'Nothing to check'}</b></span>
        <span className="mono">{moneyRound(cost.total.likely)}<small> of {money(p.prefs.budget)}</small></span>
      </a>
      {selected && <Inspector key={selected.id} it={selected} p={p} tag={tags(live).get(selected.id)!} patch={patch} remove={remove} duplicate={duplicate} close={() => setSel(null)} />}
      <div className="tabs" role="tablist" aria-label="Panel">
        {([['fit', 'Fit'], ['cost', 'Cost'], ['photo', 'Photo']] as const).map(([k, t]) => <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls="panel" onClick={() => setTab(k)}>{t}</button>)}
      </div>
      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'fit' && <FitPanel checks={result.checks} focus={failFocus} setFocus={(c) => { setFocus(c); if (c?.itemIds[0]) setSel(c.itemIds[0]); }} notes={alt.notes} />}
        {tab === 'cost' && <CostPanel p={p} items={slow} cost={cost} state={b} />}
        {tab === 'photo' && <PhotoPanel />}
      </div>
    </aside>
  </div>;
}

/** first place near the middle of the yard that is not already taken */
function spot(kind: Kind, items: Item[], p: Project) {
  const s = p.site, solid = kind !== 'patio' && kind !== 'path' && kind !== 'lawn' && kind !== 'bed';
  for (let r = 0; r < 14; r += 2) for (let k = 0; k < 8; k++) {
    const q = { x: s.width / 2 + Math.cos((k * Math.PI) / 4) * r, y: s.depth / 2 + Math.sin((k * Math.PI) / 4) * r };
    if (q.x < 3 || q.y < 3 || q.x > s.width - 3 || q.y > s.depth - 3) continue;
    if (!items.some((i) => (solid ? i.kind !== 'patio' && i.kind !== 'path' && i.kind !== 'lawn' : true) && Math.hypot(i.x - q.x, i.y - q.y) < (solid ? Math.max(i.w, i.h) / 2 + 2 : 1.5))) return { x: Math.round(q.x * 2) / 2, y: Math.round(q.y * 2) / 2 };
  }
  return { x: s.width / 2, y: s.depth / 2 };
}

function Inspector({ it, p, tag, patch, remove, duplicate, close }: { it: Item; p: Project; tag: string; patch: (id: string, d: Partial<Item>, key?: string) => void; remove: (id: string) => void; duplicate: (id: string) => void; close: () => void }) {
  const h = yardToHouse(p.site, it), v0 = p.site.house.projection;
  const set = (d: Partial<Item>) => patch(it.id, d);
  const round = it.shape === 'ellipse', circle = it.kind === 'tree' || (it.kind === 'firepit' && round);
  return <section className="inspector" aria-label={`${describe(it)} ${tag}`}>
    <header><h2><span className="tag mono">{tag}</span>{describe(it)}</h2><button type="button" className="quiet" onClick={close}>Done</button></header>
    <div className="grid2">
      {circle ? <Feet label={it.kind === 'tree' ? 'Canopy across' : 'Across'} value={it.w} min={1} max={80} onChange={(v) => set({ w: v, h: v })} />
        : <><Feet label={it.kind === 'dining' ? 'Table length' : 'Length'} value={it.w} min={1} onChange={(w) => set({ w })} /><Feet label={it.kind === 'dining' ? 'Table width' : 'Width'} value={it.h} min={1} onChange={(v) => set({ h: v })} /></>}
      {(it.kind === 'patio' || it.kind === 'path') && <Select<Material> label="Material" value={it.material ?? 'pavers'} onChange={(material) => set({ material })} options={Object.entries(MATERIAL_LABEL) as [Material, string][]} />}
      {it.kind === 'firepit' && <Select<Fire> label="Fuel and type" value={it.fire ?? 'gas'} onChange={(fire) => set({ fire })} options={[['gas', 'Gas, built in'], ['portable', 'Portable, wood'], ['wood', 'Open wood fire']]} />}
      {it.kind === 'dining' && <Num label="Seats" value={it.seats ?? 4} min={2} max={12} onChange={(v) => set({ seats: Math.round(v!) })} />}
      {it.kind === 'seating' && <Select<Seat> label="Type" value={it.seat ?? 'chair'} onChange={(seat) => set({ seat, ...{ chair: { w: 2.6, h: 2.8 }, sofa: { w: 6.5, h: 3 }, bench: { w: 5, h: 1.7 } }[seat] })} options={[['chair', 'Lounge chair'], ['sofa', 'Sofa'], ['bench', 'Bench']]} />}
      {(it.kind === 'patio' || it.kind === 'bed' || it.kind === 'lawn' || it.kind === 'dining') && <Select<Shape> label="Shape" value={it.shape} onChange={(shape) => set({ shape })} options={[['rect', 'Rectangle'], ['ellipse', 'Round or oval']]} />}
      <Feet label="Center, out from house" value={h.v - v0} min={-v0} max={sideDepth(p.site, p.site.house.side)} onChange={(v) => set(houseToYard(p.site, h.u, v + v0))} />
      <Feet label={p.site.house.side === 'top' || p.site.house.side === 'bottom' ? 'Center, from left' : 'Center, from top'} value={h.u} max={sideLength(p.site, p.site.house.side)} onChange={(u) => set(houseToYard(p.site, u, h.v))} />
      {it.kind !== 'tree' && <Num label="Turned" suffix="deg" value={Math.round(it.rot * 10) / 10} min={-360} max={360} onChange={(v) => set({ rot: ((v! % 360) + 360) % 360 })} />}
    </div>
    <Tick label="Already there (draw it, do not price it)" checked={!!it.existing} onChange={(v) => set({ existing: v || undefined })} />
    {it.group && <p className="muted fine">Moves together with the pieces around it. <button type="button" className="link" onClick={() => set({ group: undefined })}>Move it on its own</button></p>}
    <div className="row"><button type="button" className="btn small ghost" onClick={() => patch(it.id, { rot: (it.rot + 90) % 360 })}>Turn 90°</button><button type="button" className="btn small ghost" onClick={() => duplicate(it.id)}>Duplicate</button><button type="button" className="btn small ghost" onClick={() => remove(it.id)}>Delete</button></div>
  </section>;
}

function FitPanel({ checks, focus, setFocus, notes }: { checks: Check[]; focus: Check | null; setFocus: (c: Check | null) => void; notes: string[] }) {
  const bad = checks.filter((c) => c.level !== 'ok'), ok = checks.filter((c) => c.level === 'ok');
  const row = (c: Check) => <li key={c.id} className={c.level}><button type="button" aria-pressed={focus?.id === c.id} onClick={() => setFocus(focus?.id === c.id ? null : c)}><b>{c.title}</b><span>{c.detail}</span></button>{focus?.id === c.id && c.source && <p className="source">{c.source}</p>}</li>;
  return <>
    {!checks.length && <p className="muted">Add a table, a fire pit or a chair and the clearances appear here.</p>}
    {!!bad.length && <ul className="checks">{bad.map(row)}</ul>}
    {!!ok.length && <><h3>{bad.length ? 'Clear' : 'All clear'}</h3><ul className="checks">{ok.map(row)}</ul></>}
    {!!notes.length && <><h3>About this layout</h3>{notes.map((n) => <p key={n} className="muted">{n}</p>)}</>}
    <p className="muted fine">Planning guidance, not a code review. Check your local code. <a href="#/app/prices">Change the distances</a></p>
  </>;
}

export function RangeBar({ cost, budget }: { cost: { low: number; likely: number; high: number }; budget: number }) {
  const max = Math.max(cost.high, budget) * 1.06 || 1, x = (v: number) => (v / max) * 300;
  const over = cost.likely > budget;
  return <svg className="range" viewBox="0 0 300 62" role="img" aria-label={`Low ${moneyRound(cost.low)}, likely ${moneyRound(cost.likely)}, high ${moneyRound(cost.high)}, budget ${money(budget)}`}>
    <line x1="0" x2="300" y1="34" y2="34" stroke="#7d958b" strokeWidth="1" />
    <rect x={x(cost.low)} y="27" width={Math.max(2, x(cost.high) - x(cost.low))} height="14" fill="#b9cfb4" stroke="#12332b" strokeWidth="1.2" />
    {x(cost.high) > x(budget) && <rect x={Math.max(x(budget), x(cost.low))} y="27" width={Math.max(0, x(cost.high) - Math.max(x(budget), x(cost.low)))} height="14" fill="url(#hatchm)" />}
    <defs><pattern id="hatchm" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill={over ? MARIGOLD : '#dfe9da'} /><line x1="0" x2="0" y1="0" y2="5" stroke="#12332b" strokeWidth="1.2" /></pattern></defs>
    <rect x={x(cost.likely) - 2.5} y="22" width="5" height="24" fill="#12332b" />
    <line x1={x(budget)} x2={x(budget)} y1="14" y2="50" stroke="#12332b" strokeWidth="1.5" strokeDasharray="3 2" />
    <text x={Math.min(268, Math.max(26, x(budget)))} y="10" textAnchor="middle" className="rt">budget</text>
    <text x={Math.min(275, Math.max(18, x(cost.likely)))} y="60" textAnchor="middle" className="rt">likely</text>
  </svg>;
}

function CostPanel({ p, items, cost, state }: { p: Project; items: Item[]; cost: CostResult; state: ReturnType<typeof budgetState> }) {
  const ideas = useMemo(() => (cost.total.likely > p.prefs.budget * 0.9 ? savings(items, p) : []), [items, p, cost]);
  const groups = [...new Set(cost.lines.map((l) => l.group))];
  return <>
    <div className="cost-head"><span className="big mono">{moneyRound(cost.total.likely)}</span><span>likely, from {moneyRound(cost.total.low)} to {moneyRound(cost.total.high)}</span></div>
    <RangeBar cost={cost.total} budget={p.prefs.budget} />
    <p className={state.delta < 0 ? 'note flagged' : 'note'}>{state.text}</p>
    <Num label="Budget" prefix="$" value={p.prefs.budget} onChange={(v) => update((q) => ({ ...q, prefs: { ...q.prefs, budget: v! } }))} />
    {!!ideas.length && <><h3>Ways to bring it down</h3><ul className="ideas">{ideas.map((s) => <li key={s.itemId}><span><b className="mono">{s.tag}</b> {MATERIAL_LABEL[s.from]} to {MATERIAL_LABEL[s.to].toLowerCase()} <b className="mono">saves {moneyRound(s.saves)}</b></span><button type="button" className="btn small ghost" onClick={() => setItems(items.map((i) => (i.id === s.itemId ? { ...i, material: s.to } : i)))}>Try it</button></li>)}</ul></>}
    {groups.map((g) => <div key={g} className="lines"><h3>{g}</h3><table><thead className="sr"><tr><th>Tag</th><th>Item</th><th>Likely</th></tr></thead><tbody>{cost.lines.filter((l) => l.group === g).map((l) => <tr key={l.key}><td className="mono">{l.tag}</td><td>{l.label}<small>{l.unit === 'allowance' ? '' : `${num(l.qty, 0)} ${l.unit}`}</small></td><td className="mono">{moneyRound(l.likely)}<small>{moneyRound(l.low)} to {moneyRound(l.high)}</small></td></tr>)}</tbody></table></div>)}
    {!cost.lines.length && <p className="muted">Nothing priced yet.</p>}
    <table className="sum"><tbody><tr><td>Contingency {p.contingencyPct}%</td><td className="mono">{moneyRound(cost.contingency.likely)}</td></tr><tr><th scope="row">Likely total</th><td className="mono"><b>{moneyRound(cost.total.likely)}</b></td></tr></tbody></table>
    <Tick label="Count furniture in the total" checked={p.includeFurniture} onChange={(v) => update((q) => ({ ...q, includeFurniture: v }))} />
    <p className="muted fine">Unit prices are US planning ranges and placeholders. <a href="#/app/prices">See and edit every price</a></p>
  </>;
}

function PhotoPanel(): ReactNode {
  const { photo } = useStore(), ref = useRef<HTMLInputElement>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const pick = async (f?: File) => { if (!f) return; setBusy(true); setMsg(''); try { if (!setPhoto(await shrinkPhoto(f))) setMsg('Shown for now, but this browser has no room to keep it after you close the page.'); } catch (e) { setMsg((e as Error).message); } setBusy(false); };
  return <div className="photo">
    {photo ? <img src={photo} alt="Your yard, for reference" /> : <p>Pin a photo of the yard here to look at while you draw. It is only a picture beside the plan: nothing is measured from it.</p>}
    <input ref={ref} id="photo-in" type="file" accept="image/*" className="sr" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
    <div className="row"><label htmlFor="photo-in" className="btn small">{busy ? 'Opening…' : photo ? 'Change photo' : 'Choose a photo'}</label>{photo && <button type="button" className="btn small ghost" onClick={() => setPhoto(null)}>Remove</button>}</div>
    {msg && <p className="note flagged" role="alert">{msg}</p>}
    <p className="muted fine">Stays in this browser. It is never uploaded, and it is not in the packet or the saved file.</p>
  </div>;
}
