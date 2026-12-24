import { zlibSync } from 'fflate';
import { OVERDRAW, Path, type Scene, type SceneNode } from './scene';
import { hexToRgb } from './color';
import { pageBoxes, PT_PER_MM } from './units';
import { cropMarks } from './marks';

const n = (v: number) => { const s = v.toFixed(3).replace(/\.?0+$/, ''); return s === '-0' || s === '' ? '0' : s; };
const rgb = (h: string) => hexToRgb(h).map(v => n(v)).join(' ');
/** UTF-16BE hex string, so accents survive in the document title */
const pdfText = (s: string) => '<FEFF' + [...s].map(c => { const v = c.codePointAt(0)!; if (v < 0x10000) return v.toString(16).padStart(4, '0'); const u = v - 0x10000; return (0xd800 + (u >> 10)).toString(16) + (0xdc00 + (u & 1023)).toString(16); }).join('').toUpperCase() + '>';

/** Vector PDF 1.4 with MediaBox / BleedBox / TrimBox. Coordinates stay in mm; one matrix scales to points and flips y. */
export function toPdf(scene: Scene, opt: { bleed?: number; marks?: boolean } = {}): Uint8Array {
  const box = pageBoxes(scene.w, scene.h, opt.bleed ?? 0, opt.marks ?? false), o = box.offset, k = PT_PER_MM;
  const W = box.media.w * k, H = box.media.h * k; const c: string[] = [];
  const emit = (p: Path) => {
    let i = 0; const q = p.xy; const parts: string[] = [];
    for (const op of p.ops) {
      if (op === 0) { parts.push(`${n(q[i])} ${n(q[i + 1])} m`); i += 2; } else if (op === 1) { parts.push(`${n(q[i])} ${n(q[i + 1])} l`); i += 2; }
      else if (op === 2) { parts.push(`${n(q[i])} ${n(q[i + 1])} ${n(q[i + 2])} ${n(q[i + 3])} ${n(q[i + 4])} ${n(q[i + 5])} c`); i += 6; } else parts.push('h');
    }
    c.push(parts.join('\n'));
  };
  const draw = (nodes: SceneNode[]) => {
    for (const d of nodes) {
      if (d.k === 'group') { c.push('q'); if (d.clip) { emit(d.clip); c.push('W n'); } draw(d.children); c.push('Q'); continue; }
      if (d.path.empty) continue;
      if (d.fill) c.push(`${rgb(d.fill)} rg`);
      if (d.stroke) c.push(`${rgb(d.stroke)} RG ${n(d.w ?? 0.2)} w ${(d.cap ?? 'round') === 'round' ? 1 : 0} J [${(d.dash ?? []).map(n).join(' ')}] 0 d`);
      emit(d.path); c.push(d.fill && d.stroke ? (d.evenodd ? 'B*' : 'B') : d.fill ? (d.evenodd ? 'f*' : 'f') : 'S');
    }
  };
  c.push('q', `${n(k)} 0 0 ${n(-k)} ${n(o * k)} ${n(H - o * k)} cm`.replace(n(k), k.toFixed(6)).replace(n(-k), (-k).toFixed(6)), '1 j');
  const b = box.bleed; c.push('q'); emit(new Path().rect(-b, -b, scene.w + 2 * b, scene.h + 2 * b)); c.push('W n');
  c.push(`${rgb(scene.background)} rg`); emit(new Path().rect(-OVERDRAW, -OVERDRAW, scene.w + 2 * OVERDRAW, scene.h + 2 * OVERDRAW)); c.push('f');
  draw(scene.nodes); c.push('Q');
  if (box.marks) { c.push('0 0 0 RG 0.09 w 0 J [] 0 d'); emit(cropMarks(scene.w, scene.h, b)); c.push('S'); }
  c.push('Q');
  const enc = new TextEncoder(); const stream = zlibSync(enc.encode(c.join('\n')), { level: 6 });
  const bx = (m: number) => { const i = (o - m) * k; return `[${n(i)} ${n(i)} ${n(W - i)} ${n(H - i)}]`; };
  const chunks: Uint8Array[] = []; let len = 0; const offs: number[] = [];
  const put = (d: string | Uint8Array) => { const u = typeof d === 'string' ? Uint8Array.from(d, ch => ch.charCodeAt(0) & 255) : d; chunks.push(u); len += u.length; };
  const obj = (body: () => void) => { offs.push(len); put(`${offs.length} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(() => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(() => put('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(() => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(W)} ${n(H)}] /BleedBox ${bx(b)} /TrimBox ${bx(0)} /Resources << >> /Contents 4 0 R >>`));
  obj(() => { put(`<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n`); put(stream); put('\nendstream'); });
  obj(() => put(`<< /Title ${pdfText(scene.title)} /Subject ${pdfText(scene.credits.join(' · '))} /Producer (Hachure) >>`));
  const xref = len;
  put(`xref\n0 ${offs.length + 1}\n0000000000 65535 f \n${offs.map(v => `${String(v).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let at = 0; for (const u of chunks) { out.set(u, at); at += u.length; } return out;
}
