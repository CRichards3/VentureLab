import { useDeferredValue, useMemo, useState } from 'react';
import { clampHero, heroItems, heroProject, HERO_START } from '../engine/hero';
import { runChecks } from '../engine/checks';
import { budgetState, costOf } from '../engine/costs';
import { GUIDANCE_NOTES } from '../engine/defaults';
import { levelBid, scopeLines, verdict } from '../engine/bids';
import { sampleBids, sampleProject } from '../engine/sample';
import { netAreas } from '../engine/surfaces';
import { clear, ftIn, money, moneyRound, num } from '../engine/format';
import { buildPacket } from '../pdf/packet';
import { PlanCanvas } from './PlanCanvas';
import { PageView } from './PlanSvg';
import { RangeBar } from './Plan';
import { today } from './exporters';

const P = heroProject(), ONLY = new Set(['pit']);

function Hero() {
  const [c, setC] = useState(HERO_START), items = useMemo(() => heroItems(c), [c]), slow = useDeferredValue(items);
  const [sel, setSel] = useState<string | null>(null);
  const result = useMemo(() => runChecks(slow, P.site, P.guidance), [slow]), cost = useMemo(() => costOf(items, P), [items]);
  const path = items.find((i) => i.id === 'w1'), area = path ? netAreas(items, P.site).get('w1') ?? 0 : 0;
  const fire = result.checks.find((k) => k.id === 'fire-house-pit')!, bad = result.checks.filter((k) => k.level !== 'ok');
  const take = (next: ReturnType<typeof heroItems> | null) => { const q = next?.find((i) => i.id === 'pit'); if (q) setC(clampHero(q)); };
  const moved = c.x !== HERO_START.x || c.y !== HERO_START.y;
  return <section className="hero">
    <div className="hero-plan"><PlanCanvas site={P.site} items={items} only={ONLY} selected={sel} onSelect={setSel} onPreview={take} onCommit={take} result={result} focusCheck={fire} showTags={false} showRoutes={false} snap={false} foot={false} label="Live plan. Drag the fire pit, or focus it and use the arrow keys." />
      <p className="hint">{moved ? <button type="button" className="link" onClick={() => setC(HERO_START)}>Put the fire pit back</button> : 'Drag the fire pit. The path, the clearances and the cost follow it.'}</p></div>
    <div className="title-block">
      <h1>Will it fit, what will it cost, and can three contractors bid on the same thing?</h1>
      <p>Draw the patio, fire pit and planting to scale. Then hand every bidder one drawing, one list of quantities and one blank form.</p>
      <div className="row wrap"><a className="btn" href="#/app/yard">Plan my yard</a><a className="btn ghost" href="#/sample">Open the sample yard</a></div>
      <dl className="readout" aria-live="polite">
        <div className={fire.level === 'ok' ? '' : 'bad'}><dt>Fire pit to house</dt><dd className="mono">{clear(fire.measured ?? 0)}</dd><dd className="why">{fire.level === 'ok' ? 'clear of' : 'under'} the {ftIn(fire.required ?? 0)} guidance</dd></div>
        <div className={bad.length ? 'bad' : ''}><dt>Fit</dt><dd>{bad.length ? bad[0].title : 'Everything clears'}</dd>{bad.length > 1 && <dd className="why">and {bad.length - 1} more</dd>}</div>
        <div><dt>Gravel path</dt><dd className="mono">{num(area, 0)} sq ft</dd></div>
        <div className="wide"><dt>Likely cost</dt><dd className="mono">{moneyRound(cost.total.likely)}</dd><dd className="why">{budgetState(cost.total, P.prefs.budget).text}</dd><dd><RangeBar cost={cost.total} budget={P.prefs.budget} /></dd></div>
      </dl>
    </div>
  </section>;
}

const level = (r: ReturnType<typeof levelBid>) => money(r.levelled);
function BidStory() {
  const { scope, rs, v } = useMemo(() => { const p = sampleProject(), scope = scopeLines(costOf(p.alternatives[0].items, p).lines), rs = sampleBids(scope).map((b) => levelBid(b, scope)); return { scope, rs, v: verdict(rs)! }; }, []);
  const show = scope.filter((l) => ['G1', 'G2', 'P1', 'F1', 'B1', 'T2'].includes(l.key));
  return <section className="story">
    <div><h2>The lowest bid may just be the shortest</h2>
      <p>One price includes hauling the soil away. One never mentions it. One quietly skips the gas pit. You cannot compare those totals.</p>
      <p>Backyard Studio gives each contractor the same numbered lines. When the forms come back, blanks show up as blanks, and your own likely figure stands in for them until you ask.</p></div>
    <div><div className="scroll"><table className="ledger"><caption>Made-up bids on the sample yard</caption><thead><tr><th>Line</th>{rs.map((r) => <th key={r.bid.id}>{r.bid.name.replace('Sample bidder', 'Bidder')}</th>)}</tr></thead><tbody>
      {show.map((l) => <tr key={l.key}><th scope="row"><span className="mono">{l.tag}</span> {l.label}</th>{rs.map((r) => { const x = r.bid.prices[l.key]; return <td key={r.bid.id} className={`mono ${x == null ? 'blank' : ''}`}>{x == null ? 'blank' : x === 0 ? 'included' : money(x)}</td>; })}</tr>)}
      <tr className="rest"><th scope="row">Other lines</th>{rs.map((r) => <td key={r.bid.id} className="mono">{money(r.quoted - show.reduce((s, l) => s + (r.bid.prices[l.key] ?? 0), 0))}</td>)}</tr>
      <tr className="tot"><th scope="row">On paper</th>{rs.map((r) => <td key={r.bid.id} className="mono">{r === v.cheapestQuoted ? <mark>{money(r.quoted)}</mark> : money(r.quoted)}</td>)}</tr>
      <tr className="tot"><th scope="row">Like for like</th>{rs.map((r) => <td key={r.bid.id} className="mono">{r === v.cheapestLevelled ? <mark>{level(r)}</mark> : level(r)}</td>)}</tr>
    </tbody></table></div></div>
  </section>;
}

export function Landing() {
  const pages = useMemo(() => buildPacket(sampleProject(), { copy: 'contractor', date: today() }), []);
  return <div className="landing">
    <header className="site-head"><a className="brand" href="#/">Backyard Studio</a><nav><a href="#/app">Open the planner</a></nav></header>
    <main>
      <Hero />
      <BidStory />
      <section className="packet-show">
        <div className="intro"><h2>What you hand over</h2><p>A print-ready PDF: the plan at a true architect's scale, a tag for every piece, square feet of paving, cubic yards of base gravel, and a form to fill in. Your budget stays on your own copy.</p><a className="btn ghost" href="#/sample">Open the yard behind these pages</a></div>
        <div className="fan"><PageView page={pages[0]} className="land" /><PageView page={pages[1]} /><PageView page={pages[3]} /></div>
      </section>
      <section className="rules">
        <h2>What it checks while you draw</h2>
        <table><thead><tr><th>Check</th><th>Starts at</th><th>Why that number</th></tr></thead><tbody>
          <tr><th scope="row">A walk from the back door to the table and the fire</th><td className="mono">36"</td><td>{GUIDANCE_NOTES.walkway}</td></tr>
          <tr><th scope="row">Room to pull a dining chair out</th><td className="mono">36"</td><td>{GUIDANCE_NOTES.chairPull}</td></tr>
          <tr><th scope="row">Open wood fire to house or fence</th><td className="mono">25 ft</td><td>{GUIDANCE_NOTES.wood}</td></tr>
          <tr><th scope="row">Portable fire pit to house or fence</th><td className="mono">15 ft</td><td>{GUIDANCE_NOTES.portable}</td></tr>
          <tr><th scope="row">Gas fire pit to house or fence</th><td className="mono">10 ft</td><td>{GUIDANCE_NOTES.gas}</td></tr>
        </tbody></table>
        <p>Every distance can be changed to match your own town. These are planning checks, not a code review.</p>
      </section>
      <section className="limits">
        <h2>What it will not do</h2>
        <ul><li>No 3D view and no picture of your house with a new patio pasted in. Plenty of free apps do that.</li><li>It does not know your prices. It starts from published US ranges and placeholders, says which is which, and lets you type over all of them.</li><li>It is not a survey, an engineer or a permit drawing. Retaining walls, drainage and gas lines need a professional.</li><li>It does not sell your details to contractors. There is no account, and nothing leaves your browser.</li></ul>
        <a className="btn" href="#/app/yard">Plan my yard</a>
      </section>
    </main>
    <footer>Backyard Studio is a working prototype. Plans are kept in this browser; save the plan file to keep a copy.</footer>
  </div>;
}
