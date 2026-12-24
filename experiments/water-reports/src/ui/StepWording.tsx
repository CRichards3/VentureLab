import type { StepProps } from './App';
import { byId, limitFor } from '../engine/library';
import { isResolved } from '../engine/blocks';
import { Field, Note, today } from './bits';

export function StepWording({ p, update, ev, me, setMe }: StepProps) {
  const left = ev.wording.filter(b => !isResolved(p, b)).length;
  return <>
    <p>The rule requires some exact wording. We could not check a full copy of it, so the report shows our own paraphrase until you paste the official text here. Each one is a to-do that holds the report at draft. Saved files keep the text, so next year you only check that it has not changed.</p>
    <Field id="me" label="Your name or initials" hint="Recorded next to each item you check" value={me} onChange={setMe} />
    <section><h2>Required wording {left ? `(${left} to paste)` : '(all done)'}</h2>
      {ev.wording.map(b => { const o = p.official[b.key]; const done = isResolved(p, b); return <fieldset key={b.key} id={`w-${b.key}`} className={`word ${done ? 'done' : ''}`}><legend>{b.title}{done && <span> checked by {o.checkedBy}</span>}</legend>
        <p>{b.why}</p>
        <p className="para"><b>Our paraphrase, not official:</b> {b.paraphrase.replaceAll('{system}', p.system.name || 'Your water system').split('\n').join(' ')}</p>
        <p className="hint">{b.prov.note} <a href={b.cite.url} target="_blank" rel="noreferrer">Open {b.cite.ref}</a>{b.cite.status === 'unverified' ? ' (section number not confirmed)' : ''}.{b.flexible ? ' Your state may approve other wording for this one.' : ''}</p>
        <Field label={b.flexible ? 'Official or state-approved text' : 'Official text'} hint={me.trim() ? undefined : 'Add your name above first, so this can be marked as checked'} area rows={3} value={o?.text ?? ''} onChange={t => update(x => { x.official[b.key] = { text: t, checkedBy: me.trim() || o?.checkedBy || '', checkedOn: today() }; })} />
        {o?.text && !done && <p className="err">{!o.checkedBy ? <>No name recorded. {me.trim() && <button type="button" onClick={() => update(x => { x.official[b.key].checkedBy = me.trim(); })}>Mark as checked by {me}</button>}</> : 'This is our paraphrase. Paste the wording from the rule itself.'}</p>}
      </fieldset>; })}</section>
    <section id="values"><h2>Limits and sources to check</h2>
      {ev.valuesToCheck.length ? <><p>These lines in the table include something we know only from general knowledge. Compare each with <a href="https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O" target="_blank" rel="noreferrer">Appendix A to Subpart O</a>, then tick it.</p>
        <ul className="vals">{ev.valuesToCheck.map(id => { const c = byId(id)!; const f = ev.findings.find(x => x.contaminantId === id)!; const u = (s: string) => (s === 'unverified' ? <em> not confirmed</em> : null); const done = !!p.valueChecks[id]?.by;
          return <li key={id} id={`val-${id}`}><label><input type="checkbox" checked={done} disabled={!me.trim() && !done} onChange={e => update(x => { if (e.target.checked) x.valueChecks[id] = { by: me.trim(), on: today() }; else delete x.valueChecks[id]; })} /><span><b>{c.name}</b> limit {limitFor(c, f.lastDate) ?? c.limitText}{u(c.limit.prov.status)}, goal {c.goal.value ?? 'none'}{u(c.goal.prov.status)}, source “{c.typicalSource.value}”{u(c.typicalSource.prov.status)}{done && <small> Checked by {p.valueChecks[id].by}</small>}</span></label></li>; })}</ul>{!me.trim() && <Note>Add your name at the top to tick these.</Note>}</> : <p>Nothing here for the results you have entered.</p>}</section>
  </>;
}
