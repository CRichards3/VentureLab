import { useEffect, useId, useRef, type ReactNode } from 'react';
export const Mark = ({ size = 28 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="7" fill="#FFC91F" /><path d="M15 12h6v40h-6zM25 18.5h6v27h-6zM35 25h6v14h-6zM45 30h6v4h-6z" fill="#17181B" /></svg>;
export function Field({ label, value, on, hint, ph, area, max, type }: { label: string; value: string; on: (v: string) => void; hint?: string; ph?: string; area?: number; max?: number; type?: string }) {
  const id = useId(), n = value.length, over = max && n > max; return <div className="field"><label htmlFor={id}>{label}</label>{area ? <textarea id={id} rows={area} value={value} placeholder={ph} onChange={(e) => on(e.target.value)} aria-describedby={hint || over ? id + 'h' : undefined} /> : <input id={id} type={type ?? 'text'} value={value} placeholder={ph} onChange={(e) => on(e.target.value)} aria-describedby={hint || over ? id + 'h' : undefined} />}{over ? <p id={id + 'h'} className="hint warn">Long for a moving ad ({n} characters). It will be set small or shortened.</p> : hint ? <p id={id + 'h'} className="hint">{hint}</p> : null}</div>;
}
export const Section = ({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) => <section className="sec"><header><h2>{title}</h2>{aside}</header>{children}</section>;
export function Dialog({ title, onClose, children, wide, locked }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; locked?: boolean }) {
  const r = useRef<HTMLDialogElement>(null), id = useId(); useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  return <dialog ref={r} className={wide ? 'dlg wide' : 'dlg'} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); if (!locked) onClose(); }}><header><h2 id={id}>{title}</h2><button className="icon" onClick={onClose} disabled={locked} aria-label="Close">✕</button></header>{children}</dialog>;
}
export function Seg<X extends string | number>({ label, value, options, on }: { label: string; value: X; options: { v: X; t: ReactNode; a?: string }[]; on: (v: X) => void }) {
  const n = useId(); return <fieldset className="segwrap"><legend>{label}</legend><div className="seg">{options.map((o) => <label key={String(o.v)} className={o.v === value ? 'on' : ''}><input type="radio" name={n} checked={o.v === value} onChange={() => on(o.v)} aria-label={o.a} /><span>{o.t}</span></label>)}</div></fieldset>;
}
export function save(blob: Blob, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export const read = (f: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(f); });
