import { useEffect, useRef, useState } from 'react';
import { Zip, ZipPassThrough } from 'fflate';
import type { Design } from '../compositions/design';
import { compById } from '../compositions';
import { printChecks } from '../engine/checks';
import type { Scene } from '../engine/scene';
import { parseOrders, planOrder, type OrderPlan } from '../order/order';
import { sheet } from '../engine/units';
import { Dialog } from './Dialog';
import { fileName, makeFile, mb, saveBlob, type Fmt } from './ExportPanel';
import { paint } from './PrintCanvas';
import { hasServer, sampleRoute, sceneLive, type LoadedRoute } from './studio';

interface Row { id: string; plan?: OrderPlan; scene?: Scene; state: 'wait' | 'busy' | 'ok' | 'bad'; text: string }
const EXAMPLE = `id,template,at,title,subtitle,note,date,size,palette,marker\n1041,this,,,,,,,,\n1042,ripple,"43.7446, -71.5507",Our end of the lake,"Squam Lake, New Hampshire","June and Walt, since 1974",,16x20,sepia,dock\n1043,doorstep,"32.0680, -81.0955",The front door is here,"Forsyth Park, Savannah",,2026-03-14,18x24,oat,house\n1044,homeward,"48.8554, 2.3450",It started on this corner,"Pont Saint-Michel, Paris",,2022-10-08,20x20,gilt,dot\n`;
const route = (p: OrderPlan): LoadedRoute | null => (p.sample ? sampleRoute(p.sample as any) : null);
/** Orders in, print files out, all in the page. The command line does the same with `npm run make`. */
export function Batch({ close, current }: { close: () => void; current: Design }) {
  const [rows, setRows] = useState<Row[]>([]), [note, setNote] = useState(''), [err, setErr] = useState(''), [text, setText] = useState(''), [fmt, setFmt] = useState<Fmt>('pdf'), [bleed, setBleed] = useState(3.175), [busy, setBusy] = useState(''), file = useRef<HTMLInputElement>(null), stop = useRef(false); useEffect(() => () => { stop.current = true; }, []);
  const set = (i: number, r: Partial<Row>) => setRows(x => x.map((q, j) => (j === i ? { ...q, ...r } : q)));
  const start = async (t: string) => {
    setErr(''); setNote(''); setRows([]); let list: ReturnType<typeof parseOrders>; try { list = parseOrders(t); } catch (e) { setErr((e as Error).message); return; } if (list.orders.length > 200) { setErr('That is more than 200 orders. Split the file, or use “npm run make” on the command line.'); return; }
    setNote(list.notes.join(' ')); const made: Row[] = list.orders.map(o => { try { const plan = planOrder(o, { this: current }); return { id: o.id, plan, state: 'wait', text: '' }; } catch (e) { return { id: o.id, state: 'bad', text: (e as Error).message }; } }); setRows(made); stop.current = false; setBusy('Drawing previews');
    for (let i = 0; i < made.length && !stop.current; i++) { const p = made[i].plan; if (!p) continue; set(i, { state: 'busy', text: 'Drawing' }); await new Promise(r => setTimeout(r, 20)); try { if (p.route) throw new Error('This order names a GPX file. Use “npm run make”, which can read files beside the order list.'); const scene = await sceneLive(p.design, route(p), s => set(i, { text: s })), c = printChecks(scene), bad = c.lines.filter(l => !l.ok); set(i, { scene, state: bad.length ? 'bad' : 'ok', text: bad.length ? bad.map(l => `${l.label}: ${l.value}`).join('. ') : p.notes.join(' ') }); } catch (e) { set(i, { state: 'bad', text: (e as Error).message }); } } if (!stop.current) setBusy('');
  };
  const good = rows.filter(r => r.state === 'ok' && r.scene);
  const save = async () => {
    const parts: BlobPart[] = []; let fail: Error | null = null; const z = new Zip((e, d) => { if (e) fail = e; else parts.push(d.slice() as BlobPart); }), log: object[] = [];
    try { for (let i = 0; i < good.length; i++) { const r = good[i], n = `${r.id}/${fileName(r.plan!.design, fmt)}`; setBusy(`Making file ${i + 1} of ${good.length}`); await new Promise(q => setTimeout(q, 20)); const b = await makeFile(r.scene!, fmt, bleed, false), f = new ZipPassThrough(n); z.add(f); f.push(new Uint8Array(await b.arrayBuffer()), true); log.push({ id: r.id, file: n, bytes: b.size, title: r.plan!.design.title, trimMm: sheet(r.plan!.design.size, r.plan!.design.shape), bleedMm: bleed, credits: r.scene!.credits, design: r.plan!.design }); if (stop.current) return; }
      const m = new ZipPassThrough('manifest.json'); z.add(m); m.push(new TextEncoder().encode(JSON.stringify(log, null, 1)), true); z.end(); if (fail) throw fail; const out = new Blob(parts, { type: 'application/zip' }); saveBlob(out, 'hachure-batch.zip'); setNote(`Saved ${good.length} prints in hachure-batch.zip, ${mb(out.size)}.`); } catch (e) { setErr(`That did not work: ${(e as Error).message}`); } setBusy('');
  };
  return <Dialog title="Make a batch" close={close} wide><p>Paste orders from a spreadsheet, or choose a CSV or JSON file. Each row names a drawing and a place, and can change any words. Write “this” as the template to use the design on your bench.</p>
    {!hasServer && <p className="msg">Opened as a file, this page can only draw its built-in places. Start Hachure with “npm start” for anywhere else.</p>}
    <label className="fld"><span>Orders</span><textarea rows={rows.length ? 3 : 8} value={text} spellCheck={false} onChange={e => setText(e.target.value)} placeholder="id,template,at,title,subtitle,note,date,size,palette,marker" /></label>
    <input ref={file} type="file" accept=".csv,.json,text/csv,application/json" hidden aria-label="Order list" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { if (f.size > 5e6) { setErr('That file is over 5 MB.'); return; } const t = await f.text(); setText(t); void start(t); } }} />
    <div className="acts"><button className="btn" disabled={!!busy || !text.trim()} onClick={() => void start(text)}>Draw them</button><button className="btn quiet" disabled={!!busy} onClick={() => file.current?.click()}>Choose a file</button><button className="link" disabled={!!busy} onClick={() => setText(EXAMPLE)}>Fill in an example</button></div>
    {err && <p className="msg bad" role="alert">{err}</p>}{note && <p className="fine">{note}</p>}
    {rows.length > 0 && <><ul className="orders">{rows.map(r => <li key={r.id} className={r.state}><Thumb scene={r.scene} /><div><b>{r.id}</b>{r.plan && <span>{r.plan.design.title || 'No title'}<br /><small>{compById(r.plan.design.comp).name}, {r.plan.design.size.replace('x', ' × ')}</small></span>}<em>{r.state === 'ok' ? r.text || 'Ready' : r.text}</em></div></li>)}</ul>
      <div className="acts end"><label className="fld"><span>Format</span><select value={fmt} onChange={e => setFmt(e.target.value as Fmt)}><option value="pdf">PDF</option><option value="png">PNG, 300 dpi</option></select></label><label className="fld"><span>Bleed</span><select value={bleed} onChange={e => setBleed(+e.target.value)}><option value={0}>None</option><option value={3}>3 mm</option><option value={3.175}>⅛ in</option></select></label><button className="btn" disabled={!!busy || !good.length} onClick={() => void save()}>{busy || `Save ${good.length} print${good.length === 1 ? '' : 's'} as a ZIP`}</button></div></>}
  </Dialog>;
}
function Thumb({ scene }: { scene?: Scene }) { const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { if (ref.current && scene) { const w = scene.w >= scene.h ? 92 : (92 * scene.w) / scene.h; ref.current.style.width = `${w}px`; paint(ref.current, scene, w); } }, [scene]); return <span className="thumb">{scene && <canvas ref={ref} aria-hidden="true" />}</span>; }
