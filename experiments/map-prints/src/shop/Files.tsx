import { useState } from 'react';
import { toPdf } from '../engine/pdf';
import { toPngBlob } from '../engine/png';
import { byId, designFor, type Choice } from './catalog';
import { draw } from './data';
export function save(b: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
/** The real files for the preview that was approved, made in the browser. */
export function Files({ c, id }: { c: Choice; id: string }) {
  const [say, setSay] = useState(''), [busy, setBusy] = useState(false), p = byId(c.product)!, name = `hachure-${id}-${c.size}in`;
  const run = async (kind: 'pdf' | 'png') => { setBusy(true); setSay('Making the file'); await new Promise(r => setTimeout(r, 40)); try { const s = draw(designFor(c)), b = kind === 'pdf' ? new Blob([toPdf(s, { bleed: 3.175 }) as BlobPart], { type: 'application/pdf' }) : await toPngBlob(s, 300, 0, f => setSay(`Making the image, ${Math.round(f * 100)}%`)); save(b, `${name}.${kind}`); setSay(`Saved ${name}.${kind}, ${(b.size / 1e6).toFixed(1)} MB.`); } catch (e) { setSay(`That did not work: ${(e as Error).message}`); } setBusy(false); };
  return <div className="files"><h2>{p.name}</h2><div><button className="btn" disabled={busy} onClick={() => void run('pdf')}>Save the PDF</button><button className="btn quiet" disabled={busy} onClick={() => void run('png')}>Save the image</button></div><p className="fine" role="status">{say || `${c.size.replace('x', ' × ')} in. The PDF is the one to print.`}</p></div>;
}
