import { useMemo, useRef, useState } from 'react';
import type { StepProps } from './App';
import type { Result, Unit } from '../engine/types';
import { byId, LIBRARY, UNREGULATED, unregById } from '../engine/library';
import { guessMapping, importText, newId, parseDate, parseTable, parseValue, problemWith, revalue, toResult, type Field as F } from '../engine/parse';
import { importInto, MESSY } from '../engine/project';
import { ackText } from '../engine/checks';
import { unitSuspicion } from '../engine/calc';
import { parseUnit, unitShort } from '../engine/units';
import { Field, Note, Pick } from './bits';

const FIELDS: [F, string][] = [['ignore', 'Not used'], ['name', 'Contaminant'], ['result', 'Result'], ['unit', 'Unit'], ['date', 'Sample date'], ['site', 'Place'], ['limitOfDetection', 'Detection limit'], ['qualifier', 'Lab flag']];
const NAMES: [string, string][] = [['', 'Choose…'], ...LIBRARY.map(c => [c.id, c.name] as [string, string]), ...UNREGULATED.map(c => [c.id, c.name] as [string, string])];
const UNITS: [string, string][] = [['', 'No unit'], ['mg/L', 'mg/L (ppm)'], ['µg/L', 'µg/L (ppb)'], ['ng/L', 'ng/L (ppt)'], ['pCi/L', 'pCi/L'], ['NTU', 'NTU'], ['P/A', 'Present or absent'], ['other', 'Other']];
/** regulated items in library order, everything else after them */
const rank = (id: string) => { const i = LIBRARY.findIndex(c => c.id === id); return i < 0 ? 999 : i; };
const blank = { name: '', result: '', unit: '', date: '', site: '' };

function Row({ r, update, showName }: { r: Result; update: StepProps['update']; showName?: boolean }) {
  const set = (fn: (x: Result) => void) => update(p => { const i = p.results.findIndex(x => x.id === r.id); const x = p.results[i]; fn(x); p.results[i] = revalue(x); p.final = false; });
  const bad = problemWith(r); const c = byId(r.contaminantId); const u = c ? unitShort[c.ccrUnit] : ''; const sus = !r.excluded && !bad && unitSuspicion(r);
  const label = `${r.rawName} at ${r.site}`;
  return <div id={`row-${r.id}`} className={`res ${r.excluded ? 'out' : ''} ${bad || sus ? 'bad' : ''}`}>
    {showName && <p className="rn">{r.rawName || 'No name'} {r.line && <span>line {r.line}</span>}</p>}
    <div className="cells">
      {(!r.contaminantId || showName) && <Pick label="Contaminant" value={r.contaminantId ?? ''} options={r.contaminantId?.startsWith('part:') ? [[r.contaminantId, r.rawName], ...NAMES] : NAMES} onChange={v => set(x => { x.contaminantId = v || null; if (v === 'ecoli' || v === 'coliform') { x.presence = x.presence ?? (x.nd || x.reported === 0 ? 'absent' : 'present'); } })} />}
      <Field label="Place" value={r.site} onChange={v => set(x => { x.site = v; })} />
      <Field label="Date" value={r.date ?? r.rawDate ?? ''} onChange={v => set(x => { x.rawDate = v; x.date = parseDate(v); })} />
      {r.presence ? <Pick label="Result" value={r.presence} options={[['absent', 'Absent'], ['present', 'Present']]} onChange={v => set(x => { x.presence = v as 'absent'; x.nd = v === 'absent'; x.rawValue = v; })} />
        : <><Field label="Result" value={r.rawValue} onChange={v => set(x => { const q = parseValue(v); x.rawValue = v; x.reported = q.num; x.nd = q.nd; x.sigfigs = q.sf; })} />
          <Pick label="Unit" value={r.unit ?? ''} options={UNITS} onChange={v => set(x => { x.unit = (v || null) as Unit | null; x.rawUnit = v === 'other' ? x.rawUnit : v; })} /></>}
      <button type="button" onClick={() => set(x => { x.excluded = x.excluded ? undefined : 'left out by hand'; })} aria-label={`${r.excluded ? 'Use' : 'Leave out'} ${label}`}>{r.excluded ? 'Use it' : 'Leave out'}</button></div>
    {r.excluded ? <p className="hint">Not used: {r.excluded === 'duplicate' ? 'the same result is already here' : r.excluded}.</p> : bad ? <p className="err">{bad}</p>
      : sus ? <p className="err">Looks about 1,000 times too {sus}. The limit is {c!.limit.value} {u}.</p>
      : c && !r.presence && (r.unit !== c.ccrUnit || r.asNO3) ? <p className="hint">In the report: {r.nd ? 'not detected' : `${+r.value!.toPrecision(3)} ${u}`}{r.asNO3 ? ', as nitrogen' : ''}</p> : null}
  </div>;
}

export function StepResults({ p, update, ev }: StepProps) {
  const [text, setText] = useState(''); const [map, setMap] = useState<F[] | null>(null); const [told, setTold] = useState(''); const [err, setErr] = useState(''); const [man, setMan] = useState(blank);
  const said = useRef<HTMLParagraphElement>(null);
  const table = useMemo(() => (text.trim() ? parseTable(text) : null), [text]);
  const mapping = map && table && map.length === table.header.length ? map : table ? guessMapping(table) : [];
  const trial = useMemo(() => (table && table.rows.length ? importText(text, mapping, p.results.filter(r => !r.excluded)) : null), [text, mapping.join(), p.results]);
  const missing = table ? (['name', 'result', 'unit', 'date', 'site'] as F[]).filter(f => !mapping.includes(f)) : [];
  const readFile = async (f?: File) => { setErr(''); if (!f) return; if (/\.(xlsx?|pdf|docx?)$/i.test(f.name)) { setErr('That kind of file cannot be read here. Open it, select the rows, copy, and paste them into the box.'); return; } setText(await f.text()); setMap(null); };
  const add = () => { const { outcome: o, project } = importInto(p, text, mapping); update(x => { x.results = project.results; x.final = false; });
    setTold(`Added ${o.results.length} result${o.results.length === 1 ? '' : 's'}.${o.duplicates.length ? ` ${o.duplicates.length} repeated row${o.duplicates.length > 1 ? 's' : ''} left out.` : ''}${o.computed.length ? ` ${o.computed.length} total added up from parts.` : ''}`); setText(''); setMap(null); requestAnimationFrame(() => said.current?.focus()); };
  const probs = p.results.filter(r => problemWith(r) || (!r.excluded && unitSuspicion(r)));
  const groups = [...new Set(p.results.filter(r => r.contaminantId && !r.contaminantId.startsWith('part:')).map(r => r.contaminantId!))].sort((a, b) => rank(a) - rank(b));
  const parts = p.results.filter(r => r.contaminantId?.startsWith('part:'));
  return <>
    <section className="pastebox"><label htmlFor="paste"><b>Paste the lab results</b></label><small id="pasteh">Copy the rows from the lab’s spreadsheet or email, headings and all. Any column order.</small>
      <textarea id="paste" aria-describedby="pasteh" className="mono" rows={text ? 8 : 5} value={text} spellCheck={false} onChange={e => { setText(e.target.value); setMap(null); setTold(''); }} />
      <div className="row"><label className="filebtn">Choose a CSV or text file<input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,.xlsx,.xls,.pdf" onChange={e => { readFile(e.target.files?.[0]); e.target.value = ''; }} /></label><button type="button" onClick={() => { setText(MESSY); setMap(null); }}>Try the sample paste</button>{text && <button type="button" onClick={() => setText('')}>Clear</button>}</div>
      {err && <p className="err" role="alert">{err}</p>}{told && <p ref={said} tabIndex={-1} className="told" role="status">{told}</p>}
      {table && !table.rows.length && <p className="err" role="status">No result rows found. Each line needs a contaminant name, a result, a unit and a date.</p>}
      {table && table.rows.length > 0 && trial && <div className="mapper"><h2>Check the columns</h2><p>{table.rows.length} rows found. Change a heading if we guessed wrong.</p>
        <div className="scroll" tabIndex={0} role="region" aria-label="Column check"><table><thead><tr>{table.header.map((h, i) => <th key={i} scope="col"><span className="hname">{h || `Column ${i + 1}`}</span><Pick hideLabel label={`Use column “${h}” as`} value={mapping[i]} options={FIELDS} onChange={v => { const m = [...mapping]; if (v !== 'ignore') m.forEach((f, j) => { if (f === v) m[j] = 'ignore'; }); m[i] = v as F; setMap(m); }} /></th>)}</tr></thead>
          <tbody>{table.rows.slice(0, 6).map(r => <tr key={r.line}>{table.header.map((_, i) => <td key={i} className={mapping[i] === 'ignore' ? 'off' : ''}>{r.cells[i]}</td>)}</tr>)}</tbody></table></div>
        {table.rows.length > 6 && <p className="hint">Showing the first 6.</p>}
        {missing.length > 0 && <Note kind="hi">No column is set for {missing.map(f => FIELDS.find(x => x[0] === f)![1].toLowerCase()).join(', ')}. You can fill these in row by row after adding.</Note>}
        {table.skipped.length > 0 && <details><summary>{table.skipped.length} line{table.skipped.length > 1 ? 's' : ''} with no result on {table.skipped.length > 1 ? 'them' : 'it'}</summary><ul className="mono">{table.skipped.map(s => <li key={s.line}>{s.line}: {s.text}</li>)}</ul></details>}
        <button type="button" className="btn" onClick={add}>Add {trial.results.length} result{trial.results.length === 1 ? '' : 's'}</button>{trial.results.length === 0 && <span className="hint"> All of these are already here.</span>}</div>}
    </section>
    <details className="manual"><summary>Type one in</summary><form onSubmit={e => { e.preventDefault(); update(x => { x.results.push({ ...toResult({ ...man }), id: newId('r') }); x.final = false; }); setMan({ ...blank, site: man.site, date: man.date }); setTold('Added 1 result.'); }}>
      <div className="grid three"><div className="field"><label htmlFor="m-name">Contaminant</label><input id="m-name" list="names" required value={man.name} onChange={e => setMan({ ...man, name: e.target.value })} /><datalist id="names">{LIBRARY.map(c => <option key={c.id} value={c.name} />)}</datalist></div>
        <Field label="Result" hint="A number, <0.5 or ND" value={man.result} onChange={v => setMan({ ...man, result: v })} /><Pick label="Unit" value={parseUnit(man.unit).unit ?? ''} options={UNITS} onChange={v => setMan({ ...man, unit: v })} />
        <Field label="Sample date" hint="Month first, such as 3/17/26" value={man.date} onChange={v => setMan({ ...man, date: v })} /><Field label="Place" value={man.site} onChange={v => setMan({ ...man, site: v })} /></div><button type="submit">Add this result</button></form></details>

    {!p.results.length && <Note>No results yet. Paste them above, or press “Try the sample paste” to see how it works.</Note>}
    {probs.length > 0 && <section><h2>{probs.length} row{probs.length > 1 ? 's need' : ' needs'} a look</h2><div className="rows">{probs.map(r => { const chk = ev.checks.find(c => c.id === `unit:${r.id}`);
      return <div key={r.id}><Row r={r} update={update} showName />{chk && <div className="row fixrow">{chk.fix && <button type="button" className="btn" onClick={() => update(x => { const i = x.results.findIndex(y => y.id === r.id); x.results[i] = revalue({ ...x.results[i], unit: chk.fix!.unit, rawUnit: `${chk.fix!.unit} (changed from ${x.results[i].rawUnit})` }); })}>{chk.fix.label}</button>}{p.acknowledged[chk.id] === ackText(chk) ? <span className="hint">Kept as it is.</span> : <button type="button" onClick={() => update(x => { x.acknowledged[chk.id] = ackText(chk); })}>It is right as it is</button>}</div>}</div>; })}</div></section>}
    {groups.length > 0 && <section><h2>What goes in the report</h2>{groups.map(id => { const f = ev.findings.find(x => x.contaminantId === id); const c = byId(id); const rs = p.results.filter(r => r.contaminantId === id).sort((a, b) => (a.site + a.date).localeCompare(b.site + b.date)); const out = rs.filter(r => r.excluded).length;
      return <details key={id} className={`grp ${f?.status === 'above' ? 'over' : ''}`}><summary><b>{c?.name ?? unregById(id)?.name}</b><span className="lv">{f ? (f.levelText === 'ND' ? 'Not detected' : `${f.levelText} ${c?.id === 'ecoli' ? 'positive' : f.unit}`) : c ? 'No usable result' : id === 'coliform' ? `${rs.filter(r => r.presence === 'present' && !r.excluded).length} positive` : 'No federal health limit'}</span><span className="ct">{f?.limit != null && f.status !== 'nd' ? `${Math.round(f.ratio! * 100)}% of ${f.limitText}` : ''}</span><span className="ct">{rs.length} row{rs.length > 1 ? 's' : ''}{out ? `, ${out} left out` : ''}</span></summary>
        {f && <div className="work-out"><h3>How we got this number</h3><ul>{f.workings.map((w, i) => <li key={i}>{w}</li>)}</ul>{c && <p className="hint">Limit {f.limitText || 'none'}: {c.limit.prov.status === 'read' ? <>as printed in Appendix A, July 1, 2024 edition, <a href={c.limit.prov.url} target="_blank" rel="noreferrer">source</a>.</> : <b>not confirmed. Check it against Appendix A.</b>}</p>}</div>}
        <div className="rows">{rs.map(r => <Row key={r.id} r={r} update={update} />)}</div></details>; })}
      {parts.length > 0 && <details className="grp"><summary><b>Parts added up into a total</b><span className="ct">{parts.length} rows</span></summary><div className="rows">{parts.map(r => <Row key={r.id} r={r} update={update} showName />)}</div></details>}
      <p className="row"><button type="button" onClick={() => { if (confirm('Remove every result from this report? Undo brings them back.')) update(x => { x.results = []; }); }}>Remove all results</button></p></section>}
  </>;
}
