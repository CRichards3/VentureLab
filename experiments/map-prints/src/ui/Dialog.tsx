import { useEffect, useRef, type ReactNode } from 'react';
export function Dialog({ title, close, children, wide }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current!, from = document.activeElement as HTMLElement | null; if (!d.open) d.showModal(); return () => { d.close(); from?.focus(); }; }, []);
  return <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === ref.current) close(); }}><div className="dlg"><header><h2>{title}</h2><button className="plainbtn" onClick={close}>Close</button></header>{children}</div></dialog>;
}
