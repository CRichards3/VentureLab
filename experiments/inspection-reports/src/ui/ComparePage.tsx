import { useMemo, useState } from 'react';
import type { Inspection, PhotoMeta, Property } from '../core/types';
import { diffInspections, type ChangeKind, type ItemDiff } from '../core/diff';
import { itemStatements, summaryStatements } from '../core/statements';
import { fmtStamp, pairLabels } from '../core/format';
import { TYPE_LABEL } from '../core/labels';
import { Photo, Scope, Shell } from './bits';
import { PhotoDialog } from './RoomPage';
import { PdfDialog } from './PdfDialog';

const HEAD: Record<ChangeKind, string> = { changed: 'Different recorded condition', note_differs: 'Same condition, different note', one_side: 'Cannot be compared', view: 'Whole room views', same: 'Same on both dates' };

export function ComparePage({ a, b, property }: { a: Inspection; b: Inspection; property: Property }) {
  const d = useMemo(() => diffInspections(a, b), [a, b]), [la, lb] = pairLabels(d.before, d.after), [pdf, setPdf] = useState(false), [view, setView] = useState<{ p: PhotoMeta; t: string } | null>(null), [open, setOpen] = useState(false);
  const group = (k: ChangeKind) => d.items.filter((i) => i.kind === k);
  const side = (i: ItemDiff, p: PhotoMeta | undefined, l: string) => <figure><figcaption>{l}</figcaption>{p ? <button type="button" onClick={() => setView({ p, t: `${i.itemName}, ${l}` })} aria-label={`Open ${i.itemName}, ${l}`}><Photo p={p} alt={`${i.itemName} on ${l}`} /></button> : <span className="nophoto">No photo on {l}</span>}{p && <span className="stamp">{fmtStamp(p.added)}</span>}</figure>;
  const block = (i: ItemDiff) => <article className={`cmp ${i.kind}`} key={`${i.roomKey}/${i.itemKey}`}><h3><span>{i.roomName}: {i.itemName}</span></h3>{itemStatements(i, la, lb).map((t) => <p key={t}>{t}</p>)}{i.pairs.map((p) => <div className="pair" key={(p.before ?? p.after)!.id}>{side(i, p.before, la)}{side(i, p.after, lb)}</div>)}{!i.pairs.length && i.kind === 'changed' && <p className="dim">No photos on either date.</p>}</article>;
  const same = group('same');
  return (
    <Shell wide title="Comparison" back={`/app/p/${property.id}`} backLabel={property.unit || property.address} bar={<button type="button" className="primary" onClick={() => setPdf(true)}>Make comparison PDF</button>}>
      <p className="lead">{TYPE_LABEL[d.before.type]} {la} and {TYPE_LABEL[d.after.type].toLowerCase()} {lb}{(!a.locked || !b.locked) && ' (includes a draft)'}</p>
      <div className="summary">{summaryStatements(d).map((t) => <p key={t}>{t}</p>)}</div>
      {(['changed', 'note_differs', 'one_side', 'view'] as ChangeKind[]).map((k) => group(k).length > 0 && <section key={k}><h2>{HEAD[k]} ({group(k).length})</h2>{group(k).map(block)}</section>)}
      {same.length > 0 && <section><h2>{HEAD.same} ({same.length})</h2><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide these items' : 'Show these items'}</button>{open && same.map(block)}</section>}
      <Scope />
      {pdf && <PdfDialog property={property} list={[d.before, d.after]} onClose={() => setPdf(false)} />}
      {view && <PhotoDialog p={view.p} title={view.t} onClose={() => setView(null)} />}
    </Shell>
  );
}
