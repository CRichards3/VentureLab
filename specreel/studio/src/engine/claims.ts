import type { Project, Scene } from './types';
/**
 * Claim check. Literal and predictable: it does not know whether a line is true or lawful. It does two things.
 *  1. Finds wording that ad platforms and regulators expect proof for, and asks the seller where it comes from.
 *  2. Finds any number on screen that the seller never typed in the product details.
 */
export type RiskKind = 'number' | 'health' | 'superlative' | 'comparative' | 'absolute' | 'environment' | 'popularity' | 'urgency' | 'free' | 'origin' | 'price';
export interface Flag { key: string; where: string; text: string; phrase: string; kind: RiskKind; message: string; /** what the seller said backs it up */ proof?: string }
const NOT = new Set('test rest west east chest forest honest invest harvest nest guest request interest contest modest digest suggest protest quest crest arrest attest vest zest jest pest latest fest midwest southwest northwest manifest everest'.split(' '));
const LEX: [RiskKind, RegExp][] = [
  ['health', /\b(clinical(?:ly)?(?: proven| tested| trial)?|scientifically|proven|doctors?|dermatolog\w*|physicians?|lab[- ]tested|fda|cures?|heals?|treats? (?!yourself)\w+|detox\w*|antibacterial|antimicrobial|kills? (?:germs|bacteria)|therapeutic|hypoallergenic|non[- ]?toxic|chemical[- ]free|bpa[- ]free|relieves?|boosts? immunity|food[- ]safe|child[- ]?safe|crash[- ]tested)\b/gi],
  ['superlative', /(#\s?1\b|\bno\.? ?1\b|\bnumber one\b|\bbest\b(?![- ]?sell)|\bworld'?s\b|\bmost \w+|\bleading\b|\bultimate\b|\bunbeatable\b|\bunrivall?ed\b|\bunmatched\b|\bperfect\b|\baward[- ]winning\b|\btop[- ]rated\b|\bthe only\b)/gi],
  ['comparative', /(\b\w+er than\b|\b(?:more|less|better) \w* ?than\b|\bvs\.?\b|\bversus\b|\bunlike\b|\bcompared (?:to|with)\b|\boutperforms?\b|\bcompetitors?\b)/gi],
  ['absolute', /\b(guaranteed?|never|always|forever|unbreakable|indestructible|leak[- ]?proof|spill[- ]?proof|water[- ]?proof|shatter[- ]?proof|lifetime|for life|completely|totally|all[- ]day|all[- ]night|no matter what|every time)\b/gi],
  ['environment', /\b(eco(?:[- ]friendly)?|sustainabl[ey]|biodegradable|compostable|recycl(?:able|ed)|carbon[- ]neutral|climate[- ]\w+|planet[- ]friendly|environmentally|natural|organic|plastic[- ]free|green (?:choice|product))\b/gi],
  ['popularity', /\b(best[- ]?sell(?:er|ing)|customers? (?:love|favou?rite)|loved by|trusted by|thousands of|millions of|5[- ]star|five[- ]star|viral|as seen (?:on|in)|everyone'?s)\b/gi],
  ['urgency', /\b(limited time|today only|last chance|while (?:stocks?|supplies) lasts?|selling (?:out|fast)|almost gone|only \d+ left|ends (?:tonight|today|soon|sunday|monday|this week)|hurry|this week)\b/gi],
  ['free', /\b(free)\b(?![- ]?standing)(?! of\b)/gi],
  ['origin', /\b(made in [a-z]+|hand[- ]?made|handcrafted|designed in [a-z]+)\b/gi],
];
const SAY: Record<RiskKind, string> = {
  number: 'is not in your product details. Add it there, or change this line.', health: 'reads as a health, safety or test claim. Platforms and regulators expect written evidence.', superlative: 'ranks the product above everything else. Say what makes it so, or drop it.',
  comparative: 'compares the product with something else. You need a like-for-like test.', absolute: 'promises there are no exceptions.', environment: 'is an environmental claim, and those need specifics.', popularity: 'says something about other buyers. Keep the figures behind it.',
  urgency: 'tells people time or stock is short. It has to be true on the day the ad runs.', free: 'promises something at no cost. Any conditions have to be clear.', origin: 'says where or how it was made. Origin rules are strict.', price: 'The old price should be one you really charged recently.',
};
const norm = (s: string) => s.toLowerCase().replace(/[\s\u00a0]+/g, ' ').trim();
export function risks(text: string): { kind: RiskKind; phrase: string }[] {
  const out: { kind: RiskKind; phrase: string }[] = []; for (const [kind, re] of LEX) for (const m of text.matchAll(re)) out.push({ kind, phrase: m[0].trim() }); for (const m of text.matchAll(/\b([a-z]{3,}est)\b/gi)) if (!NOT.has(m[1].toLowerCase())) out.push({ kind: 'superlative', phrase: m[1] });
  const seen: string[] = []; return out.filter((r) => { const k = norm(r.phrase); if (seen.some((s) => s.includes(k))) return false; seen.push(k); return true; });
}
const digits = (s: string) => (s.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, '').replace(/,(?=\d{3}\b)/g, '')).map((n) => String(+n.replace(',', '.')));
const sceneLines = (s: Scene): string[] => [s.text.kicker, s.text.title, s.text.body, [s.text.value, s.text.unit].filter(Boolean).join(' '), s.text.note, s.text.price, s.text.was, s.text.cta, s.text.url, ...s.items.flatMap((i) => [i.text, i.sub])].filter((x): x is string => !!x?.trim());
/** Everything the seller typed, which is all an ad is allowed to repeat. */
const source = (p: Project) => { const b = p.brief; return [b.brand, b.name, b.tagline, b.description, b.price, b.was, b.offer, b.cta, b.url, b.size?.w, b.size?.h, ...b.points.flatMap((x) => [x.text, x.sub]), ...b.specs.flatMap((x) => [x.label, x.value, x.note]), ...p.photos.map((x) => x.label)].filter(Boolean).join(' \n '); };
export function review(p: Project): Flag[] {
  const out = new Map<string, Flag>(), known = new Set(digits(source(p))), own = [p.brief.brand, p.brief.name].filter(Boolean); const add = (where: string, text: string, kind: RiskKind, phrase: string) => { const key = `${kind}:${norm(phrase)}:${norm(text)}`; if (!out.has(key)) out.set(key, { key, where, text, phrase, kind, message: kind === 'price' ? SAY.price : `“${phrase}” ${SAY[kind]}`, proof: p.proof?.[key]?.trim() || undefined }); };
  p.scenes.forEach((s, i) => { for (const line of sceneLines(s)) { let t = line; for (const o of own) t = t.split(o).join(' '); for (const r of risks(t)) add(`Scene ${i + 1}`, line, r.kind, r.phrase); for (const n of digits(t)) if (!known.has(n)) add(`Scene ${i + 1}`, line, 'number', n); } if (s.text.was) add(`Scene ${i + 1}`, s.text.was, 'price', s.text.was); });
  return [...out.values()];
}
export const open = (p: Project) => review(p).filter((f) => !f.proof);
const cell = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
/** One row per line on screen, for whoever signs the ad off. */
export function claimSheet(p: Project): string {
  const flags = review(p), rows = [['Scene', 'On-screen text', 'Check', 'Where it comes from']]; p.scenes.forEach((s, i) => { for (const l of sceneLines(s)) { const f = flags.filter((x) => x.text === l); rows.push([String(i + 1), l, f.map((x) => x.message).join(' '), f.map((x) => x.proof ?? '').filter(Boolean).join(' ')]); } }); return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
