import rule from './rule.json';
import type { Finding, Project, ProvStatus } from './types';
import { byId, URLS } from './library';
import { esc } from './html';

export interface Cite { ref: string; url: string; status: ProvStatus }
const cite = (ref: string, url: string = URLS.subpartO): Cite => ({ ref, url, status: 'read' });

export const CITES = {
  summary: cite('40 CFR 141.156'),
  source: cite('40 CFR 141.153(b)'),
  definitions: cite('40 CFR 141.153(c)'),
  table: cite('40 CFR 141.153(d) and Appendix A to Subpart O'),
  lraa: cite('40 CFR 141.153(d)(4)(iv)'),
  leadTable: cite('40 CFR 141.153(d)(4)(vi) and 141.80(c)'),
  health: cite('40 CFR 141.153(d)(6) and Appendix A to Subpart O'),
  violations: cite('40 CFR 141.153(f)'),
  general: cite('40 CFR 141.153(h)'),
  vulnerable: cite('40 CFR 141.154(a)'),
  arsenic: cite('40 CFR 141.154(b)'),
  nitrate: cite('40 CFR 141.154(c)'),
  lead: cite('40 CFR 141.154(d)'),
  older: cite('40 CFR 141.153(d)(3)'),
  fluoride: cite('40 CFR 141.208', URLS.s208),
  delivery: cite('40 CFR 141.155'),
  crypto: cite('40 CFR 141.153(e)'),
  unregulated: cite('40 CFR 141.153(d)(7)'),
} satisfies Record<string, Cite>;

export interface WordingBlock {
  key: string; title: string; cite: Cite; why: string;
  /** the wording printed in the rule. Bracketed blanks we know (year, level) are already filled in */
  text: string;
  /** what the person checking it should look at */
  note: string;
  /** the rule allows other wording, some of it only with state approval */
  flexible: boolean;
}

const SAME = 'Word for word from the July 1, 2024 edition, which is the one reports due July 1, 2027 follow.';

/** Every block of required language this project needs, with the reason it was added. */
export function wordingBlocks(p: Project, findings: Finding[]): WordingBlock[] {
  const next = p.year >= 2027;
  const out: WordingBlock[] = [
    { key: 'definitions', title: 'Definitions', cite: CITES.definitions, flexible: false, note: SAME,
      why: 'Every report has to define the first three terms, and any of the others it uses.', text: rule.definitions.join('\n') },
    { key: 'general', title: 'What can be in drinking water', cite: CITES.general, flexible: true, note: `${SAME} Your own comparable wording is allowed for all but the last paragraph.`,
      why: 'Every report explains that all drinking water can contain small amounts of some contaminants, and where they come from.', text: rule.general.join('\n') },
    { key: 'vulnerable', title: 'People who may be more at risk', cite: CITES.vulnerable, flexible: false, note: SAME,
      why: 'Every report must show this prominently, whatever the results were.', text: rule.vulnerable },
    { key: 'lead', title: 'About lead in drinking water', cite: next ? { ...CITES.lead, url: URLS.subpartONext } : CITES.lead, flexible: true,
      note: next ? 'Word for word from the July 1, 2025 edition, which applies from November 1, 2027.' : `${SAME} The version on eCFR today is longer and applies from November 1, 2027.`,
      why: 'Every report must carry a lead statement, even when little or no lead was found.', text: next ? rule.leadNext : rule.lead },
  ];
  if (p.year >= 2026) out.push({ key: 'share', title: 'Please share this report', cite: CITES.summary, flexible: false, note: SAME,
    why: 'From the 2026 report on, the front summary must include standard language asking readers to pass the report on.', text: rule.share });
  const f = (id: string) => findings.find(x => x.contaminantId === id);
  const as = f('arsenic'), no3 = f('nitrate');
  const fill = (t: string, x: Finding) => t.replaceAll('[YEAR]', x.lastDate.slice(0, 4)).replace(/\[INSERT MAX [A-Z]+ LEVEL[^\]]*\]/g, x.levelText);
  if (as?.level != null && as.level > 5 && as.level <= 10) out.push({ key: 'arsenic', title: 'About arsenic', cite: CITES.arsenic, flexible: true,
    note: `${SAME} The year and level are filled in from your results.`,
    why: `Arsenic was found at ${as.levelText} ppb. Above 5 and up to 10 ppb, the report must include a short statement about arsenic, even though the limit was met.`, text: fill(rule.arsenic, as) });
  if (no3?.level != null && no3.level > 5 && no3.level <= 10) out.push({ key: 'nitrate', title: 'About nitrate and babies', cite: CITES.nitrate, flexible: true,
    note: `${SAME} The year and level are filled in from your results. Replace the last bracket with how often you test.`,
    why: `Nitrate was found at ${no3.levelText} ppm. Above 5 ppm, but below the limit of 10, the report must include a short statement about nitrate and babies.`, text: fill(rule.nitrate, no3) });
  // health effects language for anything over its limit or with an MCL / treatment violation
  const ids = new Set<string>();
  for (const x of findings) if ((x.status === 'above' && !p.notViolation[x.contaminantId]) || (x.contaminantId === 'ecoli' && (x.level ?? 0) > 0)) ids.add(x.contaminantId);
  for (const v of p.violations) if (v.contaminantId && (v.kind === 'mcl' || v.kind === 'treatment') && byId(v.contaminantId)) ids.add(v.contaminantId);
  for (const id of ids) {
    const c = byId(id)!;
    out.push({ key: `he:${id}`, title: `Health effects: ${c.name.toLowerCase().startsWith('pf') || /^[A-Z]{3,}/.test(c.name) || c.id === 'ecoli' ? c.name : c.name.toLowerCase()}`, cite: CITES.health, flexible: false, note: SAME,
      why: `${c.name} was above its ${c.limitKind === 'AL' ? 'action level' : 'limit'} or has a violation recorded, so the Appendix A health effects language for it must appear.`,
      text: next && id === 'lead' ? rule.appendixNext.lead.health : c.health.value });
  }
  return out;
}

/** Blanks from the rule that nobody has filled in yet, such as [INSERT APPLICABLE SAMPLING FREQUENCY]. */
export const blanks = (s: string) => s.match(/\[(?:INSERT|NAME|YEAR)[^\]]*\]/gi) ?? [];
/** The text in use: what the person saved, or the rule's own wording. */
const chosen = (p: Project, b: WordingBlock) => p.official[b.key]?.text?.trim() ? p.official[b.key].text : b.text;
export const wordingText = (p: Project, b: WordingBlock) => {
  const s = p.system; if (!s.name.trim()) return chosen(p, b);
  const reach = [s.name, s.phone && `at ${s.phone}`].filter(Boolean).join(' ');
  return chosen(p, b).replace(/\[(?:INSERT )?NAME OF (?:UTILITY|SYSTEM) and CONTACT INFORMATION\]/g, reach).replace(/\[(?:INSERT )?NAME OF (?:UTILITY|SYSTEM)\]/g, s.name);
};
/** The standard text moved on after this was saved, so the saved copy needs another look. */
export const isStale = (p: Project, b: WordingBlock) => { const o = p.official[b.key]; return !!o?.text?.trim() && o.basis !== b.text; };
const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
/** Wording the rule fixes word for word has been altered. */
export const isAltered = (p: Project, b: WordingBlock) => !b.flexible && flat(chosen(p, b)) !== flat(b.text);
/** Done only when a named person has checked this exact standard text, fixed wording is intact and no blank is left. */
export const isResolved = (p: Project, b: WordingBlock) => {
  const o = p.official[b.key];
  return !!o?.text?.trim() && !!o.checkedBy.trim() && !isStale(p, b) && !isAltered(p, b) && !blanks(wordingText(p, b)).length;
};
export const paras = (s: string) => s.split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');

/** Things the lab data cannot tell us. A "yes" needs a sentence for the report. */
export interface Question { id: string; ask: string; help: string; section: string; cite: Cite; when?: (p: Project) => boolean }
export const QUESTIONS: Question[] = [
  { id: 'missed', ask: 'Did you miss any required test, or send any result in late?', help: 'A “yes” needs a violation entry above, saying what was missed, when, and what you did about it.', section: 'Violations', cite: CITES.violations },
  { id: 'otherViolation', ask: 'Did the state send any other violation or public notice this year?', help: 'For example treatment, record-keeping, public notice or a state order. Add an entry above if so.', section: 'Violations', cite: CITES.violations },
  { id: 'assessment', ask: 'Did a coliform result lead to a Level 1 or Level 2 assessment?', help: 'If yes, use the set sentences in 141.153(h)(7) and fill in how many assessments and fixes were required and done.', section: 'Coliform assessments', cite: CITES.general },
  { id: 'deficiency', ask: 'Do you have a significant deficiency or a fecal-positive well sample that is not yet fixed?', help: 'If yes, describe it, the plan agreed with the state, and the date.', section: 'Open deficiencies', cite: CITES.general, when: p => p.system.sources.some(s => s.kind !== 'surface water') },
  { id: 'variance', ask: 'Are you operating under a variance or exemption?', help: 'If yes, give the reason, the date it was issued, what you are doing meanwhile, and how the public can comment.', section: 'Variance or exemption', cite: cite('40 CFR 141.153(g)') },
  { id: 'crypto', ask: 'Did you test for Cryptosporidium or radon and find any?', help: 'If yes, give the result and say what it means.', section: 'Cryptosporidium and radon', cite: CITES.crypto },
  { id: 'unregulated', ask: 'Did you do required testing for unregulated contaminants (UCMR) and find any?', help: 'If yes, give the average and the range for each one, and say why unregulated contaminants are tested for.', section: 'Unregulated contaminants', cite: CITES.unregulated },
];
export const openQuestions = (p: Project) => QUESTIONS.filter(q => !q.when || q.when(p));
