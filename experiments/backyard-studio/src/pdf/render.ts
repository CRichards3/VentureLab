import { PDFDocument, type PDFFont, type PDFPage, popGraphicsState, pushGraphicsState, moveTo, lineTo, appendBezierCurve, closePath, fill, stroke, fillAndStroke, setFillingColor, setStrokingColor, setLineWidth, setDashPattern, setLineCap, setLineJoin, setGraphicsState, LineCapStyle, LineJoinStyle, rgb, degrees, PDFName } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { Page } from './packet';
import type { Prim } from '../draw/prims';

export interface FontBytes { sans: Uint8Array; bold: Uint8Array; mono: Uint8Array }
const col = (h: string) => { const v = h.length === 4 ? h.slice(1).split('').map((c) => c + c).join('') : h.slice(1); return rgb(parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255); };

/** The same pages shown on screen, written as vector PDF with real text and fillable bid fields. */
export async function renderPdf(pages: Page[], fonts: FontBytes, meta: { title: string }): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(meta.title); doc.setCreator('Backyard Studio'); doc.setProducer('Backyard Studio (pdf-lib)');
  const F: Record<'sans' | 'bold' | 'mono', PDFFont> = {
    sans: await doc.embedFont(fonts.sans, { subset: true }), bold: await doc.embedFont(fonts.bold, { subset: true }), mono: await doc.embedFont(fonts.mono, { subset: true }),
  };
  // form fields need the whole character set, because people type into them later
  const formFont = pages.some((p) => p.fields.length) ? await doc.embedFont(fonts.mono, { subset: false }) : null;
  const form = doc.getForm();
  for (const pg of pages) {
    const page = doc.addPage([pg.w, pg.h]);
    const alpha = new Map<number, PDFName>();
    for (const p of pg.prims) draw(page, p, pg.h, F, (op) => { let k = alpha.get(op); if (!k) { k = page.node.newExtGState('GS', doc.context.obj({ Type: 'ExtGState', ca: op, CA: op })); alpha.set(op, k); } return k; });
    for (const f of pg.fields) {
      const t = form.createTextField(f.name);
      if (f.right) t.setAlignment(2);
      t.addToPage(page, { x: f.x, y: pg.h - f.y - f.h, width: f.w, height: f.h, borderWidth: 0, backgroundColor: undefined, borderColor: undefined, font: formFont!, textColor: rgb(0.07, 0.2, 0.17) });
      t.setFontSize(9);
      if (f.value) t.setText(f.value);
      t.updateAppearances(formFont!);
    }
  }
  return doc.save();
}

function draw(page: PDFPage, p: Prim, H: number, F: Record<'sans' | 'bold' | 'mono', PDFFont>, gs: (op: number) => PDFName) {
  if (p.t === 'text') {
    const font = F[p.font], w = font.widthOfTextAtSize(p.s, p.size), a = ((p.rot ?? 0) * Math.PI) / 180;
    const back = p.anchor === 'middle' ? w / 2 : p.anchor === 'end' ? w : 0;
    page.drawText(p.s, { x: p.x - Math.cos(a) * back, y: H - (p.y - Math.sin(a) * back), size: p.size, font, color: col(p.fill), rotate: degrees(-(p.rot ?? 0)) });
    return;
  }
  if (!p.d.length || (!p.fill && !p.stroke)) return;
  const ops = [pushGraphicsState()];
  if (p.op !== undefined && p.op < 1) ops.push(setGraphicsState(gs(p.op)));
  if (p.fill) ops.push(setFillingColor(col(p.fill)));
  if (p.stroke) ops.push(setStrokingColor(col(p.stroke)), setLineWidth(p.w ?? 0.5), setLineJoin(LineJoinStyle.Round), setLineCap(p.cap === 'round' ? LineCapStyle.Round : LineCapStyle.Butt));
  if (p.dash) ops.push(setDashPattern(p.dash, 0));
  for (const c of p.d) {
    if (c[0] === 'M') ops.push(moveTo(c[1], H - c[2])); else if (c[0] === 'L') ops.push(lineTo(c[1], H - c[2]));
    else if (c[0] === 'C') ops.push(appendBezierCurve(c[1], H - c[2], c[3], H - c[4], c[5], H - c[6])); else ops.push(closePath());
  }
  ops.push(p.fill && p.stroke ? fillAndStroke() : p.fill ? fill() : stroke(), popGraphicsState());
  page.pushOperators(...ops);
}
