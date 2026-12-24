import { useMemo } from 'react';
import { MESSY, sampleMessy } from '../engine/project';
import { evaluate } from '../engine/checks';
import { render } from '../engine/report';
import { ReportView } from './ReportView';

const EPA_TOOL = 'https://www.epa.gov/ccr/compliance-help';

export function Landing() {
  const { html, catches, lines } = useMemo(() => {
    const p = sampleMessy(), raw = sampleMessy(false); const ev = evaluate(p), er = evaluate(raw);
    const lines = MESSY.replace(/\n$/, '').split('\n');
    const row = (id: string, text?: string) => p.results.filter(r => r.contaminantId === id && r.line && (!text || r.rawValue === text || r.rawName === text));
    const f = (id: string) => ev.findings.find(x => x.contaminantId === id)!;
    const dup = p.results.find(r => r.excluded === 'duplicate')!; const no3 = row('nitrate')[0]; const cu = row('copper', '310')[0];
    const ra = p.results.filter(r => r.contaminantId?.startsWith('part:')); const th = p.results.filter(r => r.contaminantId === 'tthm' && r.site === 'DBP-2'); const al = row('alpha')[0]; const pb = p.results.filter(r => r.contaminantId === 'lead' && r.line);
    const cuBad = er.findings.find(x => x.contaminantId === 'copper')!;
    const catches = [
      { lines: [no3.line!], raw: 'Nitrate (as NO3) 10.4 mg/L', note: 'Wrong basis', got: `${f('nitrate').levelText} ppm, limit ${f('nitrate').limitText}`, why: 'It looks over the limit of 10. The limit is for nitrate measured as nitrogen, so the number has to be converted first.' },
      { lines: th.map(r => r.line!), raw: `DBP-2 TTHM ${th.slice(-4).map(r => r.rawValue).join(', ')}`, note: 'Average is over', got: `${f('tthm').levelText} ppb, limit ${f('tthm').limitText}`, why: 'One row is in mg/L and the rest are in ug/L. The yearly average at that spot is over the limit, so the report needs a violation entry and health language.' },
      { lines: [cu.line!], raw: 'Tap 03 Copper 310 mg/L', note: '1,000 times too high', got: `Flagged. Fixing the unit moves the result from ${cuBad.levelText} to ${f('copper').levelText} ppm`, why: 'About 1,000 times too high for tap water. It should say ug/L.' },
      { lines: pb.map(r => r.line!), raw: 'Lead, 10 taps', note: 'Take the ninth of ten', got: `${f('lead').levelText} ppb, action level ${f('lead').limitText}`, why: `Ninth of ten samples, sorted. It passes now. It will not after November 1, 2027, when the action level drops to 10.` },
      { lines: ra.map(r => r.line!), raw: 'Radium-226 0.6, Radium-228 1.1', note: 'Add these two', got: `Combined radium ${f('radium').levelText} pCi/L`, why: 'The limit covers the two added together. The sample is from 2023, so the date is printed.' },
      { lines: [al.line!], raw: 'Gross Alpha, 6/11/2019', note: 'Too old', got: 'Left out, and says so', why: 'More than five years old for a 2026 report. The test may be overdue.' },
      { lines: [dup.line!, row('arsenic')[0].line!], raw: 'Arsenic, twice', note: 'Same sample twice', got: `${f('arsenic').levelText} ppb, once`, why: 'The same sample, written once in mg/L and once in ug/L. At this level the report also needs a statement about arsenic.' },
    ];
    return { html: render(p, ev, false).body, catches, lines };
  }, []);
  const notes = new Map(catches.map(c => [Math.min(...c.lines), c.note]));
  const all = new Set(catches.flatMap(c => c.lines));
  return <div className="land">
    <header className="top"><a className="brand" href="#/" aria-label="Plainwater, home"><span>Plainwater</span></a><nav><a href="#/app">Start a report</a></nav></header>
    <main>
      <section className="lead">
        <h1>The lab sends this. Your customers need a report they can read.</h1>
        <div><p>Plainwater drafts the yearly water quality report (the CCR) for small community water systems. Paste the lab results. It sorts out the units, works out the averages, checks them against the federal limits, and lists what is still missing.</p>
          <p className="cta"><a className="btn" href="#/app/larkmoor">Open this sample report</a> <a className="btn alt" href="#/app">Start with your own results</a></p></div>
      </section>
      <section className="stage" aria-label="Sample lab results next to the finished report">
        <div className="paste"><h2>What the lab sent <span>sample data, {lines.length} lines</span></h2>
          <div className="scroll" tabIndex={0} role="region" aria-label="Pasted lab results"><pre>{lines.map((l, i) => <span key={i} className={`${all.has(i + 1) ? 'hl' : ''}`}>{l.split('\t').map((c, j) => <i key={j}>{c}</i>)}{notes.get(i + 1) && <em>{notes.get(i + 1)}</em>}{'\n'}</span>)}</pre></div></div>
        <div className="page"><h2>What your customers get <span>page one, sample data</span></h2><div className="sheet"><ReportView html={html} summaryOnly /></div></div>
      </section>
      <section className="caught"><h2>What it caught in that paste</h2>
        <ul>{catches.map((c, i) => <li key={i}><code>{c.raw}</code><b>{c.got}</b><p>{c.why}</p></li>)}</ul></section>
      <section className="plain">
        <div><h2>It says why</h2><p>Every part of the report has a note giving the section of the federal rule that asks for it. Every average shows its working. Nothing is dropped without being listed.</p></div>
        <div><h2>It will not let you send a half-finished one</h2><p>The rule requires some exact wording. Plainwater does not have a verified copy of it, so it shows its own paraphrase and a link. The report stays marked as a draft until you paste in the official text and sign off.</p></div>
        <div><h2>It does not decide compliance</h2><p>This drafts a report. You and your state drinking water office decide whether it meets the rules. Some states ask for more than the federal rule does.</p></div>
        <div><h2>There are free ways to do this</h2><p>The EPA has a <a href={EPA_TOOL}>free report writer</a>, and some states and rural water associations will help or do it for you. If one of those already works for you, keep using it.</p></div>
      </section>
      <section className="last"><h2>Reports covering 2026 are the first under the revised rule. They are due July 1, 2027.</h2><p className="cta"><a className="btn" href="#/app">Start a report</a></p><p>This is a prototype. Nothing leaves your computer. There is no account and nothing to pay.</p></section>
    </main></div>;
}
