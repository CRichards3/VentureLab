import type { StepProps } from './App';
import type { Violation, ViolationKind } from '../engine/types';
import { byId, LIBRARY } from '../engine/library';
import { openQuestions } from '../engine/blocks';
import { newId } from '../engine/parse';
import { Field, Note, Pick } from './bits';

const KINDS: [ViolationKind, string][] = [['mcl', 'Result over the limit'], ['monitoring', 'Missed or late test'], ['treatment', 'Treatment rule not met'], ['reporting', 'Reporting or record keeping'], ['other', 'Other notice or order']];

export function StepEvents({ p, update, ev }: StepProps) {
  const over = ev.findings.filter(f => f.status === 'above' || (f.contaminantId === 'ecoli' && f.level! > 0));
  const gaps = ev.checks.filter(c => c.id.startsWith('gap:') && c.severity === 'review');
  const add = (v: Partial<Violation>) => update(x => { x.violations.push({ id: newId('v'), kind: 'monitoring', contaminantId: null, title: '', start: '', end: '', whatHappened: '', whatWeDid: '', ...v }); x.final = false; });
  const set = (id: string, k: keyof Violation) => (v: string) => update(x => { const t = x.violations.find(q => q.id === id)!; (t as unknown as Record<string, unknown>)[k] = k === 'contaminantId' ? v || null : v; });
  const turb = ev.findings.find(f => f.contaminantId === 'turbidity');
  return <>
    {over.length > 0 && <section><h2>Over the limit</h2>{over.map(f => { const c = byId(f.contaminantId)!; const v = p.violations.find(x => x.contaminantId === c.id && x.kind !== 'monitoring');
      return <div className="overbox" key={c.id} id={`over-${c.id}`}><p><b>{c.name}: {f.levelText} {f.unit}, {c.limitKind === 'AL' ? 'action level' : 'limit'} {f.limitText}.</b> {v ? 'Explained in the entry below.' : 'Did the state count this as a violation?'}</p>
        {!v && <><button type="button" className="btn" onClick={() => add({ kind: c.limitKind === 'AL' ? 'other' : 'mcl', contaminantId: c.id, title: `Too much ${/^[A-Z]{3}/.test(c.name) ? c.name : c.name.toLowerCase()}`, start: `${f.fromYear}-01-01`, end: `${f.fromYear}-12-31` })}>Yes, write the entry</button>
          <Field label="No, because" hint="This explanation is printed in the report" value={p.notViolation[c.id] ?? ''} onChange={t => update(x => { x.notViolation[c.id] = t; })} area /></>}</div>; })}</section>}
    {gaps.map(g => <Note key={g.id} kind="hi"><p><b>{g.title}.</b> {g.detail}</p><button type="button" onClick={() => { const id = g.id.slice(4); add({ kind: 'monitoring', contaminantId: id, title: `We missed a test for ${id === 'coliform' ? 'coliform bacteria' : byId(id)?.name.toLowerCase()}` }); }}>Record a missed test</button></Note>)}
    <section><h2>Violations and missed tests</h2>
      {!p.violations.length && <p>None recorded.</p>}
      {p.violations.map((v, i) => <fieldset key={v.id} id={`vio-${v.id}`}><legend>Entry {i + 1}</legend><div className="grid">
        <Pick label="What kind" value={v.kind} onChange={set(v.id, 'kind')} options={KINDS} />
        <Pick label="Contaminant (if any)" value={v.contaminantId ?? ''} onChange={set(v.id, 'contaminantId')} options={[['', 'None'], ['coliform', 'Total coliform'], ...LIBRARY.map(c => [c.id, c.name] as [string, string])]} />
        <Field label="Title in the report" value={v.title} onChange={set(v.id, 'title')} wide />
        <Field label="Started" type="date" value={v.start} onChange={set(v.id, 'start')} /><Field label="Ended (blank if still open)" type="date" value={v.end} onChange={set(v.id, 'end')} />
        <Field label="What happened" value={v.whatHappened} onChange={set(v.id, 'whatHappened')} area /><Field label="What you did about it" value={v.whatWeDid} onChange={set(v.id, 'whatWeDid')} area /></div>
        <button type="button" onClick={() => update(x => { x.violations = x.violations.filter(q => q.id !== v.id); })}>Remove this entry</button></fieldset>)}
      <button type="button" onClick={() => add({})}>Add an entry</button></section>
    {turb && turb.status === 'judge' && <section><h2>Turbidity</h2><Field id="f-turb" label="Lowest monthly percentage of samples that met the limit" value={p.turbidityLowestPct?.toString() ?? ''} inputMode="numeric" onChange={v => update(x => { const n = parseFloat(v); x.turbidityLowestPct = Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null; })} /></section>}
    <section><h2>Questions the lab results cannot answer</h2>{openQuestions(p).map(q => { const a = p.questions[q.id] ?? { answer: '', text: '' }; const entry = q.id === 'missed' || q.id === 'otherViolation';
      return <fieldset className="q" key={q.id} id={`q-${q.id}`}><legend>{q.ask}</legend><div className="yn">{(['yes', 'no'] as const).map(o => <label key={o}><input type="radio" name={`q-${q.id}`} checked={a.answer === o} onChange={() => update(x => { x.questions[q.id] = { text: x.questions[q.id]?.text ?? '', answer: o }; })} /> {o === 'yes' ? 'Yes' : 'No'}</label>)}</div>
        {a.answer === 'yes' && (entry ? <p className="hint">{q.help}</p> : <Field label="What the report should say" hint={q.help} value={a.text} onChange={t => update(x => { x.questions[q.id].text = t; })} area />)}</fieldset>; })}</section>
  </>;
}
