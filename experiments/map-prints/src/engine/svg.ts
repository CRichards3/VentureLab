import { OVERDRAW, type Path, type Scene, type SceneNode } from './scene';
import { pageBoxes } from './units';
import { cropMarks } from './marks';
const n = (v: number) => { const s = v.toFixed(3).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function pathD(p: Path) {
  const out: string[] = []; let i = 0; const q = p.xy;
  for (const o of p.ops) {
    if (o === 0) { out.push(`M${n(q[i])} ${n(q[i + 1])}`); i += 2; }
    else if (o === 1) { out.push(`L${n(q[i])} ${n(q[i + 1])}`); i += 2; }
    else if (o === 2) { out.push(`C${n(q[i])} ${n(q[i + 1])} ${n(q[i + 2])} ${n(q[i + 3])} ${n(q[i + 4])} ${n(q[i + 5])}`); i += 6; }
    else out.push('Z');
  }
  return out.join('');
}
/** Real-size SVG: width/height in mm, one user unit = 1 mm. All text is already outlines. */
export function toSvg(scene: Scene, opt: { bleed?: number; marks?: boolean } = {}) {
  const box = pageBoxes(scene.w, scene.h, opt.bleed ?? 0, opt.marks ?? false); const o = box.offset; const out: string[] = []; let ids = 0; const defs: string[] = [];
  const draw = (nodes: SceneNode[]) => {
    for (const d of nodes) {
      if (d.k === 'group') {
        if (d.clip) { const id = `c${ids++}`; defs.push(`<clipPath id="${id}"><path d="${pathD(d.clip)}"/></clipPath>`); out.push(`<g clip-path="url(#${id})">`); } else out.push('<g>');
        draw(d.children); out.push('</g>'); continue;
      }
      if (d.path.empty) continue;
      const a = [`fill="${d.fill ?? 'none'}"`]; if (d.fill && d.evenodd) a.push('fill-rule="evenodd"');
      if (d.stroke) { a.push(`stroke="${d.stroke}" stroke-width="${n(d.w ?? 0.2)}" stroke-linecap="${d.cap ?? 'round'}" stroke-linejoin="round"`); if (d.dash) a.push(`stroke-dasharray="${d.dash.map(n).join(' ')}"`); }
      if (d.text) a.push(`aria-label="${esc(d.text)}"`);
      out.push(`<path ${a.join(' ')} d="${pathD(d.path)}"/>`);
    }
  };
  draw(scene.nodes);
  const b = box.bleed; const W = box.media.w, H = box.media.h;
  const marks = box.marks ? `<path fill="none" stroke="#000" stroke-width="0.09" d="${pathD(cropMarks(scene.w, scene.h, b))}"/>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n(W)}mm" height="${n(H)}mm" viewBox="${n(-o)} ${n(-o)} ${n(W)} ${n(H)}">\n<title>${esc(scene.title)}</title>\n<desc>${esc(scene.credits.join(' · '))}</desc>\n<defs><clipPath id="page"><path d="M${n(-b)} ${n(-b)}H${n(scene.w + b)}V${n(scene.h + b)}H${n(-b)}Z"/></clipPath>${defs.join('')}</defs>\n${box.marks ? `<path fill="#fff" d="M${n(-o)} ${n(-o)}h${n(W)}v${n(H)}h${n(-W)}Z"/>` : ''}<g clip-path="url(#page)"><path fill="${scene.background}" d="M${-OVERDRAW} ${-OVERDRAW}H${n(scene.w + OVERDRAW)}V${n(scene.h + OVERDRAW)}H${-OVERDRAW}Z"/>\n${out.join('\n')}\n</g>${marks}\n</svg>\n`;
}
