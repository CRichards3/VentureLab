import { memo, useMemo } from 'react';
import type { Item, Site } from '../engine/types';
import type { Page } from '../pdf/packet';
import { planPrims, sheetBox } from '../draw/sheet';
import { primsSvg } from '../draw/svg';
import { SHEET } from '../draw/palette';

/** Static plan, for comparison and layout choices. */
export const Thumb = memo(function Thumb({ site, items, label, tags = false }: { site: Site; items: Item[]; label: string; tags?: boolean }) {
  const html = useMemo(() => primsSvg(planPrims(site, items, { tags, dims: false })), [site, items, tags]), b = sheetBox(site, 0);
  return <svg className="thumb" viewBox={`${b.x + 1.5} ${b.y + 1.2} ${b.w - 3} ${b.h - 5}`} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />;
});
/** One packet page, drawn from exactly what goes in the PDF. */
export const PageView = memo(function PageView({ page, className = '' }: { page: Page; className?: string }) {
  const html = useMemo(() => primsSvg(page.prims) + page.fields.filter((f) => f.value).map((f) => primsSvg([{ t: 'text', x: f.right ? f.x + f.w - 2 : f.x + 2, y: f.y + f.h / 2 + 3, s: f.value!, size: 9, font: 'mono', fill: '#12332b', anchor: f.right ? 'end' : 'start' }])).join(''), [page]);
  return <svg className={`page ${className}`} style={{ background: '#fff' }} viewBox={`0 0 ${page.w} ${page.h}`} role="img" aria-label={`${page.title} page`} dangerouslySetInnerHTML={{ __html: html }} />;
});
export { SHEET };
