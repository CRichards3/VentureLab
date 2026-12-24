import { useEffect, useRef, useState } from 'react';
import { cutout, encode, shrink } from '../engine/cutout';
import { plainBackdrop } from '../engine/matte';
import { c2d } from '../engine/photo';
import type { Photo, PhotoRole } from '../engine/types';
import { act, state, uid, useStore } from './store';
import { Dialog, Section, read } from './bits';
import { Brush } from './Brush';
const ROLES: { v: PhotoRole; t: string; h: string }[] = [{ v: 'hero', t: 'Main photo', h: 'Opens and closes the ad' }, { v: 'angle', t: 'Another angle', h: 'Shown cut out' }, { v: 'variant', t: 'Colour or version', h: 'Label it, for example “Rust”' }, { v: 'detail', t: 'Close-up', h: 'Shown large. Its label is the caption' }, { v: 'lifestyle', t: 'In use', h: 'Shown whole, with its background' }];
interface Job { id: string; name: string; error?: string }
let warnings: Record<string, string[]> = {};
export async function addFiles(files: File[], job: (f: (j: Job[]) => Job[]) => void) {
  const list = files.filter((f) => f.type.startsWith('image/') || /\.(heic|heif|png|jpe?g|webp|avif)$/i.test(f.name)).map((f) => ({ f, id: uid() })); job((j) => [...j.filter((x) => !x.error), ...list.map((x) => ({ id: x.id, name: x.f.name }))]);
  for (const { f, id } of list) {
    const fail = (error: string) => job((j) => j.map((x) => (x.id === id ? { ...x, error } : x)));
    try {
      if (f.size > 60e6) throw new Error('This file is over 60 MB.'); const raw = await read(f); let small: HTMLCanvasElement; try { small = await shrink(raw); } catch { throw new Error(/\.hei[cf]$/i.test(f.name) ? 'This browser cannot open HEIC. Export it from Photos as JPEG, or use Safari.' : 'This file could not be opened as a picture.'); }
      const w = small.width, h = small.height, plain = !!plainBackdrop({ data: c2d(small, true).getImageData(0, 0, w, h).data, w, h }), first = !state().p.photos.length, name = f.name.replace(/\.\w+$/, '');
      if (!first && !plain) { const src = encode(small, 0.9); act.photos([...state().p.photos, { id, name, src, original: src, cutout: false, role: 'lifestyle' }]); }
      else { const r = await cutout(raw); warnings = { ...warnings, [id]: [...r.warnings, ...(Math.max(r.w, r.h) < 900 ? ['Small photo (' + r.w + ' × ' + r.h + '). It may look soft. 1500 px or more is best.'] : [])] }; act.photos([...state().p.photos, { id, name, src: r.src, original: r.original, cutout: r.method !== 'none', role: state().p.photos.length ? 'angle' : 'hero' }]); }
      job((j) => j.filter((x) => x.id !== id));
    } catch (e) { fail((e as Error).message); }
  }
}
/** Photos from a customer's brief file. They wait here until the Photos step shows, then go through the same steps as any upload. */
let inbox: File[] = []; export const queue = (f: File[]) => { inbox = f; };
export function Photos() {
  const p = useStore((s) => s.p), [jobs, setJobs] = useState<Job[]>([]), [over, setOver] = useState(false), [edit, setEdit] = useState<string | null>(null), [cmp, setCmp] = useState<string | null>(null), [focal, setFocal] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null), [model, setModel] = useState<string | null | undefined>(undefined), inp = useRef<HTMLInputElement>(null);
  useEffect(() => { const l = inbox; inbox = []; if (l.length) addFiles(l, setJobs); }, []);
  useEffect(() => { fetch('/api/model').then((r) => r.json()).then((j) => setModel(j.model ? j.label : null)).catch(() => setModel(null)); }, []);
  useEffect(() => { const f = (e: ClipboardEvent) => { const l = [...(e.clipboardData?.files ?? [])]; if (l.length) addFiles(l, setJobs); }; addEventListener('paste', f); return () => removeEventListener('paste', f); }, []);
  const toggle = async (x: Photo) => { if (x.cutout) { if (x.original) act.photo(x.id, { cutout: false, src: x.original, role: x.role === 'hero' ? 'hero' : 'lifestyle' }); return; } setBusy(x.id); try { const r = await cutout(x.original ?? x.src); warnings = { ...warnings, [x.id]: r.warnings }; if (r.method === 'none') return; act.photo(x.id, { cutout: true, src: r.src, original: r.original, role: x.role === 'hero' ? 'hero' : 'angle' }); } catch (e) { warnings = { ...warnings, [x.id]: [(e as Error).message] }; } finally { setBusy(null); } };
  const move = (i: number, d: number) => { const l = [...p.photos], [x] = l.splice(i, 1); l.splice(i + d, 0, x); act.photos(l); }, E = p.photos.find((x) => x.id === edit), C = p.photos.find((x) => x.id === cmp), F = p.photos.find((x) => x.id === focal);
  return <>
    <Section title="Photos">
      <div className={over ? 'drop over' : 'drop'} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); addFiles([...e.dataTransfer.files], setJobs); }}>
        <button className="btn main" onClick={() => inp.current!.click()}>Add photos</button><p>or drop or paste them here. Ordinary shop photos are fine. The background is removed for you.</p><input ref={inp} id="files" type="file" multiple accept="image/*,.heic,.heif" className="sr" tabIndex={-1} aria-label="Choose photos" onChange={(e) => { addFiles([...e.target.files!], setJobs); e.target.value = ''; }} />
      </div>
      {model === null && <p className="hint warn">No cutout model is installed, so only photos on a plain background can be cut out. To add it, run <code>npm run setup</code> in the studio folder.</p>}
      <div aria-live="polite">{jobs.map((j) => <p key={j.id} className={j.error ? 'job bad' : 'job'}>{!j.error && <i className="spin" />}{j.name}: {j.error ?? 'opening and cutting out'}{j.error && <button className="link" onClick={() => setJobs((l) => l.filter((x) => x.id !== j.id))}>Dismiss</button>}</p>)}</div>
    </Section>
    {p.photos.map((x, i) => <article className="ph" key={x.id} aria-label={'Photo ' + (i + 1)}>
      <button className={x.cutout ? 'thumb cut' : 'thumb'} onClick={() => setCmp(x.id)} aria-label={'Look closely at photo ' + (i + 1)}><img src={x.src} alt="" />{busy === x.id && <i className="spin" />}</button>
      <div>
        <div className="row"><select aria-label={'Use of photo ' + (i + 1)} value={x.role} onChange={(e) => act.photo(x.id, { role: e.target.value as PhotoRole })}>{ROLES.map((r) => <option key={r.v} value={r.v}>{r.t}</option>)}</select><button className="icon" aria-label={'Move photo ' + (i + 1) + ' up'} disabled={!i} onClick={() => move(i, -1)}>↑</button><button className="icon" aria-label={'Move photo ' + (i + 1) + ' down'} disabled={i === p.photos.length - 1} onClick={() => move(i, 1)}>↓</button><button className="icon" aria-label={'Remove photo ' + (i + 1)} onClick={() => act.photos(p.photos.filter((q) => q.id !== x.id))}>✕</button></div>
        {x.role === 'hero' || x.role === 'angle' ? <p className="hint">{ROLES.find((r) => r.v === x.role)!.h}</p> : <input aria-label={'Label for photo ' + (i + 1)} placeholder={x.role === 'variant' ? 'Colour name' : 'Caption on screen'} value={x.label ?? ''} onChange={(e) => act.photo(x.id, { label: e.target.value }, 'label' + x.id)} />}
        <div className="links">{x.cutout && <button className="link" onClick={() => setEdit(x.id)}>Fix cutout</button>}{(x.original || !x.cutout) && <button className="link" disabled={busy === x.id} onClick={() => toggle(x)}>{x.cutout ? 'Keep background' : 'Remove background'}</button>}{!x.cutout && <button className="link" onClick={() => setFocal(x.id)}>Set focus</button>}</div>
        {(warnings[x.id] ?? []).map((w) => <p className="hint warn" key={w}>{w}</p>)}
      </div></article>)}
    {!p.photos.length && !jobs.length && <Section title="What works well"><ul className="tips"><li>One clear photo of the whole product. Two or three angles make a better ad.</li><li>A white or plain background is easiest, but not required.</li><li>1500 px or larger. Nothing in front of the product.</li><li>One close-up and one photo of it in use, if you have them.</li></ul></Section>}
    {E && <Brush photo={E} onClose={() => setEdit(null)} />}
    {C && <Dialog title={C.name || 'Photo'} onClose={() => setCmp(null)} wide><div className="cmp">{C.original && C.original !== C.src && <figure><img src={C.original} alt="The photo as uploaded" /><figcaption>Your photo</figcaption></figure>}<figure><img className={C.cutout ? 'cut' : ''} src={C.src} alt="The photo as used in the ad" /><figcaption>{C.cutout ? 'Cut out for the ad' : 'Used whole'}</figcaption></figure></div></Dialog>}
    {F && <Dialog title="Set focus" onClose={() => setFocal(null)}><p>Click the part that must stay in frame when the photo is cropped.</p><Spot src={F.src} at={F.focal} on={(focal) => act.photo(F.id, { focal }, 'focal')} /><footer><button className="btn main" onClick={() => setFocal(null)}>Done</button></footer></Dialog>}
  </>;
}
/** Click, or use the arrow keys, to place one point on a picture. */
export function Spot({ src, at, on }: { src: string; at?: { x: number; y: number }; on: (p: { x: number; y: number }) => void }) {
  const c = (v: number) => Math.min(1, Math.max(0, +v.toFixed(3)));
  return <div className="spotwrap"><div className="spot" role="application" tabIndex={0} aria-label={'Place the point. Arrow keys move it.' + (at ? ` Now at ${Math.round(at.x * 100)}% across, ${Math.round(at.y * 100)}% down.` : '')} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); on({ x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height) }); }} onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const a = at ?? { x: 0.5, y: 0.5 }; on({ x: c(a.x + d[0] * 0.02), y: c(a.y + d[1] * 0.02) }); }}><img src={src} alt="" draggable={false} />{at && <i style={{ left: at.x * 100 + '%', top: at.y * 100 + '%' }} />}</div></div>;
}
/** True when the point lands on a see-through part of the cut-out, so a pointer would point at nothing. */
export function useOff(src?: string, at?: { x: number; y: number }) {
  const [off, set] = useState(false);
  useEffect(() => { if (!src || !at) { set(false); return; } let on = true; const im = new Image(); im.onload = () => { const k = Math.min(1, 700 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, c.width, c.height); const a = x.getImageData(Math.min(c.width - 1, Math.floor(at.x * c.width)), Math.min(c.height - 1, Math.floor(at.y * c.height)), 1, 1).data[3]; if (on) set(a < 128); }; im.src = src; return () => { on = false; }; }, [src, at?.x, at?.y]);
  return off;
}
