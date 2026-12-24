import type { Prim } from './prims';
import { dAttr } from './prims';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const FONT = { mono: "'Share Tech Mono', ui-monospace, monospace", sans: "'National Park', system-ui, sans-serif", bold: "'National Park', system-ui, sans-serif" };

export function primSvg(p: Prim): string {
  if (p.t === 'path') {
    if (!p.d.length) return '';
    return `<path d="${dAttr(p.d)}" fill="${p.fill ?? 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${p.w ?? 0.1}" stroke-linejoin="round"` : ''}${p.cap ? ` stroke-linecap="${p.cap}"` : ''}${p.dash ? ` stroke-dasharray="${p.dash.join(' ')}"` : ''}${p.op !== undefined ? ` opacity="${p.op}"` : ''}/>`;
  }
  const rot = p.rot ? ` transform="rotate(${p.rot.toFixed(2)} ${p.x.toFixed(3)} ${p.y.toFixed(3)})"` : '';
  const halo = p.halo ? ` stroke="${p.halo}" stroke-width="${p.size * 0.28}" paint-order="stroke" stroke-linejoin="round"` : '';
  return `<text x="${p.x.toFixed(3)}" y="${p.y.toFixed(3)}" font-size="${p.size.toFixed(3)}" font-family="${FONT[p.font].replace(/"/g, "'")}"${p.font === 'bold' ? ' font-weight="700"' : ''} fill="${p.fill}" text-anchor="${p.anchor}"${rot}${halo}>${esc(p.s)}</text>`;
}
export const primsSvg = (ps: Prim[]) => ps.map(primSvg).join('');

export function svgDocument(prims: Prim[], b: { x: number; y: number; w: number; h: number }, bg: string, pxPerFt = 24, fontCss = '', title = 'Yard plan'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" width="${Math.round(b.w * pxPerFt)}" height="${Math.round(b.h * pxPerFt)}" role="img"><title>${esc(title)}</title>${fontCss ? `<style>${fontCss}</style>` : ''}<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${bg}"/>${primsSvg(prims)}</svg>`;
}
