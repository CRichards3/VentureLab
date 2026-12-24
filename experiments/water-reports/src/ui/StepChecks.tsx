import type { StepProps } from './App';
import { ackText, type Check } from '../engine/checks';
import { revalue } from '../engine/parse';
import { Field } from './bits';

const target = (c: Check): string | undefined => {
  if (c.rowId) return `row-${c.rowId}`; if (c.id.startsWith('word:')) return `w-${c.id.slice(5)}`; if (c.id.startsWith('val:')) return `val-${c.id.slice(4)}`;
  if (c.id.startsWith('missing:')) return `f-${c.id.slice(8)}`; if (c.id === 'pwsid') return 'f-pwsid'; if (c.id.startsWith('q:')) return `q-${c.id.split(':')[1]}`; if (c.id.startsWith('vio')) return `vio-${c.id.split(':')[1]}`;
  if (/^(over|al):/.test(c.id)) return `over-${c.id.split(':')[1]}`; if (c.id === 'ecoli') return 'over-ecoli'; if (c.id === 'turbidity') return 'f-turb'; if (c.id === 'no-results') return 'paste';
  return undefined;
};
const WHERE: Record<string, string> = { system: 'Your system', results: 'Lab results', events: 'Year’s events', wording: 'Required wording', checks: 'Checks', report: 'Finish' };

export function StepChecks({ p, update, ev, go, me, setMe }: StepProps) {
  const item = (c: Check) => { const seen = p.acknowledged[c.id] === ackText(c); return <li key={c.id} className={`chk ${c.severity} ${seen ? 'seen' : ''}`}><div><h3>{c.title}</h3><p>{c.detail}{c.cite && <> <a href={c.cite.url} target="_blank" rel="noreferrer">{c.cite.ref}</a></>}</p></div>
    <div className="row">{c.fix && <button type="button" className="btn" onClick={() => update(x => { const i = x.results.findIndex(r => r.id === c.fix!.rowId); x.results[i] = revalue({ ...x.results[i], unit: c.fix!.unit, rawUnit: `${c.fix!.unit} (changed from ${x.results[i].rawUnit})` }); })}>{c.fix.label}</button>}
      {c.severity === 'block' && c.id !== 'sample' && c.step !== 'checks' && <button type="button" onClick={() => go(c.step, target(c))}>Go to {WHERE[c.step]}</button>}
      {c.severity === 'review' && <label className="tick" id={`ack-${c.id}`}><input type="checkbox" checked={seen} onChange={e => update(x => { if (e.target.checked) x.acknowledged[c.id] = ackText(c); else delete x.acknowledged[c.id]; })} /> I have looked at this</label>}</div></li>; };
  const word = ev.openBlocks.filter(c => c.todo); const fix = ev.openBlocks.filter(c => !c.todo && c.id !== 'attest'); const rev = ev.checks.filter(c => c.severity === 'review'); const info = ev.checks.filter(c => c.severity === 'info');
  const a = p.attestation; const setA = (fn: (t: typeof a) => void) => update(x => { fn(x.attestation); x.attestation.on = new Date().toISOString().slice(0, 10); });
  return <>
    <p className="sum">{ev.canFinalise ? 'Nothing is left to fix. The report can be marked final.' : `${ev.openBlocks.length} to fix and ${ev.openReviews.length} to look at before this can be final.`}</p>
    <section><h2>Must be fixed</h2>{fix.length ? <ul className="chks">{fix.map(item)}</ul> : <p>Nothing here.</p>}</section>
    <section><h2>Needs a person to look</h2>{rev.length ? <ul className="chks">{rev.map(item)}</ul> : <p>Nothing here.</p>}</section>
    <section><h2>Required wording and limits</h2>{word.length ? <><p>{word.filter(c => c.todo === 'wording').length} pieces of required wording to check and {word.filter(c => c.todo === 'value').length} limits to check.</p><button type="button" onClick={() => go('wording', target(word[0]))}>Go to Required wording</button></> : <p>All done.</p>}</section>
    <section><h2>Sign off</h2><Field label="Name of the person signing off" value={a.by} onChange={v => { setA(t => { t.by = v; }); if (!me) setMe(v); }} />
      <label className="tick"><input type="checkbox" checked={a.tableCompared} onChange={e => setA(t => { t.tableCompared = e.target.checked; })} /> I compared every limit, goal and unit in the table with the current rule</label>
      <label className="tick"><input type="checkbox" checked={a.stateRules} onChange={e => setA(t => { t.stateRules = e.target.checked; })} /> I checked what my state asks for beyond the federal rule</label></section>
    {info.length > 0 && <section><h2>What Plainwater did for you</h2><ul className="chks">{info.map(item)}</ul></section>}
  </>;
}
