import { useState } from 'react';
import type { StepProps } from './App';
import { isFinal, isSample, markFinal } from '../engine/checks';
import { checklist, standalone } from '../engine/report';
import { nextYear, saveProject } from '../engine/project';
import { download, Note } from './bits';

function printHtml(html: string, done: (e?: string) => void) {
  document.getElementById('printer')?.remove();
  const f = document.createElement('iframe'); f.id = 'printer'; f.title = 'Print copy'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.cssText = 'position:fixed;right:0;bottom:0;width:816px;height:1px;border:0;opacity:0;pointer-events:none';
  f.onload = async () => { try { await f.contentDocument!.fonts.ready; f.contentWindow!.focus(); f.contentWindow!.print(); done(); } catch { done('Printing did not start. Download the web page and print it from there.'); } };
  f.srcdoc = html; document.body.append(f);
}

export function StepReport({ p, update, ev, go, fontUri }: StepProps) {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const final = isFinal(p, ev); const open = ev.openBlocks.length + ev.openReviews.length;
  const base = `${(p.system.pwsid || 'water-system').toLowerCase()}-${p.year}-water-quality-report${final ? '' : isSample(p) ? '-sample' : '-draft'}`;
  const print = (h: string) => { setBusy(true); setMsg(''); printHtml(h, e => { setBusy(false); setMsg(e ?? 'In the print window, choose “Save as PDF”. Letter size.'); }); };
  return <>
    {final ? <Note kind="hi"><p><b>Marked final by {p.attestation.by}.</b> The draft marks are gone. Any change puts them back, and it has to be signed off again.</p><button type="button" onClick={() => update(x => { x.final = false; })}>Back to draft</button></Note>
      : <Note><p><b>This is a draft.</b> {isSample(p) ? 'Sample data can never be marked final.' : open ? `${open} item${open > 1 ? 's' : ''} still open.` : 'Every check is done.'} Every page of a draft says so.</p><div className="row"><button type="button" className="btn" disabled={!ev.canFinalise} onClick={() => update(markFinal)}>Mark as final</button>{open > 0 && <button type="button" onClick={() => go('checks')}>See what is open</button>}</div></Note>}
    <section className="outs"><h2>Get the report</h2>
      <div><h3>PDF to print or email</h3><p>Opens your browser’s print window. Chrome and Edge make a tagged PDF that screen readers can follow.</p><button type="button" className="btn" disabled={busy} onClick={() => print(standalone(p, fontUri, ev))}>{busy ? 'Getting it ready…' : 'Print or save as PDF'}</button>{msg && <p role="status" className="hint">{msg}</p>}</div>
      <div><h3>Web page to post</h3><p>One file with nothing to load from elsewhere. Upload it to your site and send people that address.</p><button type="button" onClick={() => download(`${base}.html`, standalone(p, fontUri, ev), 'text/html')}>Download the web page</button></div>
      <div><h3>Delivery and certification checklist</h3><p>A draft list with your dates. Your state has its own form, and that is the one to send.</p><div className="row"><button type="button" onClick={() => print(checklist(p, fontUri, ev))}>Print the checklist</button><button type="button" onClick={() => download(`${base}-checklist.html`, checklist(p, fontUri, ev), 'text/html')}>Download it</button></div></div>
      <div><h3>Project file</h3><p>Everything you entered, including the wording you checked. Open it next year and start from there.</p><div className="row"><button type="button" onClick={() => download(`plainwater-${p.system.pwsid || 'report'}-${p.year}.json`, saveProject(p), 'application/json')}>Save the project file</button><button type="button" onClick={() => { if (confirm(`Start the ${p.year + 1} report? Your system details, results and pasted wording are kept. Events, checks and sign-off start again. Undo brings this one back.`)) { update(x => { const n = nextYear(x); delete x.finalStamp; Object.assign(x, n); }); go('system'); } }}>Start the {p.year + 1} report</button></div></div>
    </section></>;
}
