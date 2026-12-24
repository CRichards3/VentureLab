import type { Finding, Project } from './types';
import { byId, unregById } from './library';
import { CITES, isResolved, openQuestions, paras, wordingText, type Cite, type WordingBlock } from './blocks';
import { evaluate, isFinal, isSample, type Evaluation } from './checks';
import { problemWith } from './parse';
import { yearOf } from './calc';
import { esc, listText, longDate, monthYear, numWord } from './html';
import { fmtAvg } from './units';
import { REPORT_CSS } from './reportCss';

export interface Why { title: string; why: string; cite: Cite; provNote?: string; todo?: string }
export interface Rendered { body: string; why: Record<string, Why>; blockOrder: string[] }

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^E\. coli/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const isOver = (f: Finding) => f.status === 'above' || (f.contaminantId === 'ecoli' && (f.level ?? 0) > 0);

export function headline(p: Project, fs: Finding[]) {
  const over = fs.filter(f => isOver(f) && byId(f.contaminantId)!.limitKind !== 'AL');
  const al = fs.filter(f => isOver(f) && byId(f.contaminantId)!.limitKind === 'AL');
  const found = fs.filter(f => f.nDetects > 0).length;
  const missed = p.violations.filter(v => v.kind === 'monitoring').length;
  const broke = p.violations.filter(v => v.kind !== 'monitoring').length;
  const stuck = p.results.filter(r => problemWith(r)).length;
  const names = (a: Finding[]) => listText(a.map(f => lower(byId(f.contaminantId)!.name)));
  let main: string;
  if (!fs.length) main = 'No results have been entered yet.';
  else if (over.length) main = `${numWord(over.length)} ${over.length > 1 ? 'results were' : 'result was'} <mark>above the federal limit</mark>: ${esc(names(over))}.`;
  else if (al.length) main = `${esc(names(al)[0].toUpperCase() + names(al).slice(1))} ${al.length > 1 ? 'were' : 'was'} <mark>above the federal action level</mark>.`;
  else if (stuck) main = `Not ready: <mark>${stuck} lab result${stuck > 1 ? 's' : ''}</mark> could not be used yet.`; // never say "all clear" on partial data
  else if (broke) main = 'We did not meet <mark>every drinking water rule</mark> this year.';
  else main = `Everything we found was <mark>within federal limits</mark>.`;
  const also: string[] = [];
  if (fs.length) also.push(`We have results for ${fs.length} substance${fs.length > 1 ? 's' : ''}. ${found === fs.length ? (found === 1 ? 'It was' : 'All of them were') : found === 0 ? (fs.length === 1 ? 'It was not' : 'None were') : `${numWord(found)} ${found > 1 ? 'were' : 'was'}`} found in the water.`);
  if (over.length && al.length) also.push(`${esc(names(al)[0].toUpperCase() + names(al).slice(1))} ${al.length > 1 ? 'were' : 'was'} above the action level.`);
  if (stuck && (over.length || al.length)) also.push(`${numWord(stuck)} lab result${stuck > 1 ? 's' : ''} could not be used yet.`);
  if (missed) also.push(`We also missed ${missed === 1 ? 'one required test' : `${numWord(missed).toLowerCase()} required tests`}.`);
  return { main, also: also.join(' '), over, al, missed, found };
}

function chart(fs: Finding[]) {
  const rows = fs.filter(f => f.ratio !== null && f.status !== 'nd' && f.contaminantId !== 'ecoli').sort((a, b) => b.ratio! - a.ratio!);
  if (!rows.length) return '';
  const max = Math.max(1.12, Math.min(3, rows[0].ratio! * 1.06));
  const pc = (r: number) => `${((Math.min(r, max) / max) * 100).toFixed(2)}%`;
  return `<div class="chart" role="group" aria-labelledby="ch"><h2 id="ch">How close each result came to its limit</h2>
<div class="chead" aria-hidden="true"><span></span><span class="axis"><i style="left:${pc(1)}">Limit</i></span><span></span></div>
<ul>${rows.map(f => {
    const c = byId(f.contaminantId)!; const over = f.status === 'above';
    const pct = Math.round(f.ratio! * 100);
    return `<li><span class="cn">${esc(c.name)}</span><svg aria-hidden="true" focusable="false" width="100%" height="22"><rect class="tr" x="0" y="5" width="100%" height="12"/><rect class="${over ? 'ov' : 'fi'}" x="0" y="5" width="${pc(f.ratio!)}" height="12"/><rect class="li" x="${pc(1)}" y="0" width="2.5" height="22"/></svg><span class="cv"><span><b>${esc(f.levelText)}</b> of ${esc(f.limitText)} ${esc(f.unit)}</span> <span class="cp ${over ? 'bad' : ''}">${over ? `${pct}%, above` : `${pct < 1 ? 'under 1' : pct}%`}</span></span></li>`;
  }).join('')}</ul><p class="fine">Each bar is a share of that substance’s own federal limit${rows.some(r => byId(r.contaminantId)!.limitKind === 'AL') ? ' or action level' : ''}, so bars can be compared with the limit line but not with each other for health risk.</p></div>`;
}

export function render(p: Project, ev: Evaluation = evaluate(p), preview = false): Rendered {
  const s = p.system, fs = ev.findings; const why: Record<string, Why> = {}; const order: string[] = [];
  const W = (k: string) => ev.wording.find(b => b.key === k);
  const blk = (id: string, title: string, reason: string, cite: Cite, html: string, w?: WordingBlock) => {
    if (!html) return '';
    const open = w && !isResolved(p, w);
    why[id] = { title, why: reason, cite, provNote: w ? (open ? w.note : `Checked by ${p.official[w.key].checkedBy}.`) : undefined, todo: open ? w!.key : undefined };
    order.push(id);
    return `<div class="blk" data-block="${esc(id)}">${preview ? `<button type="button" class="why" data-why="${esc(id)}" aria-label="Why is this here? ${esc(title)}">Why is this here?</button>` : ''}${html}${open ? `<p class="todo">To do: check this wording against ${esc(w!.cite.ref)} and put a name to it.</p>` : ''}</div>`;
  };
  const wb = (k: string, h: (t: string) => string) => { const b = W(k); return b ? blk(k, b.title, b.why, b.cite, h(paras(wordingText(p, b))), b) : ''; };
  const h = headline(p, fs); const final = isFinal(p, ev);
  const name = s.name || 'Name of water system';
  const val = (v: string, what: string) => (v.trim() ? esc(v) : `<span class="gap">${what} still to be added</span>`);

  // ---------- page one
  const due = h.over.concat(h.al).map(f => {
    const c = byId(f.contaminantId)!; const v = p.violations.find(x => x.contaminantId === f.contaminantId && x.kind !== 'monitoring');
    const what = c.id === 'ecoli' ? `E. coli was found in ${f.level} of ${f.nSamples} samples.` : `${esc(c.name)}: ${esc(f.levelText)} ${esc(f.unit)}. The ${c.limitKind === 'AL' ? 'action level' : 'limit'} is ${esc(f.limitText)}.`;
    return `<li><b>${what}</b> ${v ? `${esc(v.whatHappened)} <a href="#violations">What we did and what it means for health</a>.` : p.notViolation[c.id] ? esc(p.notViolation[c.id]) : '<span class="gap">Explanation still to be added</span>'}</li>`;
  }).concat(p.violations.filter(v => v.kind === 'monitoring' || (!h.over.concat(h.al).some(f => f.contaminantId === v.contaminantId))).map(v => `<li><b>${esc(v.title || 'Untitled entry')}.</b> ${esc(v.whatHappened)} <a href="#violations">More about this</a>.</li>`));
  const notices = p.violations.length ? `This report includes ${p.violations.length} notice${p.violations.length > 1 ? 's' : ''}, listed under “What went wrong”.` : 'This report includes no public notices.';

  const summary = [
    blk('purpose', 'What this report is for', 'The summary must open with a short description of what the report is for.', CITES.summary,
      `<p class="purpose">This report explains where your drinking water came from in ${p.year}, what was found in it, and how that compares with federal limits.</p>`),
    blk('headline', 'Main finding', 'The summary must give a short overview of whether the system met the rules. Plainwater writes this from the results and the events you recorded.', CITES.summary,
      `<p class="big">${h.main}</p>${h.also ? `<p class="also">${h.also}</p>` : ''}`),
    due.length ? blk('due', 'What you should know', 'The summary must include violations and compliance information from the rest of the report.', CITES.summary, `<div class="due"><h2>What you should know</h2><ul>${due.join('')}</ul></div>`) : '',
    blk('chart', 'Level against limit', 'Not required. It shows the same numbers as the table so a reader can see at a glance how close each one came.', CITES.table, chart(fs)),
    blk('contacts', 'Contact, paper copies, language help', 'The summary must say who to contact, how to ask for a paper copy, how to get language help, and whether public notices are included.', CITES.summary,
      `<dl class="contacts"><div><dt>Questions</dt><dd>${val(s.contactName, 'Contact name')}${s.contactTitle ? `, ${esc(s.contactTitle)}` : ''}<br>${val(s.phone, 'Phone number')}${s.email ? `<br>${esc(s.email)}` : ''}</dd></div><div><dt>Paper copy</dt><dd>${val(s.paperCopy, 'How to ask')}</dd></div><div><dt>Other languages</dt><dd>${val(s.translation, 'How to get help')}</dd></div><div><dt>Notices</dt><dd>${notices}</dd></div></dl>`),
    wb('share', t => `<div class="share">${t}</div>`),
  ].join('');

  // ---------- table
  const found = fs.filter(f => f.status !== 'nd'); const main = found.filter(f => byId(f.contaminantId)!.basis !== 'p90'); const lc = fs.filter(f => byId(f.contaminantId)!.basis === 'p90');
  const vio = (f: Finding) => (p.violations.some(v => v.contaminantId === f.contaminantId && (v.kind === 'mcl' || v.kind === 'treatment')) ? 'Yes' : isOver(f) && !p.notViolation[f.contaminantId] ? 'To decide' : 'No');
  const nameCell = (f: Finding) => { const c = byId(f.contaminantId)!; return `<th scope="row" role="rowheader"><span class="nm">${esc(c.name)}</span> <span class="un">${esc([c.formal, f.unit].filter(Boolean).join(', '))}</span><span class="src">${esc(c.typicalSource.value)}</span></th>`; };
  const cell = (label: string, v: string, cls = '') => `<td role="cell" data-l="${label}"${cls ? ` class="${cls}"` : ''}>${v}</td>`;
  const headRow = (hs: [string, string][]) => `<thead role="rowgroup"><tr role="row">${hs.map(([a, b]) => `<th scope="col" role="columnheader">${a}${b ? `<small>${b}</small>` : ''}</th>`).join('')}</tr></thead>`;
  const lvl = (f: Finding) => `<b>${esc(f.levelText)}</b>${f.basisUsed && f.basisUsed !== 'Highest result' ? `<small>${esc(f.basisUsed)}</small>` : ''}`;
  const limitCell = (f: Finding) => { const c = byId(f.contaminantId)!; return `${esc(f.limitText)}${c.limitKind === 'MRDL' ? '<small>MRDL</small>' : ''}`; };
  const anyOld = found.concat(lc).some(f => f.olderThanYear);
  const table = main.length ? `<h2 id="found">What was found</h2><p>These substances were found in our water${anyOld ? '. Some are not tested every year, so the most recent results are shown with their date' : ` in ${p.year}`}. “Limit” is the most the federal government allows. “Goal” is the level with no known or expected risk to health.</p>
<table role="table" class="t"><caption class="vh">Substances found in the water, with limits</caption>${headRow([['Substance', 'and where it usually comes from'], ['Level found', ''], ['Lowest to highest', ''], ['Limit', 'MCL'], ['Goal', 'MCLG'], ['Sampled', ''], ['Violation', '']])}
<tbody role="rowgroup">${main.map(f => `<tr role="row"${isOver(f) ? ' class="over"' : ''}>${nameCell(f)}${cell('Level found', lvl(f), 'n')}${cell('Lowest to highest', esc(f.rangeText || '–'), 'n')}${cell('Limit', limitCell(f), 'n')}${cell('Goal', esc(f.goalText), 'n')}${cell('Sampled', f.olderThanYear ? monthYear(f.lastDate) : String(p.year))}${cell('Violation', vio(f), isOver(f) ? 'v' : '')}</tr>`).join('')}</tbody></table>
${main.filter(f => f.contaminantId === 'ecoli').map(() => '<p class="fine">E. coli: the limit is broken when a routine sample and its repeat both test positive for coliform bacteria and one has E. coli, or when required repeat samples are not taken.</p>').join('')}
${main.filter(f => f.contaminantId === 'turbidity' && p.turbidityLowestPct !== null).map(() => `<p class="fine">Turbidity: the lowest monthly percentage of samples that met the limit was ${p.turbidityLowestPct}%.</p>`).join('')}
${main.filter(f => (f.lraaAbove?.length ?? 0) > 1).map(f => `<p class="fine">${esc(byId(f.contaminantId)!.name)}: places above the limit were ${listText(f.lraaAbove!.map(x => `${esc(x.site)} (${fmtAvg(x.value)} ${f.unit})`))}.</p>`).join('')}` : '';
  const lcTable = lc.length ? `<div class="keep"><h2>Lead and copper at household taps</h2><p>The 90th percentile is the level that about nine out of ten sampled homes were at or below. If it is above the action level, we must take further steps.</p>
<table role="table" class="t"><caption class="vh">Lead and copper tap results</caption>${headRow([['Substance', 'and where it usually comes from'], ['90th percentile', ''], ['Lowest to highest', ''], ['Action level', 'AL'], ['Goal', 'MCLG'], ['Sampled', ''], ['Homes above', 'the action level']])}
<tbody role="rowgroup">${lc.map(f => `<tr role="row"${isOver(f) ? ' class="over"' : ''}>${nameCell(f)}${cell('90th percentile', `<b>${esc(f.levelText)}</b>`, 'n')}${cell('Lowest to highest', esc(f.rangeText), 'n')}${cell('Action level', esc(f.limitText), 'n')}${cell('Goal', esc(f.goalText), 'n')}${cell('Sampled', monthYear(f.lastDate))}${cell('Homes above', `${f.sitesAboveAL} of ${f.nSamples}`)}</tr>`).join('')}</tbody></table></div>` : '';
  const nd = fs.filter(f => f.status === 'nd' && byId(f.contaminantId)!.basis !== 'p90');
  const others = p.results.filter(r => !r.excluded && unregById(r.contaminantId) && r.contaminantId !== 'coliform' && !problemWith(r) && yearOf(r.date!) === p.year && !r.nd);
  const otherIds = [...new Set(others.map(r => r.contaminantId!))];

  // ---------- events
  const entries = p.violations.map(v => {
    const b = v.contaminantId && (v.kind === 'mcl' || v.kind === 'treatment') ? W(`he:${v.contaminantId}`) : undefined;
    return `<div class="ev"><h3>${esc(v.title || 'Untitled entry')}</h3><p class="when">${v.start ? esc(longDate(v.start)) : '<span class="gap">Start date</span>'}${v.end ? ` to ${esc(longDate(v.end))}` : ', still open'}</p><p>${val(v.whatHappened, 'What happened')}</p><p><b>What we did.</b> ${val(v.whatWeDid, 'What you did')}</p>${b ? wb(b.key, t => `<div class="he"><b>What it means for health.</b>${t}</div>`) : ''}</div>`;
  }).join('');
  const loose = ev.wording.filter(b => b.key.startsWith('he:') && !p.violations.some(v => (v.kind === 'mcl' || v.kind === 'treatment') && `he:${v.contaminantId}` === b.key))
    .map(b => `<div class="ev"><h3>${esc(byId(b.key.slice(3))!.name)} above the ${byId(b.key.slice(3))!.limitKind === 'AL' ? 'action level' : 'limit'}</h3>${p.notViolation[b.key.slice(3)] ? `<p>${esc(p.notViolation[b.key.slice(3)])}</p>` : ''}${wb(b.key, t => `<div class="he"><b>What it means for health.</b>${t}</div>`)}</div>`).join('');
  const nv = Object.entries(p.notViolation).filter(([id, t]) => t.trim() && !W(`he:${id}`) && fs.some(f => f.contaminantId === id && isOver(f))).map(([id, t]) => `<div class="ev"><h3>${esc(byId(id)!.name)}</h3><p>${esc(t)}</p></div>`).join('');
  const qs = openQuestions(p).filter(q => q.id !== 'missed' && q.id !== 'otherViolation' && p.questions[q.id]?.answer === 'yes')
    .map(q => blk(`q:${q.id}`, q.section, 'You answered yes to a question about this, and the rule asks for an explanation.', q.cite, `<h3>${q.section}</h3><p>${val(p.questions[q.id].text, 'Explanation')}</p>`)).join('');

  const srcs = s.sources.filter(x => x.name.trim());
  const rest = [
    table && blk('table', 'Table of detected contaminants', 'Every regulated contaminant that was detected has to be listed with its level, range, limit, goal and likely source. Limits, goals and sources are the ones printed in Appendix A, July 1, 2024 edition.', CITES.table, table),
    lcTable && blk('leadcopper', 'Lead and copper table', 'Lead and copper are judged by the 90th percentile of tap samples, with the range and the number of sites above the action level.', CITES.leadTable, lcTable),
    nd.length ? blk('nd', 'Tested for and not found', 'Not required. Residents often ask, so it is included as one sentence.', CITES.table, `<p class="nd"><b>Tested for and not found:</b> ${esc(listText(nd.map(f => lower(byId(f.contaminantId)!.name))))}.</p>`) : '',
    otherIds.length ? blk('others', 'Other things people ask about', 'Not required. These have no federal health limit in this tool.', CITES.table, `<p class="nd"><b>Other things people ask about:</b> ${otherIds.map(id => { const rs = others.filter(r => r.contaminantId === id); const r = rs.reduce((a, b) => (b.value! > a.value! ? b : a)); return `${lower(unregById(id)!.name)} ${esc(r.rawValue)} ${esc(r.rawUnit)}`; }).join('; ')}.</p>`) : '',
    entries || loose || nv ? blk('violations', 'What went wrong', 'Every violation needs a plain explanation: what happened, how long it lasted, the possible health effects and what was done.', CITES.violations, `<h2 id="violations">What went wrong</h2>${entries}${loose}${nv}`) : '',
    qs,
    ...['arsenic', 'nitrate'].map(k => wb(k, t => `<h2>${W(k)!.title}</h2>${t}`)),
    wb('lead', t => `<h2>About lead</h2>${t}`),
    blk('leadsteps', 'Lead: what the system does', 'From the 2026 report on, reports describe the system’s efforts to keep lead out of the water and say how to see the service line inventory.', CITES.general,
      `<p><b>What we do about lead.</b> ${val(s.leadEfforts, 'What you do')}</p><p><b>Service line inventory.</b> ${val(s.serviceLines, 'How to see it')}</p>`),
    wb('vulnerable', t => `<div class="vul"><h2>People who may be more at risk</h2>${t}</div>`),
    blk('sources', 'Where the water comes from', 'The report has to name each source, say what type it is, and tell people how to see the source water assessment.', CITES.source,
      `<div class="keep"><h2>Where your water comes from</h2>${srcs.length ? `<ul class="srcs">${srcs.map(x => `<li><b>${esc(x.name)}</b>, ${esc(x.kind === 'purchased' ? 'bought from another system' : x.kind)}${x.where ? `, ${esc(x.where)}` : ''}</li>`).join('')}</ul>` : '<p><span class="gap">Sources still to be added</span></p>'}${s.treatment ? `<p>${esc(s.treatment)}</p>` : ''}<p><b>Source water assessment.</b> ${val(s.assessment, 'Where to see it')}</p></div>`),
    wb('general', t => `<h2>What can be in drinking water</h2>${t}`),
    blk('meetings', 'How to take part', 'People must be told about chances to take part in decisions that affect their water.', CITES.general, `<h2>How to take part</h2><p>${val(s.meetings, 'Meeting details')}</p>`),
    wb('definitions', t => `<h2>What the words mean</h2><div class="defs">${t}</div>`),
    blk('units', 'Units', 'Not regulatory text. Plain help with the units used in the table.', CITES.table, `<div class="defs units"><p>ppm: parts per million, the same as one second in about 12 days.</p><p>ppb: parts per billion, one second in about 32 years.</p>${found.some(f => f.unit === 'ppt') ? `<p>ppt: parts per trillion, one second in about 32,000 years.</p>` : ''}${found.some(f => f.unit === 'pCi/L') ? '<p>pCi/L: picocuries per liter, a measure of radioactivity.</p>' : ''}<p>ND: not detected, meaning below what the lab can measure.</p></div>`),
  ].join('');

  const flag = isSample(p) ? `Sample data.${p.sample ? ' This water system is fictional.' : ' These results are invented.'}` : final ? '' : 'Draft. Not checked or approved. Do not hand out.';
  const body = `<article class="ccr" lang="en">${flag ? `<p class="flag">${flag}</p>` : ''}
<header class="mast"><div><h1>${s.name.trim() ? esc(name) : `<span class="gap">${name}</span>`}</h1><p>Drinking water quality report, ${p.year}</p></div><p class="pws">Water system number<br><b>${esc(s.pwsid || '–')}</b></p></header>
<section class="summary" aria-label="Summary">${summary}</section><section class="full" aria-label="Full report">${rest}</section>
<footer class="end"><p>${final ? `Report approved by ${esc(p.attestation.by)}.` : 'Drafted with Plainwater. The water system and the state decide whether it meets the rules.'} ${s.website ? esc(s.website) : ''} ${esc(s.address)}</p></footer></article>`;
  return { body, why, blockOrder: order };
}

const cssStr = (s: string) => s.replace(/["\\\n<]/g, ' ');
export function pageCss(p: Project, final: boolean) {
  const left = `${cssStr(p.system.name || 'Water system')} ${cssStr(p.system.pwsid)}, ${p.year} report`;
  const tag = isSample(p) ? 'SAMPLE DATA' : final ? '' : 'DRAFT';
  const box = 'font: 600 8pt Overpass, sans-serif; color: #4d5350;';
  return `@page{size:Letter;margin:.6in .65in .7in;@bottom-left{content:"${left}";${box}}@bottom-right{content:"${tag ? `${tag}, page ` : 'Page '}" counter(page) " of " counter(pages);${box}}}`;
}

/** One file, no scripts, no links to other files: can be posted at any web address as it is. */
export function standalone(p: Project, fontUri = '', ev: Evaluation = evaluate(p)): string {
  const final = isFinal(p, ev); const r = render(p, ev, false);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.system.name || 'Water system')}: drinking water quality report ${p.year}${isSample(p) ? ' (sample data)' : final ? '' : ' (draft)'}</title>
${final && !isSample(p) ? '' : '<meta name="robots" content="noindex">'}
<style>${fontUri ? `@font-face{font-family:Overpass;src:url(${fontUri}) format("woff2");font-weight:100 900;font-display:swap}` : ''}
html{background:#fff}body{margin:0}${REPORT_CSS}${pageCss(p, final)}</style></head><body>${r.body}</body></html>`;
}

/** Delivery and certification checklist. Always a draft: states have their own forms. */
export function checklist(p: Project, fontUri = '', ev: Evaluation = evaluate(p)): string {
  const y = p.year + 1, pop = p.system.population ?? 0; const c = (s: string, src: string) => `<li><span class="box" aria-hidden="true"></span><div>${s}<small>${src}</small></div></li>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Delivery and certification checklist (draft)</title><style>${fontUri ? `@font-face{font-family:Overpass;src:url(${fontUri}) format("woff2");font-weight:100 900}` : ''}body{margin:0}${REPORT_CSS}
.mast{margin-bottom:22px}.ccr h2{margin:22px 0 6px}@media print{.ccr h2{margin:16px 0 4px}.ck li{padding:6px 0!important}.sig{margin-top:30px!important;break-inside:avoid}}.ck{list-style:none;padding:0;margin:0}.ck li{display:flex;gap:12px;padding:9px 0;border-top:1px solid #c9cdc9;break-inside:avoid}.box{flex:none;width:18px;height:18px;border:2px solid #17191b;margin-top:2px}.ck small{display:block;color:#4d5350;font-size:.86em}.sig{display:grid;grid-template-columns:1fr 1fr;gap:34px 28px;margin-top:44px}.sig p{border-top:1.5px solid #17191b;margin:0;padding-top:5px}${pageCss(p, false).replace(/DRAFT|SAMPLE DATA/, isSample(p) ? 'SAMPLE DATA' : 'DRAFT')}</style></head><body><article class="ccr" lang="en"><p class="flag">Draft checklist. Not an official form. Use your state’s certification form.</p>
<header class="mast"><div><h1>${esc(p.system.name || 'Water system')}</h1><p>Delivery and certification checklist, ${p.year} report</p></div><p class="pws">Water system number<br><b>${esc(p.system.pwsid || '–')}</b></p></header>
<h2>Before it goes out</h2><ul class="ck">
${c(`The report has no open items in Plainwater (now: ${ev.openBlocks.length} to fix, ${ev.openReviews.length} to look at).`, 'Plainwater check')}
${c('Limits, goals and required wording compared with the current rule text.', '40 CFR Part 141 Subpart O')}
${c('State extras checked. Some states need more than the federal rule.', 'Your state drinking water office')}</ul>
<h2>Deliver it by July 1, ${y}</h2><ul class="ck">
${pop >= 10000 ? c(`Second delivery planned by December 31, ${y}.`, '40 CFR 141.155(j)') : ''}
${pop && pop < 10000 ? c('Sent directly to every customer, or a state waiver from mailing is in place and people have been told how to get the report.', `40 CFR 141.155(g): waivers are for systems serving fewer than 10,000${pop <= 500 ? '. At 500 people or fewer, a yearly notice that the report is available on request can be enough' : ''}`) : c('Sent directly to every customer.', '40 CFR 141.155')}
${p.system.delivery === 'electronic' ? c('Emailed or linked. The link opens the report itself, the message says how to get a paper copy, and the page stays up for at least three years.', '40 CFR 141.155(a)(2) to (4)') : ''}
${c('Good-faith effort made to reach people who drink the water but do not get a bill: tenants, workers, visitors.', '40 CFR 141.155(b)')}
${c('Copy sent to the state.', '40 CFR 141.155(c)')}
${pop >= 50000 ? c('Posted on a public website.', '40 CFR 141.155(f)') : ''}
${c('Copies kept on file for at least three years.', '40 CFR 141.155(h)')}</ul>
<h2>Certify within 10 days of the delivery deadline</h2><ul class="ck">
${c(`Certification sent by July 11, ${y}: the report was delivered, and its figures match the compliance data already sent to the state.`, '40 CFR 141.155(c), 2024 revision')}</ul>
<div class="sig"><p>Name and title</p><p>Date delivered and how</p><p>Signature</p><p>Date certification sent</p></div></article></body></html>`;
}
