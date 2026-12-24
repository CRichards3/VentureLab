import { useMemo, useRef, useState } from 'react';
import type { Job, Site } from '../engine/types';
import { emptySite, freshDefaults, newJob, runFrom } from '../engine/jobs';
import { optionFor, trioFor } from '../engine/systems';
import { priceOption, sellPrice } from '../engine/pricing';
import { buildProposal } from '../engine/proposal';
import { fmtFt, money, num } from '../engine/units';
import { Plan, type Mode } from './Plan';
import { ProposalSheet, StringRule } from './ProposalSheet';
import { Segmented } from './fields';

const startSite = (): Site => { const r = { ...runFrom([{ len: 1 }, { len: 1 }, { len: 1 }]), points: [{ x: 0, y: 44 }, { x: 0, y: 0 }, { x: 72, y: 0 }, { x: 72, y: 44 }] }; return { ...emptySite(), runs: [r], gates: [{ id: 'g', segmentId: r.segments[2]!.id, offset: 28, opening: 4, kind: 'walk' }] }; };
const dollars = (c: number) => money(Math.round(c / 100) * 100, true);
const PICKS = [['wood-pine', 'Pine'], ['wood-bob', 'Cedar'], ['cl-black', 'Chain link'], ['vinyl-privacy', 'Vinyl']] as const;

export function Landing({ onOpen, onTake }: { onOpen: () => void; onTake: (site: Site, systemId: string) => void }) {
  const [site, setSite] = useState(startSite), [sys, setSys] = useState<string>('wood-pine'), [mode, setMode] = useState<Mode>('move'), hist = useRef<Site[]>([]), [k, setK] = useState(0);
  const defaults = useMemo(freshDefaults, []);
  const base = useMemo(() => { const j = newJob(defaults, { sample: true, options: [optionFor('Good', 'wood-pine')] }); j.customer = { ...j.customer, name: 'Your customer', address: 'The yard you just drew' }; j.proposal.number = 'SAMPLE'; j.proposal.permitBy = 'customer'; return j; }, [defaults]);
  const job: Job = useMemo(() => ({ ...base, site, options: [{ ...optionFor('Your fence', sys), id: 'live' }] }), [base, site, sys]);
  const p = useMemo(() => priceOption(job, job.options[0]!), [job]), t = p.takeoff, empty = t.posts.length === 0;
  const cost = p.cost, at = (m: 'margin' | 'markup') => sellPrice(cost, m, 20), diff = at('margin') - at('markup');
  const v = useMemo(() => buildProposal({ ...job, options: trioFor(sys) }), [job, sys]);
  const bad = p.issues.find(i => i.level === 'error' && i.code !== 'empty');
  return <div className="landing">
    <header className="lt"><a className="mark" href="#/">Postline</a><nav><a href="#count">The count</a><a href="#proposal">The proposal</a><button type="button" className="btn ink" onClick={onOpen}>Open the demo</button></nav></header>
    <main>
      <section className="hero">
        <div className="say"><h1>Price the fence before you leave the driveway</h1><p>Pull a corner. The posts, the materials and the price move with it. Then hand over a proposal with a scale drawing.</p></div>
        <div className="yard"><div className="tools"><Segmented label="Drawing tool" hideLabel value={mode} onChange={setMode} options={[['move', 'Move corners'], ['draw', 'Add corners'], ['gate', 'Add gate']]} /><button type="button" className="btn" disabled={!hist.current.length} onClick={() => { const s = hist.current.pop(); if (s) setSite(s); }}>Undo</button><button type="button" className="btn" onClick={() => { hist.current = [...hist.current, site]; setSite({ ...emptySite(), runs: [] }); setMode('draw'); }}>Clear</button><button type="button" className="btn" onClick={() => { setSite(startSite()); setMode('move'); setK(k + 1); }}>Reset</button></div><p className="live" aria-hidden="true"><b>{empty ? '$0' : money(p.price, true)}</b><span>{fmtFt(t.layout.drawnFt)}, {t.posts.length} posts</span></p>
          <Plan site={site} layout={t.layout} mode={mode} fitKey={k} label={`Fence line you can edit: ${num(t.layout.drawnFt, 1)} feet, ${t.posts.length} posts.`} onChange={(s, how) => { if (how === 'tap') hist.current = [...hist.current.slice(-30), site]; setSite(s); }} />
        </div>
        <aside className="board" aria-label="Live price">
          <Segmented label="Fence" hideLabel value={sys} onChange={setSys} options={PICKS} />
          <p className="big" aria-live="polite">{empty ? '$0' : money(p.price, true)}</p>
          <p className="sub">{bad ? bad.message : empty ? 'Tap the yard to set your first corner, then tap again for each corner after it.' : `Sample price for ${job.options[0]!.title.toLowerCase()}. Your price book replaces it.`}</p>
          <dl><div><dt>Fence line</dt><dd>{fmtFt(t.layout.drawnFt)}</dd></div><div><dt>Posts</dt><dd>{t.posts.length}</dd></div><div><dt>Longest bay</dt><dd>{fmtFt(Math.max(0, ...t.layout.stretches.flatMap(s => s.bays)))}</dd></div><div><dt>Crew hours</dt><dd>{num(t.laborHours)}</dd></div></dl>
          <button type="button" className="btn go" disabled={empty} onClick={() => onTake(site, sys)}>Quote this fence in the demo</button>
        </aside>
      </section>

      <section className="sect" id="count"><div className="head"><h2>The drawing is already your materials list</h2><p>Every number is counted off the line above, not guessed from a price per foot. Open any row to see how it got there.</p></div>
        {empty ? <p className="empty">Nothing drawn yet. Add a fence line above and the list fills in.</p> :
          <ul className="count">{t.lines.filter(l => l.isMaterial).map(l => <li key={l.id}><details><summary><b>{num(l.qty)}</b><span>{l.label}</span></summary><ol>{l.why.map((w, i) => <li key={i}>{w}</li>)}</ol></details></li>)}</ul>}
      </section>

      <section className="sect mm" id="margin"><div className="head"><h2>20% margin and 20% markup are not the same money</h2><p>{empty ? 'Draw a fence to see the gap on a real number.' : <>This fence costs you {dollars(cost)} in materials, labor and overhead. Ask for 20% the wrong way round and you give away <strong>{dollars(diff)}</strong>.</>}</p></div>
        {!empty && <div className="bars"><Bar label="20% markup" sub="20% of your cost" cost={cost} price={at('markup')} max={at('margin')} /><Bar label="20% margin" sub="20% of the price" cost={cost} price={at('margin')} max={at('margin')} /><p className="after">Postline asks which one you mean and always shows you both.</p></div>}
      </section>

      <section className="sect prop" id="proposal"><div className="head"><h2>What your customer gets</h2><p>Two pages: the drawing, the options, what is and is not included, payments, 811 and permit reminders, and a line to sign. Your costs and margin stay with you.</p><p>The crew gets a different sheet: numbered posts, tape marks for every hole, and an order for the yard with no prices on it.</p><button type="button" className="btn go" onClick={onOpen}>Open the demo</button></div>
        {empty ? <p className="empty">Draw a fence line above to see its proposal here.</p> : <ProposalSheet v={v} site={site} layout={t.layout} brief />}
      </section>

      <section className="sect honest"><h2>What this version does not do</h2><div><ul><li>Send anything. It writes the email and text; you copy them.</li><li>Take payments or signatures online. The customer signs on paper or on the PDF.</li><li>Look up satellite maps or property lines. You can trace a photo or plan you already have.</li></ul><ul><li>Sync between devices. Jobs live in this browser until you export them.</li><li>Know your supplier. The prices in it are samples; type in your own.</li><li>Check code. Frost depth, wind and permit rules are yours to confirm.</li></ul></div></section>
    </main>
    <footer><StringRule n={23} /><p>Postline is a working prototype. Everything runs in this one file and nothing leaves your device.</p></footer>
  </div>;
}
const Bar = ({ label, sub, cost, price, max }: { label: string; sub: string; cost: number; price: number; max: number }) => <div className="mbar"><div className="cap"><b>{label}</b><span>{sub}</span></div><div className="track"><i style={{ width: `${(cost / max) * 100}%` }}><span>Cost {dollars(cost)}</span></i><em style={{ width: `${((price - cost) / max) * 100}%` }} /></div><p>{dollars(price)}<span>you keep {dollars(price - cost)}</span></p></div>;
