import type { StepProps } from './App';
import { byId, limitFor } from '../engine/library';
import { blanks, isAltered, isResolved, isStale, wordingText } from '../engine/blocks';
import { Field, Note, today } from './bits';

export function StepWording({ p, update, ev, me, setMe }: StepProps) {
  const left = ev.wording.filter(b => !isResolved(p, b)).length;
  return <>
    <p>The rule sets some of the wording. It is already in your report, taken from the published text of 40 CFR Part 141. Read each piece, change it only where the rule allows, and mark it as checked. The report stays a draft until all of them are done.</p>
    <Field id="me" label="Your name or initials" hint="Recorded next to each item you check" value={me} onChange={setMe} />
    <section><h2>Required wording {left ? `(${left} to check)` : '(all done)'}</h2>
      {ev.wording.map(b => { const o = p.official[b.key]; const done = isResolved(p, b); const stale = isStale(p, b); const gap = blanks(wordingText(p, b)); const text = o?.text?.trim() ? o.text : b.text;
        const save = (t: string, by: string) => update(x => { x.official[b.key] = { text: t, checkedBy: by, checkedOn: today(), basis: b.text }; });
        return <fieldset key={b.key} id={`w-${b.key}`} className={`word ${done ? 'done' : ''}`}><legend>{b.title}{done && <span> checked by {o.checkedBy}</span>}</legend>
        <p>{b.why}</p>
        <p className="hint">{b.note} <a href={b.cite.url} target="_blank" rel="noreferrer">Open {b.cite.ref}</a>.{b.flexible ? ' Other wording is allowed here, in most cases with your state’s approval.' : ''}</p>
        <Field label={b.flexible ? 'Wording in your report' : 'Wording in your report. Do not change it'} area rows={Math.min(9, Math.max(3, Math.ceil(text.length / 90)))} value={text} onChange={t => save(t, '')} />
        {stale && <p className="err">The standard text is different from the one this was checked against. <button type="button" onClick={() => save(b.text, '')}>Use the new text</button></p>}
        {gap.length > 0 && <p className="err">Fill in {gap.length > 1 ? 'these blanks' : 'this blank'}: {gap.join(', ')}</p>}
        {isAltered(p, b) && !stale && <p className="err">This no longer matches the rule. <button type="button" onClick={() => save(b.text, '')}>Put the rule’s wording back</button></p>}
        {!done && gap.length === 0 && !isAltered(p, b) && !stale && <p className="row"><button type="button" className="btn" disabled={!me.trim()} onClick={() => save(text, me.trim())}>I checked this wording</button>{!me.trim() && <span className="hint">Add your name above first.</span>}</p>}
      </fieldset>; })}</section>
    <section id="values"><h2>Limits and sources to check</h2>
      {ev.valuesToCheck.length ? <><p>These lines have a limit that is not in the rule’s table, because it depends on your system. Check each against your permit or state letter and <a href="https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O" target="_blank" rel="noreferrer">Appendix A</a>, then tick it.</p>
        <ul className="vals">{ev.valuesToCheck.map(id => { const c = byId(id)!; const f = ev.findings.find(x => x.contaminantId === id)!; const u = (s: string) => (s === 'unverified' ? <em> not confirmed</em> : null); const done = !!p.valueChecks[id]?.by;
          return <li key={id} id={`val-${id}`}><label><input type="checkbox" checked={done} disabled={!me.trim() && !done} onChange={e => update(x => { if (e.target.checked) x.valueChecks[id] = { by: me.trim(), on: today() }; else delete x.valueChecks[id]; })} /><span><b>{c.name}</b> limit {limitFor(c, f.lastDate) ?? c.limitText}{u(c.limit.prov.status)}, goal {c.goal.value ?? 'none'}{u(c.goal.prov.status)}, source “{c.typicalSource.value}”{u(c.typicalSource.prov.status)}{done && <small> Checked by {p.valueChecks[id].by}</small>}</span></label></li>; })}</ul>{!me.trim() && <Note>Add your name at the top to tick these.</Note>}</> : <p>Nothing here for the results you have entered.</p>}</section>
  </>;
}
