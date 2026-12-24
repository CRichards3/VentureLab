import { useId, type ReactNode } from 'react';
export function download(name: string, text: string, type: string) {
  const u = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
export function Field({ id, label, hint, value, onChange, area, type = 'text', wide, ...rest }: { id?: string; label: string; hint?: string; value: string; onChange: (v: string) => void; area?: boolean; type?: string; wide?: boolean; inputMode?: 'numeric' | 'tel' | 'email'; placeholder?: string; rows?: number }) {
  const g = useId(); const i = id ?? g;
  return <div className={`field ${wide || area ? 'wide' : ''}`}><label htmlFor={i}>{label}</label>{hint && <small id={`${i}h`}>{hint}</small>}
    {area ? <textarea id={i} value={value} rows={rest.rows ?? 2} aria-describedby={hint ? `${i}h` : undefined} onChange={e => onChange(e.target.value)} /> : <input id={i} type={type} value={value} aria-describedby={hint ? `${i}h` : undefined} onChange={e => onChange(e.target.value)} {...rest} />}</div>;
}
export function Pick({ id, label, value, onChange, options, hideLabel }: { id?: string; label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hideLabel?: boolean }) {
  const g = useId(); const i = id ?? g;
  return <div className="field"><label htmlFor={i} className={hideLabel ? 'vh' : ''}>{label}</label><select id={i} value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>;
}
export const Note = ({ children, kind = '' }: { children: ReactNode; kind?: '' | 'bad' | 'hi' }) => <div className={`note ${kind}`}>{children}</div>;
export const today = () => new Date().toISOString().slice(0, 10);
