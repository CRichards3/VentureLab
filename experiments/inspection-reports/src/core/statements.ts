import type { Item } from './types';
import type { InspectionDiff, ItemDiff } from './diff';
import { CONDITION_LABEL } from './labels';
import { pairLabels, plural } from './format';

/**
 * Words the tool itself must never produce. They all state or imply who is to blame,
 * what is acceptable use, or what money should move.
 */
export const BANNED = [
  'fault', 'at fault', 'liable', 'liability', 'negligent', 'negligence', 'blame', 'responsible', 'responsibility', 'wear and tear', 'wear & tear',
  'normal wear', 'beyond normal', 'excessive', 'abuse', 'misuse', 'careless', 'deduct', 'deduction', 'deductible', 'deposit', 'withhold', 'charge', 'chargeable',
  'owe', 'owed', 'owes', 'refund', 'compensation', 'penalty', 'cost', 'caused by', 'tenant damage', 'violation', 'breach', 'evidence', 'proof', 'proves',
];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BANNED_RE = new RegExp(`(?<![\\p{L}])(${[...BANNED].sort((a, b) => b.length - a.length).map(esc).join('|')})(?:s|d|ed|ing)?(?![\\p{L}])`, 'giu');

export const findBanned = (text: string): string[] => [...text.matchAll(BANNED_RE)].map((m) => m[1].toLowerCase());

/** Gentle hint shown under a note the user typed. The note itself is never altered. */
export function noteHint(note: string): string | null {
  const hit = findBanned(note)[0];
  return hit ? `"${hit}" reads as a conclusion. A note is harder to argue with when it only says what you can see: what, where, how big.` : null;
}

const quote = (s: string) => `\u201c${s.trim().replace(/\s+/g, ' ')}\u201d`;
const state = (i: Item) => CONDITION_LABEL[i.condition];

/** Plain sentences describing one item across the two visits. */
export function itemStatements(d: ItemDiff, labelA: string, labelB: string): string[] {
  const { before: a, after: b } = d, out: string[] = [];
  if (d.kind === 'view') { /* a picture of the whole room: nothing is stated about it */ } else if (a && b) {
    const na = a.condition === 'not_checked', nb = b.condition === 'not_checked';
    if (na && nb) out.push(`Not checked on ${labelA} or ${labelB}.`);
    else if (na) out.push(`Not checked on ${labelA}. Condition recorded on ${labelB}: ${state(b)}.`);
    else if (nb) out.push(`Condition recorded on ${labelA}: ${state(a)}. Not checked on ${labelB}.`);
    else if (a.condition !== b.condition) out.push(`Condition recorded: ${state(a)} on ${labelA}; ${state(b)} on ${labelB}.`);
    else out.push(`Condition recorded: ${state(a)} on both dates.`);
  } else {
    const only = (a ?? b)!, here = a ? labelA : labelB, other = a ? labelB : labelA;
    out.push(only.condition === 'not_checked' ? `Listed only on ${here}, and not checked.` : `Recorded only on ${here}: ${state(only)}. Not listed on ${other}.`);
  }
  if (a?.note.trim()) out.push(`Note on ${labelA}: ${quote(a.note)}`);
  if (b?.note.trim()) out.push(`Note on ${labelB}: ${quote(b.note)}`);
  return out;
}

export function photoStatement(d: ItemDiff, labelA: string, labelB: string): string {
  const a = d.before?.photos.length ?? 0, b = d.after?.photos.length ?? 0;
  return a || b ? `Photos: ${a} on ${labelA}; ${b} on ${labelB}.` : 'No photos on either date.';
}

export function summaryStatements(d: InspectionDiff): string[] {
  const [la, lb] = pairLabels(d.before, d.after), c = d.counts, n = d.items.length - c.view;
  const comparable = c.changed + c.note_differs + c.same, out: string[] = [];
  out.push(`${plural(comparable, 'item')} of ${n} ${comparable === 1 ? 'was' : 'were'} checked on both ${la} and ${lb}.`);
  out.push(c.changed === 0 ? 'No item has a different recorded condition.' : `${plural(c.changed, 'item')} ${c.changed === 1 ? 'has' : 'have'} a different recorded condition.`);
  if (c.note_differs) out.push(`${plural(c.note_differs, 'item')} ${c.note_differs === 1 ? 'has' : 'have'} the same condition and a different note.`);
  if (c.one_side) out.push(`${plural(c.one_side, 'item')} cannot be compared: not checked, or not listed, on at least one of the dates.`);
  return out;
}
