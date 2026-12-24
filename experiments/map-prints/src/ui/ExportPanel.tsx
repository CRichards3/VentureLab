import { useMemo, useRef, useState } from 'react';
import type { Design } from '../compositions/design';
import { printChecks } from '../engine/checks';
import { toPdf } from '../engine/pdf';
import { toPngBlob } from '../engine/png';
import type { Scene } from '../engine/scene';
import { toSvg } from '../engine/svg';
import { pageBoxes, planPng, sizeById } from '../engine/units';
export function saveBlob(b: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
const LATIN: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
export const fileName = (d: Design, ext: string) => `hachure-${d.comp}-${(d.title || 'untitled').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[øæœßłđðþı]/g, c => LATIN[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'print'}-${d.size}.${ext}`;
const mb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export function ExportPanel({ scene, design, bleed, setBleed, marks, setMarks }: { scene: Scene | null; design: Design; bleed: number; setBleed: (n: number) => void; marks: boolean; setMarks: (b: boolean) => void }) {
  const [fmt, setFmt] = useState<'pdf' | 'svg' | 'png'>('pdf'), [st, setSt] = useState<{ busy: boolean; text: string; bad?: boolean }>({ busy: false, text: '' }), abort = useRef<AbortController | null>(null); const z = sizeById(design.size);
  const chk = useMemo(() => (scene ? printChecks(scene) : null), [scene]), plan = planPng(z.w + bleed * 2, z.h + bleed * 2, 300), useMarks = marks && fmt !== 'png', box = pageBoxes(z.w, z.h, bleed, useMarks); const dim = z.unit === 'in' ? `${(box.media.w / 25.4).toFixed(2)} × ${(box.media.h / 25.4).toFixed(2)} in` : `${box.media.w.toFixed(0)} × ${box.media.h.toFixed(0)} mm`;
  const run = async () => {
    if (!scene) return; setSt({ busy: true, text: 'Making the file' }); await new Promise(r => setTimeout(r, 30)); abort.current = new AbortController();
    try { let b: Blob; if (fmt === 'pdf') b = new Blob([toPdf(scene, { bleed, marks: useMarks }) as BlobPart], { type: 'application/pdf' }); else if (fmt === 'svg') b = new Blob([toSvg(scene, { bleed, marks: useMarks })], { type: 'image/svg+xml' }); else b = await toPngBlob(scene, 300, bleed, f => setSt({ busy: true, text: `Drawing pixels, ${Math.round(f * 100)}%` }), abort.current.signal);
      const n = fileName(design, fmt); saveBlob(b, n); setSt({ busy: false, text: `Saved ${n}, ${mb(b.size)}.` }); } catch (e) { setSt({ busy: false, bad: (e as Error).name !== 'AbortError', text: (e as Error).name === 'AbortError' ? 'Stopped. Nothing was saved.' : `That did not work: ${(e as Error).message}` }); }
  };
  return <section className="export"><h2>File</h2>
    <fieldset className="pair"><legend>Format</legend>{([['pdf', 'PDF, vector'], ['svg', 'SVG, vector'], ['png', 'PNG, 300 dpi']] as const).map(([v, l]) => <label key={v}><input type="radio" name="fmt" checked={fmt === v} onChange={() => setFmt(v)} />{l}</label>)}</fieldset>
    <label className="fld"><span>Bleed</span><select value={bleed} onChange={e => { const v = +e.target.value; setBleed(v); if (!v) setMarks(false); }}><option value={0}>None, trim size</option><option value={3}>3 mm all round</option><option value={3.175}>⅛ in all round</option></select></label>
    <label className="tick"><input type="checkbox" checked={useMarks} disabled={fmt === 'png' || bleed === 0} onChange={e => setMarks(e.target.checked)} />Crop marks{fmt === 'png' ? ' (vector files only)' : bleed === 0 ? ' (needs a bleed)' : ''}</label>
    <table className="checks"><caption>On paper</caption><tbody><tr><th scope="row">File size</th><td>{dim}</td></tr>{fmt === 'png' && <tr><th scope="row">Pixels</th><td>{plan.width.toLocaleString('en-US')} × {plan.height.toLocaleString('en-US')}</td></tr>}{chk?.lines.map(l => <tr key={l.id} className={l.ok ? '' : 'bad'} title={l.note}><th scope="row">{l.label}</th><td>{l.value}{!l.ok && <small>{l.note}</small>}</td></tr>)}</tbody></table>
    {fmt === 'png' && !plan.ok && <p className="msg bad">{plan.reason}</p>}
    <button className="btn wide" disabled={!scene || st.busy || (fmt === 'png' && !plan.ok)} onClick={() => void run()}>{st.busy ? st.text : `Save the ${fmt.toUpperCase()}`}</button>{st.busy && fmt === 'png' && <button className="link" onClick={() => abort.current?.abort()}>Stop</button>}
    <p className={`fine ${st.bad ? 'bad' : ''}`} role="status">{st.busy ? '' : st.text}</p><p className="fine">The small map credit is part of the drawing. The licence for the street data requires it, so please leave it on.</p></section>;
}
