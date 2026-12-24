import { useEffect, useId, useState, type ReactNode } from 'react';
import { fmtFt, parseFeet, round } from '../engine/units';

export function Field({ label, hint, error, children, wide }: { label: string; hint?: string; error?: string | null; wide?: boolean; children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode }) {
  const id = useId(), d = error || hint ? id + 'd' : undefined;
  return <div className={'field' + (wide ? ' wide' : '')}><label htmlFor={id}>{label}</label>{children({ id, ...(d ? { 'aria-describedby': d } : {}), ...(error ? { 'aria-invalid': true as const } : {}) })}{(error || hint) && <p id={d} className={error ? 'err' : 'hint'}>{error || hint}</p>}</div>;
}
export function TextField({ label, value, onChange, hint, type = 'text', rows, wide, autoComplete }: { label: string; value: string; onChange: (v: string) => void; hint?: string; type?: string; rows?: number; wide?: boolean; autoComplete?: string }) {
  return <Field label={label} {...(hint ? { hint } : {})} {...(wide ? { wide } : {})}>{p => rows ? <textarea {...p} rows={rows} value={value} onChange={e => onChange(e.target.value)} /> : <input {...p} type={type} value={value} autoComplete={autoComplete ?? 'off'} onChange={e => onChange(e.target.value)} />}</Field>;
}
/** Keeps what you typed while you type, commits as soon as it reads as a number, tidies up on blur. */
function useDraft<T>(value: T, show: (v: T) => string, read: (s: string) => T | null, onChange: (v: T) => void) {
  const [draft, setDraft] = useState<string | null>(null), shown = draft ?? show(value);
  useEffect(() => { setDraft(d => (d !== null && read(d) !== value ? (document.activeElement?.hasAttribute('data-draft') ? d : null) : d)); }, [value]); // eslint-disable-line
  const bad = draft !== null && read(draft) === null;
  return { bad, input: { 'data-draft': '', value: shown, onChange: (e: { target: { value: string } }) => { setDraft(e.target.value); const v = read(e.target.value); if (v !== null) onChange(v); }, onBlur: () => setDraft(d => (d !== null && read(d) === null ? d : null)) } };
}
export function NumField({ label, value, onChange, min = 0, max = 1e6, unit, hint, dp = 3, bare, pre, fixed }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; unit?: string; hint?: string; dp?: number; bare?: boolean; pre?: string; fixed?: boolean }) {
  const read = (s: string) => { const t = s.replace(/[$,%\s]/g, ''); if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null; const v = parseFloat(t); return v < min || v > max ? null : v; };
  const { bad, input } = useDraft(value, v => (fixed ? v.toFixed(dp) : String(round(v, dp))), read, onChange), err = bad ? `Type a number from ${min.toLocaleString()} to ${max.toLocaleString()}.` : null;
  if (bare) return <span className={'num bare' + (bad ? ' bad' : '')}>{pre && <span className="unit pre">{pre}</span>}<input aria-label={label} inputMode="decimal" {...input} aria-invalid={bad || undefined} title={err ?? undefined} />{unit && <span className="unit">{unit}</span>}</span>;
  return <Field label={label} error={err} {...(hint ? { hint } : {})}>{p => <span className="num">{pre && <span className="unit pre">{pre}</span>}<input {...p} inputMode="decimal" {...input} />{unit && <span className="unit">{unit}</span>}</span>}</Field>;
}
export const MoneyField = ({ cents, onChange, ...p }: { label: string; cents: number; onChange: (c: number) => void; hint?: string; bare?: boolean; unit?: string }) => <NumField {...p} value={cents / 100} dp={2} onChange={v => onChange(Math.round(v * 100))} pre="$" fixed />;
export function FeetField({ label, value, onChange, hint, min = 0, bare }: { label: string; value: number; onChange: (v: number) => void; hint?: string; min?: number; bare?: boolean }) {
  const read = (s: string) => { const v = parseFeet(s); return v === null || v < min || v > 5000 ? null : v; };
  const { bad, input } = useDraft(value, v => fmtFt(v), read, onChange), err = bad ? `Type a length like 12' 6" or 12.5${min > 0 ? `, at least ${fmtFt(min)}` : ''}.` : null;
  if (bare) return <span className={'num bare' + (bad ? ' bad' : '')}><input aria-label={label} {...input} aria-invalid={bad || undefined} />{err && <span className="err" role="alert">{err}</span>}</span>;
  return <Field label={label} error={err} {...(hint ? { hint } : {})}>{p => <span className="num"><input {...p} {...input} /></span>}</Field>;
}
export function Select<T extends string>({ label, value, options, onChange, hint }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hint?: string }) {
  return <Field label={label} {...(hint ? { hint } : {})}>{p => <select {...p} value={value} onChange={e => onChange(e.target.value as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}</Field>;
}
export function Segmented<T extends string>({ label, value, options, onChange, hideLabel }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; hideLabel?: boolean }) {
  const id = useId();
  return <fieldset className="seg"><legend className={hideLabel ? 'vh' : ''}>{label}</legend><div>{options.map(([v, t]) => <label key={v} className={v === value ? 'on' : ''}><input type="radio" name={id} checked={v === value} onChange={() => onChange(v)} />{t}</label>)}</div></fieldset>;
}
export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => <label className="check"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{label}</span></label>;
