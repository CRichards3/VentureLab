import type { Finding, Project, Prov, ProvStatus } from './types';
import { byId, URLS } from './library';
import { esc } from './html';

export interface Cite { ref: string; url: string; status: ProvStatus }
const cite = (ref: string, url: string, status: ProvStatus = 'search-confirmed'): Cite => ({ ref, url, status });

export const CITES = {
  summary: cite('40 CFR 141.156', URLS.s156),
  source: cite('40 CFR 141.153(b)', URLS.s153, 'unverified'),
  definitions: cite('40 CFR 141.153(c)', URLS.frCcr),
  table: cite('40 CFR 141.153(d) and Appendix A to Subpart O', URLS.s153),
  lraa: cite('40 CFR 141.153(d)(4)', URLS.s153, 'unverified'),
  leadTable: cite('40 CFR 141.153(d) and 141.80(c)', URLS.s80),
  health: cite('40 CFR 141.153(d)(6) and Appendix A to Subpart O', URLS.s156),
  violations: cite('40 CFR 141.153(f)', URLS.s156),
  general: cite('40 CFR 141.153(h)', URLS.s153, 'unverified'),
  vulnerable: cite('40 CFR 141.154(a)', URLS.crosswalk),
  arsenic: cite('40 CFR 141.154(b)', URLS.crosswalk),
  nitrate: cite('40 CFR 141.154(c)', URLS.crosswalk),
  lead: cite('40 CFR 141.154(d)', URLS.crosswalk),
  older: cite('40 CFR 141.153(d)', URLS.fr1998),
  fluoride: cite('40 CFR 141.208', URLS.part141, 'unverified'),
  delivery: cite('40 CFR 141.155', URLS.frCcr),
  crypto: cite('40 CFR 141.153(e)', URLS.s153, 'unverified'),
  unregulated: cite('40 CFR 141.153(d)', URLS.s153),
} satisfies Record<string, Cite>;

export interface WordingBlock {
  key: string; title: string; cite: Cite; why: string;
  /** our words, plain text. {system} is replaced with the system name */
  paraphrase: string; prov: Prov;
  /** the rule allows other wording if the state approves it */
  flexible: boolean;
}

const needs = (note: string): Prov => ({ status: 'unverified', note });

const DEFINITIONS =
  'Maximum contaminant level (MCL): the highest amount of a substance allowed in drinking water.\n' +
  'Maximum contaminant level goal (MCLG): the amount below which there is no known or expected risk to health.\n' +
  'Action level (AL): the amount of lead or copper which, if exceeded, means the water system must take further steps.\n' +
  'Maximum residual disinfectant level (MRDL): the highest amount of a disinfectant, such as chlorine, allowed in drinking water.\n' +
  'Maximum residual disinfectant level goal (MRDLG): the amount of disinfectant below which there is no known or expected risk to health.\n' +
  'Treatment technique (TT): a required process meant to reduce a contaminant in drinking water.';

/** Every block of required language this project needs, with the reason it was added. */
export function wordingBlocks(p: Project, findings: Finding[]): WordingBlock[] {
  const out: WordingBlock[] = [
    { key: 'definitions', title: 'Definitions', cite: CITES.definitions, flexible: false,
      why: 'Every report that uses these terms has to define them. The 2024 rule changed some of the wording.',
      paraphrase: DEFINITIONS, prov: needs('Search results showed the opening sentence of the MCL and MCLG definitions only, so the full official text still has to be pasted in.') },
    { key: 'general', title: 'What can be in drinking water', cite: CITES.general, flexible: false,
      why: 'Every report explains that all drinking water can contain small amounts of some contaminants, and where they come from.',
      paraphrase: 'All drinking water, including bottled water, can contain small amounts of some substances. Finding them does not by itself mean the water is a health risk. Water picks up natural minerals, and sometimes germs, farm and industrial chemicals or radioactive material, as it moves over land or through the ground.', prov: needs('Paraphrase from general knowledge.') },
    { key: 'vulnerable', title: 'People who may be more at risk', cite: CITES.vulnerable, flexible: false,
      why: 'Every report must show this prominently, whatever the results were.',
      paraphrase: 'Some people are more at risk from contaminants in drinking water than others. They include people having chemotherapy, people who have had an organ transplant, people with HIV/AIDS or other immune system disorders, some older people, and babies. They should ask their health care provider for advice about drinking water.', prov: needs('A search result showed the first sentence of the official text only.') },
    { key: 'lead', title: 'About lead in drinking water', cite: CITES.lead, flexible: true,
      why: 'Every report must carry a lead statement, even when little or no lead was found.',
      paraphrase: 'Lead can cause serious health problems, especially for pregnant people, babies and young children. Lead in drinking water comes mostly from service lines and plumbing inside homes. {system} is responsible for the water it delivers and for removing lead pipes, but cannot control the plumbing materials in your home. To lower your risk, use only cold water for drinking and cooking, run the tap before use, or use a filter certified to remove lead. Contact {system} if you want your water tested.', prov: needs('A search result showed two sentences of the official figure, not the whole statement.') },
  ];
  if (p.year >= 2026) out.push({ key: 'share', title: 'Please share this report', cite: CITES.summary, flexible: false,
    why: 'From the 2026 report on, the front summary must include standard language asking readers to pass the report on.',
    paraphrase: 'Please share this report with other people who drink this water, especially anyone who may not get it directly, such as tenants, residents of care homes, students and workers.', prov: needs('A search result confirmed the requirement, not the wording.') });
  const f = (id: string) => findings.find(x => x.contaminantId === id);
  const as = f('arsenic'), no3 = f('nitrate');
  if (as?.level != null && as.level > 5 && as.level <= 10) out.push({ key: 'arsenic', title: 'About arsenic', cite: CITES.arsenic, flexible: true,
    why: `Arsenic was found at ${as.levelText} ppb. Above 5 and up to 10 ppb, the report must include a short statement about arsenic, even though the limit was met.`,
    paraphrase: 'Your drinking water meets the federal limit for arsenic, but it does contain a low level of it. The limit balances what is known about the health effects of arsenic against the cost of removing it. Arsenic is known to cause cancer in people at high concentrations and is linked to skin damage and circulation problems.', prov: needs('A search result showed one sentence of the suggested wording.') });
  if (no3?.level != null && no3.level > 5 && no3.level <= 10) out.push({ key: 'nitrate', title: 'About nitrate and babies', cite: CITES.nitrate, flexible: true,
    why: `Nitrate was found at ${no3.levelText} ppm. Above 5 ppm, but below the limit of 10, the report must include a short statement about nitrate and babies.`,
    paraphrase: 'Your drinking water meets the federal limit for nitrate. If you are caring for a baby and use tap water to make formula, you may want to use another source of water or ask your health care provider for advice. Nitrate levels can rise quickly after rain or because of farming.', prov: needs('A search result showed one sentence of the suggested wording.') });
  // health effects language for anything over its limit or with an MCL / treatment violation
  const ids = new Set<string>();
  for (const x of findings) if ((x.status === 'above' && !p.notViolation[x.contaminantId]) || (x.contaminantId === 'ecoli' && (x.level ?? 0) > 0)) ids.add(x.contaminantId);
  for (const v of p.violations) if (v.contaminantId && (v.kind === 'mcl' || v.kind === 'treatment') && byId(v.contaminantId)) ids.add(v.contaminantId);
  for (const id of ids) {
    const c = byId(id)!;
    out.push({ key: `he:${id}`, title: `Health effects: ${c.name.toLowerCase().startsWith('pf') || /^[A-Z]{3,}/.test(c.name) || c.id === 'ecoli' ? c.name : c.name.toLowerCase()}`, cite: CITES.health, flexible: false,
      why: `${c.name} was above its ${c.limitKind === 'AL' ? 'action level' : 'limit'} or has a violation recorded, so the Appendix A health effects language for it must appear.`,
      paraphrase: c.healthParaphrase.value, prov: c.healthParaphrase.prov });
  }
  return out;
}

export const isResolved = (p: Project, b: WordingBlock) => {
  const o = p.official[b.key];
  const t = (s: string) => s.replace(/\s+/g, ' ').trim();
  return !!o && !!t(o.text) && !!o.checkedBy.trim() && t(o.text) !== t(b.paraphrase);
};
export const wordingText = (p: Project, b: WordingBlock) => (isResolved(p, b) ? p.official[b.key].text : b.paraphrase).replaceAll('{system}', p.system.name || 'your water system').replaceAll('[INSERT NAME OF SYSTEM]', p.system.name || '[INSERT NAME OF SYSTEM]').replaceAll('[NAME OF UTILITY]', p.system.name || '[NAME OF UTILITY]');
export const paras = (s: string) => s.split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');

/** Things the lab data cannot tell us. A "yes" needs a sentence for the report. */
export interface Question { id: string; ask: string; help: string; section: string; cite: Cite; when?: (p: Project) => boolean }
export const QUESTIONS: Question[] = [
  { id: 'missed', ask: 'Did you miss any required test, or send any result in late?', help: 'A “yes” needs a violation entry above, saying what was missed, when, and what you did about it.', section: 'Violations', cite: CITES.violations },
  { id: 'otherViolation', ask: 'Did the state send any other violation or public notice this year?', help: 'For example treatment, record-keeping, public notice or a state order. Add an entry above if so.', section: 'Violations', cite: CITES.violations },
  { id: 'assessment', ask: 'Did a coliform result lead to a Level 1 or Level 2 assessment?', help: 'If yes, say how many were required, how many were done, and what was fixed.', section: 'Coliform assessments', cite: CITES.general },
  { id: 'deficiency', ask: 'Do you have a significant deficiency or a fecal-positive well sample that is not yet fixed?', help: 'If yes, describe it, the plan agreed with the state, and the date.', section: 'Open deficiencies', cite: CITES.general, when: p => p.system.sources.some(s => s.kind !== 'surface water') },
  { id: 'variance', ask: 'Are you operating under a variance or exemption?', help: 'If yes, say what for, why, when it ends and what you are doing meanwhile.', section: 'Variance or exemption', cite: cite('40 CFR 141.153(g)', URLS.s153, 'unverified') },
  { id: 'crypto', ask: 'Did you test for Cryptosporidium or radon and find any?', help: 'If yes, give the result and say what it means.', section: 'Cryptosporidium and radon', cite: CITES.crypto },
  { id: 'unregulated', ask: 'Did you do required testing for unregulated contaminants (UCMR) and find any?', help: 'If yes, give the average and the range for each one.', section: 'Unregulated contaminants', cite: CITES.unregulated },
];
export const openQuestions = (p: Project) => QUESTIONS.filter(q => !q.when || q.when(p));
