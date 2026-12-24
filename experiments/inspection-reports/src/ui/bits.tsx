import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Condition, PhotoMeta } from '../core/types';
import { CONDITION_LABEL, SCOPE_NOTE } from '../core/labels';
import { useStore, usePhotoUrl } from './store';

export function Mark({ c, size = 14 }: { c: Condition; size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
      <rect x="1" y="1" width="12" height="12" fill={c === 'damaged' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeDasharray={c === 'not_checked' ? '2.4 2' : undefined} />
      {c === 'marked' && <path d="M1 13h12V1z" fill="currentColor" />}
      {c === 'missing' && <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" />}
    </svg>
  );
}
export const State = ({ c }: { c: Condition }) => <span className="state"><Mark c={c} />{CONDITION_LABEL[c]}</span>;

export function SaveStatus() {
  const s = useStore();
  if (s.save === 'error') return null;
  return <span className="save" role="status">{s.save === 'saving' ? 'Saving…' : 'Saved on this device'}</span>;
}

export function Shell({ title, back, backLabel, children, bar, wide }: { title: string; back?: string; backLabel?: string; children: ReactNode; bar?: ReactNode; wide?: boolean }) {
  const s = useStore(), h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { document.title = `${title} | Asfound`; window.scrollTo(0, 0); h.current?.focus({ preventScroll: true }); }, [title]);
  return (
    <div className={`app${bar ? ' has-bar' : ''}`}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <header className="top"><div className="top-in">
        {back ? <a className="back" href={`#${back}`}><svg width="12" height="18" viewBox="0 0 12 18" aria-hidden="true"><path d="M10 2L3 9l7 7" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>{backLabel}</a> : <a className="brand" href="#/">Asfound</a>}
        <SaveStatus />
      </div></header>
      {s.save === 'error' && <div className="alert" role="alert"><b>The last change was not saved.</b> {s.saveError}</div>}
      <main id="main" tabIndex={-1} className={wide ? 'wide' : ''}><h1 ref={h} tabIndex={-1}>{title}</h1>{children}</main>
      {bar && <div className="bar"><div className="bar-in">{bar}</div></div>}
    </div>
  );
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={r} aria-labelledby={id} className={wide ? 'wide' : ''} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === r.current) onClose(); }}>
      <div className="dlg"><div className="dlg-head"><h2 id={id}>{title}</h2><button type="button" className="x" onClick={onClose} aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2.2" /></svg></button></div>{children}</div>
    </dialog>
  );
}

export function Confirm({ title, children, action, onYes, onClose }: { title: string; children: ReactNode; action: string; onYes: () => Promise<void> | void; onClose: () => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  return (
    <Dialog title={title} onClose={onClose}>{children}{err && <p className="err" role="alert">{err}</p>}
      <div className="row end"><button type="button" onClick={onClose}>Cancel</button><button type="button" className="strong" disabled={busy} onClick={async () => { setBusy(true); try { await onYes(); onClose(); } catch (e) { setErr((e as Error).message); setBusy(false); } }}>{busy ? 'Working…' : action}</button></div>
    </Dialog>
  );
}

export function Photo({ p, alt, className }: { p?: PhotoMeta; alt: string; className?: string }) {
  const u = usePhotoUrl(p);
  if (u === null) return <span className={`ph gone ${className ?? ''}`}>Photo file not found</span>;
  return u ? <img className={`ph ${className ?? ''}`} src={u} alt={alt} width={p!.width} height={p!.height} decoding="async" /> : <span className={`ph wait ${className ?? ''}`} role="img" aria-label={`${alt}, loading`} />;
}
export const Scope = () => <p className="scope">{SCOPE_NOTE}</p>;
export function Bar({ value, total, label }: { value: number; total: number; label: string }) {
  return <div className="meter"><div className="meter-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}><span style={{ width: `${total ? (value / total) * 100 : 0}%` }} /></div><span>{label}</span></div>;
}
