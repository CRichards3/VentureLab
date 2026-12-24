import { useEffect, useMemo, useRef, useState } from 'react';
import type { Design } from '../compositions/design';
import { printChecks } from '../engine/checks';
import { CREDIT } from '../engine/credits';
import { toPdf } from '../engine/pdf';
import { toPngBlob } from '../engine/png';
import type { Scene } from '../engine/scene';
import { toSvg } from '../engine/svg';
import { pageBoxes, planPng, sizeById } from '../engine/units';
import { designKey, type LoadedRoute } from './studio';
export function saveBlob(b: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
const LATIN: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
export const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[øæœßłđðþı]/g, c => LATIN[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
export const fileName = (d: Design, ext: string) => `hachure-${d.comp}-${slug(d.title) || 'print'}-${d.shape === 'landscape' && /x/.test(d.size) ? d.size.split('x').reverse().join('x') : d.size + (d.shape === 'landscape' ? '-landscape' : '')}.${ext}`;
export const mb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export type Fmt = 'pdf' | 'svg' | 'png';
export async function makeFile(scene: Scene, fmt: Fmt, bleed: number, marks: boolean, step: (f: number) => void = () => {}, signal?: AbortSignal): Promise<Blob> { return fmt === 'pdf' ? new Blob([toPdf(scene, { bleed, marks }) as BlobPart], { type: 'application/pdf' }) : fmt === 'svg' ? new Blob([toSvg(scene, { bleed, marks })], { type: 'image/svg+xml' }) : toPngBlob(scene, 300, bleed, step, signal); }
/** a small drawing of trim, bleed and marks, to scale with the settings */
function Boxes({ w, h, bleed, marks }: { w: number; h: number; bleed: number; marks: boolean }) {
  const s = 74 / Math.max(w, h), W = w * s, H = h * s, b = bleed ? 6 : 0, o = 18, x = o, y = o, m = marks ? 10 : 0; const mk = (px: number, py: number, dx: number, dy: number) => <><path d={`M${px + dx * (b + 2)} ${py}h${dx * m}`} /><path d={`M${px} ${py + dy * (b + 2)}v${dy * m}`} /></>;
  return <svg className="boxes" width={W + 2 * o} height={H + 2 * o} aria-hidden="true">{b > 0 && <rect className="bl" x={x - b} y={y - b} width={W + 2 * b} height={H + 2 * b} />}<rect className="tr" x={x} y={y} width={W} height={H} />{marks && <g>{mk(x, y, -1, -1)}{mk(x + W, y, 1, -1)}{mk(x, y + H, -1, 1)}{mk(x + W, y + H, 1, 1)}</g>}</svg>;
}
export function ExportPanel({ scene, design, route, bleed, setBleed, marks, setMarks, open, batch, licences }: { scene: Scene | null; design: Design; route: LoadedRoute | null; bleed: number; setBleed: (n: number) => void; marks: boolean; setMarks: (b: boolean) => void; open: () => void; batch: () => void; licences: () => void }) {
  const [fmt, setFmt] = useState<Fmt>('pdf'), [st, setSt] = useState<{ busy: boolean; text: string; bad?: boolean }>({ busy: false, text: '' }), abort = useRef<AbortController | null>(null); useEffect(() => setSt(s => (s.busy ? s : { busy: false, text: '' })), [designKey(design, route), fmt, bleed, marks]); // eslint-disable-line
  const w = scene?.w ?? 300, h = scene?.h ?? 400, z = sizeById(design.size), chk = useMemo(() => (scene ? printChecks(scene) : null), [scene]), plan = planPng(w + bleed * 2, h + bleed * 2, 300), useMarks = marks && fmt !== 'png', box = pageBoxes(w, h, bleed, useMarks), osm = !!scene?.credits.includes(CREDIT.osm); const show = (a: number, b: number) => (z.unit === 'in' ? `${+(a / 25.4).toFixed(2)} × ${+(b / 25.4).toFixed(2)} in` : `${+a.toFixed(1)} × ${+b.toFixed(1)} mm`);
  const run = async () => {
    if (!scene) return; setSt({ busy: true, text: 'Making the file' }); await new Promise(r => setTimeout(r, 30)); abort.current = new AbortController();
    try { const b = await makeFile(scene, fmt, bleed, useMarks, f => setSt({ busy: true, text: `Drawing pixels, ${Math.round(f * 100)}%` }), abort.current.signal), n = fileName(design, fmt); saveBlob(b, n); setSt({ busy: false, text: `Saved ${n}, ${mb(b.size)}.` }); } catch (e) { const stop = (e as Error).name === 'AbortError'; setSt({ busy: false, bad: !stop, text: stop ? 'Stopped. Nothing was saved.' : `That did not work: ${(e as Error).message}` }); }
  };
  const keep = () => saveBlob(new Blob([JSON.stringify({ hachure: 1, design, ...(route?.sampleId ? { sample: route.sampleId } : route ? { ownRoute: route.name || 'Untitled' } : {}) }, null, 1)], { type: 'application/json' }), fileName(design, 'json').replace('hachure-', 'design-'));
  return <><fieldset className="pair"><legend>Format</legend>{([['pdf', 'PDF, vector'], ['png', 'PNG, 300 dpi'], ['svg', 'SVG, vector']] as const).map(([v, l]) => <label key={v}><input type="radio" name="fmt" checked={fmt === v} onChange={() => setFmt(v)} />{l}</label>)}</fieldset>
    <div className="cut"><div><label className="fld"><span>Bleed</span><select value={bleed} onChange={e => { const v = +e.target.value; setBleed(v); if (!v) setMarks(false); }}><option value={0}>None, trim size</option><option value={3}>3 mm all round</option><option value={3.175}>⅛ in all round</option></select></label>
      <label className="tick"><input type="checkbox" checked={useMarks} disabled={fmt === 'png' || bleed === 0} onChange={e => setMarks(e.target.checked)} />Crop marks{fmt === 'png' ? ' (vector files only)' : bleed === 0 ? ' (needs a bleed)' : ''}</label></div><Boxes w={w} h={h} bleed={bleed} marks={useMarks} /></div>
    <table className="checks"><caption>On paper</caption><tbody><tr><th scope="row">Trim size</th><td>{show(w, h)}</td></tr>{box.media.w !== w && <tr><th scope="row">File size</th><td>{show(box.media.w, box.media.h)}</td></tr>}{fmt === 'png' && <tr><th scope="row">Pixels</th><td>{plan.width.toLocaleString('en-US')} × {plan.height.toLocaleString('en-US')}</td></tr>}{chk?.lines.map(l => <tr key={l.id} className={l.ok ? '' : 'bad'} title={l.note}><th scope="row">{l.label}</th><td>{l.value}{!l.ok && <small>{l.note}</small>}</td></tr>)}</tbody></table>
    {fmt === 'png' && !plan.ok && <p className="msg bad">{plan.reason}</p>}
    {fmt === 'svg' && osm && <p className="msg">For your own production use. Get licence advice before you sell or share the vector file: it holds real street and shore lines from OpenStreetMap.</p>}
    <button className="btn wide" disabled={!scene || st.busy || (fmt === 'png' && !plan.ok)} onClick={() => void run()}>{st.busy ? st.text : `Save the ${fmt.toUpperCase()}`}</button>{st.busy && fmt === 'png' && <button className="link" onClick={() => abort.current?.abort()}>Stop</button>}
    <p className={`fine ${st.bad ? 'bad' : ''}`} role="status">{st.busy ? '' : st.text}</p>
    {!!scene?.notes.length && <p className="fine">{scene.notes.map(n => (/[.!]$/.test(n) ? n : `${n}.`)).join(' ')}</p>}
    <p className="fine">The small credit line is part of the drawing. The map licence requires it, so it cannot be switched off.</p>
    <h3>This design</h3><div className="two"><button className="btn quiet" onClick={keep}>Save design</button><button className="btn quiet" onClick={open}>Open design</button></div><p className="fine">A small file with the words, place and settings, to change or print again later.</p>
    <h3>Many at once</h3><button className="btn quiet" onClick={batch}>Make a batch</button><p className="fine">Reads a spreadsheet of orders and draws them all.</p>
    <button className="link" onClick={licences}>Fonts, map data and licences</button></>;
}
