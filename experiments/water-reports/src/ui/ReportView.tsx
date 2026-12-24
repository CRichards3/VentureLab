import { useEffect, useRef } from 'react';
import { REPORT_CSS } from '../engine/reportCss';

const EXTRA = `:host{display:block}.ccr{max-width:none!important}.why{position:absolute;right:0;top:0;z-index:2;font:600 13px/1 Overpass,sans-serif;background:#fff;color:#17191b;border:1.5px solid #17191b;padding:8px 9px 6px;min-height:30px;cursor:pointer;opacity:0;transition:opacity .12s}
.blk:hover>.why,.why:focus-visible{opacity:1}.why:focus-visible,.ccr a:focus-visible{outline:3px solid #17191b;outline-offset:2px;box-shadow:0 0 0 5px #ffd23f}.why:hover{background:#17191b;color:#fff}
@media (hover:none){.why{position:static;opacity:1;display:block;margin:0 0 8px auto;min-height:44px}}
@media (prefers-reduced-motion:reduce){.why{transition:none}}
.summary-only .full,.summary-only .end{display:none}`;

/** The real report markup and CSS, isolated in a shadow root so the preview is what gets exported. */
export function ReportView({ html, onWhy, summaryOnly }: { html: string; onWhy?: (id: string) => void; summaryOnly?: boolean }) {
  const host = useRef<HTMLDivElement>(null); const cb = useRef(onWhy); cb.current = onWhy;
  useEffect(() => {
    const el = host.current!; const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${REPORT_CSS}${EXTRA}</style><div class="${summaryOnly ? 'summary-only' : ''}">${html}</div>`;
    const click = (e: Event) => {
      const t = e.target as HTMLElement; const b = t.closest<HTMLElement>('[data-why]');
      if (b) { cb.current?.(b.dataset.why!); return; }
      const a = t.closest<HTMLAnchorElement>('a[href^="#"]');
      if (a) { e.preventDefault(); root.getElementById(a.getAttribute('href')!.slice(1))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
    };
    root.addEventListener('click', click); return () => root.removeEventListener('click', click);
  }, [html, summaryOnly]);
  return <div ref={host} className="reportview" />;
}
