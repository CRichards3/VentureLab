import type { Fact, Line, Project, Scene } from './types';
import { compare, quantities, type Qty } from './units';
import { REFS } from './refs';

/**
 * Claim check. Deterministic and deliberately literal: it proves where a line came from, not that it is true or lawful.
 *   traced    every number and risky word is in a linked fact
 *   copy      a recognised call to action, not a claim
 *   confirmed no fact covers it; the seller typed why it is right (void once the wording changes)
 *   unlinked  nothing risky, but no fact says it either
 *   blocked   a number or risky word with nothing behind it
 */
export type LineStatus = 'traced' | 'copy' | 'confirmed' | 'unlinked' | 'blocked';
export type RiskKind = 'number' | 'superlative' | 'comparative' | 'absolute' | 'science' | 'environment' | 'popularity' | 'urgency' | 'free' | 'origin';
export interface Issue { kind: RiskKind; phrase: string; message: string; suggest?: string }
export interface LineCheck { line: Line; sceneId: string; status: LineStatus; issues: Issue[]; notes: string[]; facts: Fact[] }

const NOT_SUPERLATIVE = new Set('test rest west east chest forest honest invest harvest nest guest request interest contest modest digest suggest protest quest crest arrest attest vest zest jest pest latest fest best midwest southwest northwest manifest everest'.split(' '));
const LEX: { kind: RiskKind; re: RegExp; needsSource: boolean }[] = [
  { kind: 'science', needsSource: true, re: /\b(clinical(?:ly)?(?: proven| tested| trial)?|scientifically|proven|doctors?|dermatolog\w*|physicians?|lab[- ]tested|fda|cures?|heals?|treats?|detox\w*|antibacterial|antimicrobial|kills? (?:germs|bacteria)|therapeutic|hypoallergenic|non[- ]?toxic|chemical[- ]free|bpa[- ]free|relieves?|boosts? immunity)\b/gi },
  { kind: 'superlative', needsSource: true, re: /(#\s?1\b|\bno\.? ?1\b|\bnumber one\b|\bbest\b|\bworld'?s\b|\bmost \w+|\bleading\b|\bultimate\b|\bunbeatable\b|\bunrivall?ed\b|\bunmatched\b|\bperfect\b|\baward[- ]winning\b|\btop[- ]rated\b|\bonly (?:one|bottle|lamp|pack|product)\b)/gi },
  { kind: 'comparative', needsSource: true, re: /(\b\w+er than\b|\b(?:more|less|better) \w* ?than\b|\bvs\.?\b|\bversus\b|\bunlike\b|\bbetter\b|\bcompared (?:to|with)\b|\boutperforms?\b|\bcompetitors?\b)/gi },
  { kind: 'absolute', needsSource: false, re: /\b(guaranteed?|never|always|forever|unbreakable|indestructible|leak[- ]?proof|spill[- ]?proof|water[- ]?proof|shatter[- ]?proof|lifetime|for life|completely|totally|zero|all[- ]day|all[- ]night|no matter what|every time)\b/gi },
  { kind: 'environment', needsSource: true, re: /\b(eco(?:[- ]friendly)?|sustainabl[ey]|biodegradable|compostable|recycl(?:able|ed)|carbon[- ]neutral|climate[- ]\w+|planet[- ]friendly|environmentally|natural|organic|plastic[- ]free|green (?:choice|product))\b/gi },
  { kind: 'popularity', needsSource: true, re: /\b(best[- ]?sell(?:er|ing)|customers? (?:love|favou?rite)|loved by|trusted by|thousands of|millions of|5[- ]star|five[- ]star|viral|as seen (?:on|in)|everyone'?s)\b/gi },
  { kind: 'urgency', needsSource: false, re: /\b(limited time|today only|last chance|while (?:stocks?|supplies) lasts?|selling (?:out|fast)|almost gone|only \d+ left|ends (?:tonight|today|soon|sunday|monday)|hurry)\b/gi },
  { kind: 'free', needsSource: false, re: /\b(free)\b(?![- ]?standing)/gi },
  { kind: 'origin', needsSource: true, re: /\b(made in [a-z]+|hand[- ]?made|handcrafted|designed in [a-z]+)\b/gi },
];
const EXPLAIN: Record<RiskKind, string> = {
  number: '', superlative: 'ranks the product above everything else', comparative: 'compares the product with something else', absolute: 'promises there are no exceptions', science: 'reads as a health or test claim',
  environment: 'is an environmental claim', popularity: 'says something about other buyers', urgency: 'tells people time or stock is short', free: 'promises something at no cost', origin: 'says where or how it was made',
};
const COPY = /^(shop now|buy now|order now|get yours|see it|see more|learn more|find out more|link in bio|tap to shop|shop the (?:range|colou?rs?)|available now|in the box|what'?s in the box|actual size|to scale|up close|pick a colou?r|choose yours|pick yours|details|the details|colou?rs)[.!]?$/i;
const STOP = new Set('the a an and or of to in on for with your you it its is are at by from that this up as be all our we no not so more than get keeps keep'.split(' '));

const stem = (w: string) => w.toLowerCase().replace(/['’]s$/, '').replace(/(ing|ed|es|s|ly)$/, '');
const terms = (s: string) => (s.toLowerCase().match(/[a-zà-ÿ]{3,}/g) ?? []).filter((w) => !STOP.has(w)).map(stem);
const norm = (s: string) => s.toLowerCase().replace(/[-\s]+/g, ' ').trim();
export const wording = (l: Line) => (l.sub ? `${l.sub} ${l.text}` : l.text).trim().replace(/\s+/g, ' ');
export const factText = (f: Fact) => `${f.label} ${f.value} ${f.condition ?? ''}`;

/** Facts the project has without anyone typing them: its name, and the published sizes of reference objects. */
export function allFacts(p: Project): Fact[] {
  const n: Fact = { id: 'name', kind: 'feature', label: 'Product name', value: `${p.product.brand} ${p.product.name}`.trim(), source: 'your product details' };
  return [n, ...p.facts, ...Object.values(REFS).map((r): Fact => ({ id: `ref:${r.id}`, kind: 'dimension', label: r.name, value: `${r.h} × ${r.w} mm`, source: r.source }))];
}

/** Items named in a list-like fact, so "Three colours" can be checked against "Pine, Rust, Chalk". */
const listCount = (f: Fact) => f.value.split(/,|;|\band\b|\+/).map((s) => s.trim()).filter(Boolean).length;

function checkQty(q: Qty, linked: Fact[], every: Fact[], text: string): Issue | null | string {
  let near: { f: Fact; how: 'unit' | 'differs'; raw: string } | null = null;
  for (const f of linked) {
    for (const g of quantities(factText(f))) {
      const m = compare(q, g);
      if (m === 'exact' || m === 'rounded') {
        if (q.bound === 'over' && g.bound !== 'over') return { kind: 'number', phrase: `over ${q.raw}`, message: `The fact says “${f.value}”, not more than that.` };
        if (g.bound === 'upto' && q.bound !== 'upto') return { kind: 'number', phrase: q.raw, message: `The fact says “${f.value}”. Keep “up to” on screen.` };
        return m === 'rounded' ? `${q.raw} is rounded from ${g.raw}` : null;
      }
      if (m === 'unit') near = { f, how: 'unit', raw: g.raw };
      else if (m === 'differs' && !near && q.dim !== 'count') near = { f, how: 'differs', raw: g.raw };
    }
    if (q.dim === 'count' && (f.kind === 'variants' || f.value.includes(',')) && listCount(f) === q.value) return `counted from “${f.value}”`;
  }
  if (q.dim === 'count' && linked.length > 1 && linked.every((f) => f.kind === linked[0]!.kind) && linked.length === q.value) return `counted from ${linked.length} linked facts`;
  if (q.dim === 'percent' && /\b(save|off|less|discount)\b/i.test(text)) {
    const pr = linked.flatMap((f) => quantities(f.value).filter((g) => g.dim === 'money').map((g) => g.value));
    if (pr.length >= 2) { const hi = Math.max(...pr), lo = Math.min(...pr), pct = ((hi - lo) / hi) * 100; if (q.value <= pct + 0.5 && q.value > pct - 1.5) return `${q.raw} worked out from ${hi} and ${lo}`; return { kind: 'number', phrase: q.raw, message: `The two prices work out at ${pct.toFixed(1)}% off.` }; }
  }
  const other = every.find((f) => !linked.includes(f) && !f.id.startsWith('ref:') && quantities(factText(f)).some((g) => ['exact', 'rounded'].includes(compare(q, g))));
  const message = near?.how === 'unit' ? `Same number, different unit: the linked fact says “${near.f.value}”.` : near ? `The linked fact says “${near.f.value}”.` : `No linked fact contains ${q.raw}.`;
  return { kind: 'number', phrase: q.raw, message, suggest: other?.id };
}

export function risks(text: string): { kind: RiskKind; phrase: string; needsSource: boolean }[] {
  const out: { kind: RiskKind; phrase: string; needsSource: boolean }[] = [];
  for (const l of LEX) for (const m of text.matchAll(l.re)) out.push({ kind: l.kind, phrase: m[0].trim(), needsSource: l.needsSource });
  for (const m of text.matchAll(/\b([a-z]{3,}est)\b/gi)) if (!NOT_SUPERLATIVE.has(m[1]!.toLowerCase())) out.push({ kind: 'superlative', phrase: m[1]!, needsSource: true });
  const seen = new Set<string>();
  return out.filter((r) => { const k = norm(r.phrase); if ([...seen].some((s) => s.includes(k))) return false; seen.add(k); return true; });
}

export function checkLine(line: Line, sceneId: string, project: Project): LineCheck {
  const every = allFacts(project); const facts = line.factIds.map((id) => every.find((f) => f.id === id)).filter((f): f is Fact => !!f);
  const text = wording(line); const issues: Issue[] = []; const notes: string[] = [];
  const done = (status: LineStatus): LineCheck => ({ line, sceneId, status, issues, notes, facts });
  if (!text) return done('copy');
  const nameOnly = norm(text) === norm(project.product.name) || norm(text) === norm(project.product.brand) || norm(text) === norm(`${project.product.brand} ${project.product.name}`);
  if (!nameOnly) {
    const masked = maskName(text, project);
    for (const q of quantities(masked)) { const r = checkQty(q, facts, every, text); if (typeof r === 'string') notes.push(r); else if (r) issues.push(r); }
    for (const r of risks(masked)) {
      const f = facts.find((x) => norm(factText(x)).includes(norm(r.phrase)));
      if (!f) { const o = every.find((x) => norm(factText(x)).includes(norm(r.phrase))); issues.push({ kind: r.kind, phrase: r.phrase, message: `“${r.phrase}” ${EXPLAIN[r.kind]}. No linked fact says it.`, suggest: o?.id }); }
      else if (r.needsSource && !f.source?.trim()) issues.push({ kind: r.kind, phrase: r.phrase, message: `“${r.phrase}” ${EXPLAIN[r.kind]}. The fact needs a source: how do you know?` });
    }
  }
  const ok = !!line.confirmed && line.confirmed.wording === text && line.confirmed.note.trim().length >= 8;
  if (line.confirmed && line.confirmed.wording !== text) notes.push('The wording changed, so the earlier confirmation no longer counts.');
  if (issues.length) return done(ok ? 'confirmed' : 'blocked');
  for (const f of facts) if (f.condition && !conditionShown(f, project, sceneId) && quantities(text).length) notes.push(`Shown without its condition: “${f.condition}”.`);
  if (nameOnly) return done('traced');
  if (COPY.test(text)) return done('copy');
  if (!facts.length) return done(ok ? 'confirmed' : 'unlinked');
  // a link has to mean something: the fact and the line must share a word or a number
  const ft = new Set(facts.flatMap((f) => terms(factText(f)))); const hit = terms(text).some((w) => ft.has(w)) || quantities(text).length > 0 || facts.some((f) => norm(factText(f)).includes(norm(text)));
  if (!hit) { notes.push('The linked fact does not mention any of these words.'); return done(ok ? 'confirmed' : 'unlinked'); }
  return done('traced');
}
function maskName(text: string, p: Project) { const n = p.product.name.trim(); return n ? text.split(n).join(' '.repeat(0)) : text; }
function conditionShown(f: Fact, p: Project, sceneId: string) { const s = p.scenes.find((x) => x.id === sceneId); return !!s?.lines.some((l) => norm(wording(l)).includes(norm(f.condition!))); }

export interface Report { lines: LineCheck[]; ready: boolean; open: number; notes: number }
export function checkProject(p: Project): Report {
  const lines = p.scenes.flatMap((s: Scene) => s.lines.filter((l) => wording(l)).map((l) => checkLine(l, s.id, p)));
  const open = lines.filter((l) => l.status === 'blocked' || l.status === 'unlinked').length;
  return { lines, open, ready: open === 0 && lines.length > 0, notes: lines.reduce((n, l) => n + l.notes.length, 0) };
}
/** Best fact for a line someone just typed, or null. */
export function suggestFacts(text: string, p: Project): string[] {
  const qs = quantities(text), ts = terms(text);
  return allFacts(p).filter((f) => !f.id.startsWith('ref:')).map((f) => {
    const fq = quantities(factText(f)); const ft = new Set(terms(factText(f)));
    return { id: f.id, score: qs.filter((q) => fq.some((g) => ['exact', 'rounded'].includes(compare(q, g)))).length * 3 + ts.filter((t) => ft.has(t)).length };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.id);
}

const csvCell = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
/** The paper trail: one row per on-screen line with timecodes, for whoever signs the ad off. */
export function claimSheet(p: Project): string {
  const rep = checkProject(p); let t = 0; const rows = [['From', 'To', 'Scene', 'On-screen text', 'Status', 'Facts', 'Source', 'Condition', 'Your confirmation', 'Notes']];
  for (const s of p.scenes) {
    for (const c of rep.lines.filter((x) => x.sceneId === s.id)) rows.push([t.toFixed(1), (t + s.duration).toFixed(1), s.type, wording(c.line), c.status, c.facts.map((f) => `${f.label}: ${f.value}`).join('; '), c.facts.map((f) => f.source ?? '').filter(Boolean).join('; '), c.facts.map((f) => f.condition ?? '').filter(Boolean).join('; '), c.status === 'confirmed' ? c.line.confirmed!.note : '', [...c.issues.map((i) => i.message), ...c.notes].join(' ')]);
    t += s.duration;
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}
