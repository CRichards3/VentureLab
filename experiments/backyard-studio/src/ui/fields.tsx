import { useEffect, useId, useState, type ReactNode } from 'react';
import { ftIn, parseFeet } from '../engine/format';

interface Base { label: ReactNode; hint?: string; hideLabel?: boolean; className?: string }
function useDraft(shown: string) {
  const [text, setText] = useState(shown), [focus, setFocus] = useState(false);
  useEffect(() => { if (!focus) setText(shown); }, [shown, focus]);
  return { text, setText, setFocus };
}
/** Accepts 14, 14.5, 14'6" and shows it back as feet and inches. */
export function Feet({ label, value, onChange, min = 0, max = 300, hint, hideLabel, className = '' }: Base & { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const id = useId(), d = useDraft(ftIn(value)), [err, setErr] = useState('');
  const commit = () => {
    d.setFocus(false);
    const v = parseFeet(d.text);
    if (v === null) { setErr(`Try 14 or 14'6"`); return; }
    if (v < min || v > max) { setErr(`Between ${ftIn(min)} and ${ftIn(max)}`); return; }
    setErr(''); if (Math.abs(v - value) > 1e-4) onChange(v); d.setText(ftIn(v));
  };
  return <div className={`field ${className}`}><label htmlFor={id} className={hideLabel ? 'sr' : ''}>{label}</label>
    <input id={id} className="mono" inputMode="text" autoComplete="off" value={d.text} aria-invalid={!!err} aria-describedby={err || hint ? id + 'h' : undefined}
      onFocus={(e) => { d.setFocus(true); e.target.select(); }} onChange={(e) => { d.setText(e.target.value); setErr(''); }} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { commit(); } }} />
    {(err || hint) && <small id={id + 'h'} className={err ? 'err' : ''}>{err || hint}</small>}</div>;
}
export function Num({ label, value, onChange, min = 0, max = 1e7, hint, hideLabel, prefix, suffix, blank, className = '', placeholder }: Base & { value: number | null; onChange: (v: number | null) => void; min?: number; max?: number; prefix?: string; suffix?: string; blank?: boolean; placeholder?: string }) {
  const id = useId(), d = useDraft(value === null ? '' : prefix ? value.toLocaleString('en-US') : String(value)), [err, setErr] = useState('');
  const commit = () => {
    d.setFocus(false);
    const t = d.text.replace(/[$,\s]/g, '');
    if (!t) { if (blank) { setErr(''); if (value !== null) onChange(null); } else setErr('Enter a number'); return; }
    const v = Number(t);
    if (!Number.isFinite(v)) { setErr('Enter a number'); return; }
    if (v < min || v > max) { setErr(`Between ${min} and ${max.toLocaleString('en-US')}`); return; }
    setErr(''); if (v !== value) onChange(v);
  };
  return <div className={`field ${className}`}><label htmlFor={id} className={hideLabel ? 'sr' : ''}>{label}</label>
    <span className={`affix ${prefix ? 'pre' : ''} ${suffix ? 'suf' : ''}`}>{prefix && <i>{prefix}</i>}<input id={id} className="mono" inputMode="decimal" autoComplete="off" placeholder={placeholder} value={d.text} aria-invalid={!!err} aria-describedby={err || hint ? id + 'h' : undefined}
      onFocus={(e) => { d.setFocus(true); e.target.select(); }} onChange={(e) => { d.setText(e.target.value); setErr(''); }} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />{suffix && <i>{suffix}</i>}</span>
    {(err || hint) && <small id={id + 'h'} className={err ? 'err' : ''}>{err || hint}</small>}</div>;
}
export function Text({ label, value, onChange, hint, hideLabel, area, placeholder, className = '' }: Base & { value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  const id = useId();
  return <div className={`field ${className}`}><label htmlFor={id} className={hideLabel ? 'sr' : ''}>{label}</label>
    {area ? <textarea id={id} rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input id={id} value={value} placeholder={placeholder} autoComplete="off" onChange={(e) => onChange(e.target.value)} />}
    {hint && <small>{hint}</small>}</div>;
}
export function Select<T extends string>({ label, value, onChange, options, hint, hideLabel, className = '' }: Base & { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  const id = useId();
  return <div className={`field ${className}`}><label htmlFor={id} className={hideLabel ? 'sr' : ''}>{label}</label>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    {hint && <small>{hint}</small>}</div>;
}
export function Check({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label>;
}
