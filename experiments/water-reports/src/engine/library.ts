import rule from './rule.json';
import type { Contaminant, Prov, Sourced, Unit, Basis, LimitKind, Family } from './types';

export const URLS = {
  subpartO: rule.url,
  subpartONext: rule.nextUrl,
  s80: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-I/section-141.80',
  s208: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-Q/section-141.208',
  pfasRescind: 'https://www.epa.gov/sdwa/proposed-pfas-rescission-rule',
  pfasExtend: 'https://www.epa.gov/sdwa/proposed-pfoa-and-pfos-compliance-extension-rule',
};

const read = (url: string, note?: string): Prov => ({ status: 'read', url, note });
const no = (note = 'From general knowledge. Check against Appendix A to Subpart O.'): Prov => ({ status: 'unverified', note });
const S = <T,>(value: T, prov: Prov): Sourced<T> => ({ value, prov });

interface Row {
  id: string; name: string; formal?: string; group: Contaminant['group']; al: string[];
  u: Unit; fam?: Family; basis?: Basis; kind?: LimitKind;
  lim: number | null; goal: number | null; p?: Prov;
  dec?: number; limitText?: string; components?: string[]; acute?: boolean; note?: Sourced<string>;
}
/** Appendix A to Subpart O, taken from the saved rule text by scripts/extract-rule.py. */
const APP = rule.appendix as Record<string, { mgL: string; times: string; limit: string; goal: string; source: string; health: string }>;
const A = read(rule.url);

const rows: Row[] = [
  { id: 'ecoli', name: 'E. coli bacteria', group: 'Germs', al: ['e. coli', 'e.coli', 'e coli', 'escherichia coli', 'fecal coliform'], u: 'P/A', fam: 'presence', basis: 'ecoli', kind: 'MCL', lim: null, goal: 0, limitText: 'See note', acute: true },
  { id: 'turbidity', name: 'Cloudiness', formal: 'turbidity', group: 'Germs', al: ['turbidity', 'cloudiness', 'turbidity, filtered', 'cfe turbidity'], u: 'NTU', fam: 'turbidity', basis: 'turbidity', kind: 'TT', lim: null, goal: null, p: no('Limits depend on the filtration technology. Take them from your permit or state letter.'), limitText: 'Treatment rule' },
  { id: 'alpha', name: 'Alpha emitters', formal: 'Gross alpha particle activity', group: 'Radioactive', al: ['gross alpha', 'alpha emitters', 'gross alpha particle activity', 'alpha, gross', 'gross alpha (excl. radon & u)', 'adjusted gross alpha'], u: 'pCi/L', fam: 'activity', lim: 15, goal: 0 },
  { id: 'radium', name: 'Combined radium', formal: 'radium-226 and 228', group: 'Radioactive', al: ['combined radium', 'radium 226/228', 'combined radium (-226 & -228)', 'radium-226/228', 'radium, combined (226, 228)', 'ra-226 + ra-228', 'radium 226 + 228'], components: ['radium-226', 'radium-228'], u: 'pCi/L', fam: 'activity', lim: 5, goal: 0 },
  { id: 'uranium', name: 'Uranium', group: 'Radioactive', al: ['uranium', 'uranium, total', 'combined uranium', 'uranium (total)'], u: 'µg/L', lim: 30, goal: 0 },
  { id: 'antimony', name: 'Antimony', group: 'Metals and minerals', al: ['antimony', 'antimony, total', 'sb'], u: 'µg/L', lim: 6, goal: 6 },
  { id: 'arsenic', name: 'Arsenic', group: 'Metals and minerals', al: ['arsenic', 'arsenic, total', 'arsenic (total)', 'as, total', 'total arsenic'], u: 'µg/L', lim: 10, goal: 0 },
  { id: 'barium', name: 'Barium', group: 'Metals and minerals', al: ['barium', 'barium, total', 'ba'], u: 'mg/L', lim: 2, goal: 2 },
  { id: 'beryllium', name: 'Beryllium', group: 'Metals and minerals', al: ['beryllium', 'beryllium, total'], u: 'µg/L', lim: 4, goal: 4 },
  { id: 'cadmium', name: 'Cadmium', group: 'Metals and minerals', al: ['cadmium', 'cadmium, total'], u: 'µg/L', lim: 5, goal: 5 },
  { id: 'chromium', name: 'Chromium', formal: 'total', group: 'Metals and minerals', al: ['chromium', 'chromium, total', 'total chromium', 'chromium (total)'], u: 'µg/L', lim: 100, goal: 100 },
  { id: 'cyanide', name: 'Cyanide', group: 'Metals and minerals', al: ['cyanide', 'cyanide, free', 'free cyanide'], u: 'µg/L', lim: 200, goal: 200 },
  { id: 'fluoride', name: 'Fluoride', group: 'Metals and minerals', al: ['fluoride', 'fluoride, total'], u: 'mg/L', lim: 4, goal: 4, dec: 1 },
  { id: 'mercury', name: 'Mercury', formal: 'inorganic', group: 'Metals and minerals', al: ['mercury', 'mercury, total', 'mercury (inorganic)'], u: 'µg/L', lim: 2, goal: 2 },
  { id: 'nitrate', name: 'Nitrate', formal: 'measured as nitrogen', group: 'Metals and minerals', al: ['nitrate', 'nitrate as n', 'nitrate-n', 'nitrate (as n)', 'nitrate nitrogen', 'no3-n', 'nitrate as no3', 'nitrate (as no3)', 'nitrate-no3'], u: 'mg/L', lim: 10, goal: 10, acute: true },
  { id: 'nitrite', name: 'Nitrite', formal: 'measured as nitrogen', group: 'Metals and minerals', al: ['nitrite', 'nitrite as n', 'nitrite-n', 'nitrite (as n)', 'no2-n'], u: 'mg/L', lim: 1, goal: 1, acute: true },
  { id: 'selenium', name: 'Selenium', group: 'Metals and minerals', al: ['selenium', 'selenium, total'], u: 'µg/L', lim: 50, goal: 50 },
  { id: 'thallium', name: 'Thallium', group: 'Metals and minerals', al: ['thallium', 'thallium, total'], u: 'µg/L', lim: 2, goal: 0.5 },
  { id: 'chlorine', name: 'Chlorine', group: 'Disinfectants and by-products', al: ['chlorine', 'free chlorine', 'chlorine, free', 'chlorine residual', 'total chlorine', 'chlorine residual, free', 'free chlorine residual', 'cl2 residual', 'residual chlorine'], u: 'mg/L', basis: 'raa-system', kind: 'MRDL', lim: 4, goal: 4, dec: 1 },
  { id: 'chloramines', name: 'Chloramines', group: 'Disinfectants and by-products', al: ['chloramines', 'chloramine', 'monochloramine'], u: 'mg/L', basis: 'raa-system', kind: 'MRDL', lim: 4, goal: 4, dec: 1 },
  { id: 'tthm', name: 'Total trihalomethanes', formal: 'TTHMs', group: 'Disinfectants and by-products', al: ['tthm', 'tthms', 'total trihalomethanes', 'trihalomethanes, total', 'total thm', 'total thms', 'tthm (total trihalomethanes)', 'trihalomethanes'], components: ['chloroform', 'bromodichloromethane', 'dibromochloromethane', 'bromoform'], u: 'µg/L', basis: 'lraa', lim: 80, goal: null },
  { id: 'haa5', name: 'Haloacetic acids', formal: 'HAA5', group: 'Disinfectants and by-products', al: ['haa5', 'haa', 'haas', 'haloacetic acids', 'haloacetic acids (haa5)', 'total haa5', 'total haloacetic acids', 'haa5, total', 'haloacetic acids (five)'], components: ['monochloroacetic acid', 'dichloroacetic acid', 'trichloroacetic acid', 'monobromoacetic acid', 'dibromoacetic acid'], u: 'µg/L', basis: 'lraa', lim: 60, goal: null },
  { id: 'lead', name: 'Lead', group: 'Lead and copper', al: ['lead', 'lead, total', 'pb', 'lead (total)', 'lead, 1st draw', 'lead first draw'], u: 'µg/L', basis: 'p90', kind: 'AL', lim: 15, goal: 0 },
  { id: 'copper', name: 'Copper', group: 'Lead and copper', al: ['copper', 'copper, total', 'cu', 'copper (total)', 'copper, 1st draw', 'copper first draw'], u: 'mg/L', basis: 'p90', kind: 'AL', lim: 1.3, goal: 1.3, dec: 1 },
  { id: 'pfoa', name: 'PFOA', formal: 'Perfluorooctanoic acid', group: 'PFAS', al: ['pfoa', 'perfluorooctanoic acid', 'perfluorooctanoic acid (pfoa)'], u: 'ng/L', lim: 4, goal: 0, dec: 1,
    note: S('Limit of 4.0 ppt stands; the date to meet it is April 26, 2029. EPA proposed in May 2026 to let systems apply for two more years. EPA’s page still called it a proposal when opened on December 24, 2026.', read(URLS.pfasExtend)) },
  { id: 'pfos', name: 'PFOS', formal: 'Perfluorooctanesulfonic acid', group: 'PFAS', al: ['pfos', 'perfluorooctanesulfonic acid', 'perfluorooctanesulfonic acid (pfos)', 'perfluorooctane sulfonate'], u: 'ng/L', lim: 4, goal: 0, dec: 1,
    note: S('Limit of 4.0 ppt stands; the date to meet it is April 26, 2029. EPA proposed in May 2026 to let systems apply for two more years. EPA’s page still called it a proposal when opened on December 24, 2026.', read(URLS.pfasExtend)) },
  ...(['pfhxs|PFHxS|Perfluorohexanesulfonic acid', 'pfna|PFNA|Perfluorononanoic acid', 'hfpo-da|HFPO-DA (GenX)|Hexafluoropropylene oxide dimer acid'] as const).map((t): Row => {
    const [id, name, formal] = t.split('|') as [string, string, string];
    return { id, name, formal, group: 'PFAS', al: [id, name.toLowerCase(), formal.toLowerCase(), `${formal.toLowerCase()} (${id})`, ...(id === 'hfpo-da' ? ['genx', 'hfpo-da'] : [])], u: 'ng/L', lim: 10, goal: 10, dec: 0,
      note: S('EPA proposed in May 2026 to withdraw this limit. Comments closed July 20, 2026. EPA’s page still called it a proposal when opened on December 24, 2026.', read(URLS.pfasRescind)) };
  }),
  { id: 'atrazine', name: 'Atrazine', group: 'Industrial and farm chemicals', al: ['atrazine'], u: 'µg/L', lim: 3, goal: 3 },
  { id: 'pce', name: 'Tetrachloroethylene', formal: 'PCE', group: 'Industrial and farm chemicals', al: ['tetrachloroethylene', 'pce', 'tetrachloroethene', 'perchloroethylene'], u: 'µg/L', lim: 5, goal: 0 },
  { id: 'tce', name: 'Trichloroethylene', formal: 'TCE', group: 'Industrial and farm chemicals', al: ['trichloroethylene', 'tce', 'trichloroethene'], u: 'µg/L', lim: 5, goal: 0 },
  { id: 'benzene', name: 'Benzene', group: 'Industrial and farm chemicals', al: ['benzene'], u: 'µg/L', lim: 5, goal: 0 },
  { id: 'vinyl-chloride', name: 'Vinyl chloride', group: 'Industrial and farm chemicals', al: ['vinyl chloride'], u: 'µg/L', lim: 2, goal: 0 },
  { id: 'carbofuran', name: 'Carbofuran', group: 'Industrial and farm chemicals', al: ['carbofuran'], u: 'µg/L', lim: 40, goal: 40 },
  { id: 'dbcp', name: 'DBCP', formal: 'Dibromochloropropane', group: 'Industrial and farm chemicals', al: ['dbcp', 'dibromochloropropane', '1,2-dibromo-3-chloropropane'], u: 'ng/L', lim: 200, goal: 0 },
];

/** The mg/L column: '.006', 'AL = .015', 'MRDL = 4', '30 µg/L' and, for TTHM, '0.10/.080' (the second is today's). */
function mgL(id: string) {
  const t = APP[id].mgL; const n = Number(t.split('/').filter(x => /\d/.test(x)).at(-1)!.replace(/[^\d.]/g, ''));
  return /µg/.test(t) ? Number(t.replace(/[^\d.]/g, '')) / 1000 : n;
}

export const LIBRARY: Contaminant[] = rows.map(r => ({
  id: r.id, name: r.name, formal: r.formal, group: r.group, aliases: r.al, family: r.fam ?? 'mass', ccrUnit: r.u,
  basis: r.basis ?? 'single', limitKind: r.kind ?? 'MCL',
  limit: S(r.lim, r.p ?? A), limitText: r.limitText, goal: S(r.goal, A),
  traditionalMgL: (r.fam ?? 'mass') === 'mass' && r.lim !== null ? S(mgL(r.id), A) : undefined,
  limitDecimals: r.dec ?? 0,
  // The published text has a stray space in "sew age".
  typicalSource: S(APP[r.id].source.replace('sew age', 'sewage').replace(/\.$/, ''), A),
  health: S(APP[r.id].health, A),
  components: r.components, acute: r.acute, statusNote: r.note,
}));

/** Recognized so they do not clutter the "unknown" pile, but carry no federal health limit here. */
export const UNREGULATED: { id: string; name: string; aliases: string[]; unit: Unit }[] = [
  { id: 'hardness', name: 'Hardness', aliases: ['hardness', 'hardness, total', 'total hardness', 'hardness as caco3'], unit: 'mg/L' },
  { id: 'sodium', name: 'Sodium', aliases: ['sodium', 'sodium, total'], unit: 'mg/L' },
  { id: 'iron', name: 'Iron', aliases: ['iron', 'iron, total'], unit: 'mg/L' },
  { id: 'manganese', name: 'Manganese', aliases: ['manganese', 'manganese, total'], unit: 'mg/L' },
  { id: 'sulfate', name: 'Sulfate', aliases: ['sulfate', 'sulphate'], unit: 'mg/L' },
  { id: 'chloride', name: 'Chloride', aliases: ['chloride'], unit: 'mg/L' },
  { id: 'coliform', name: 'Total coliform', aliases: ['total coliform', 'total coliforms', 'coliform, total', 'total coliform bacteria', 'tcr'], unit: 'P/A' },
];
export const COMPONENTS: Record<string, string[]> = {
  'radium-226': ['radium-226', 'radium 226', 'ra-226'], 'radium-228': ['radium-228', 'radium 228', 'ra-228'],
  chloroform: ['chloroform', 'trichloromethane'], bromodichloromethane: ['bromodichloromethane', 'dichlorobromomethane'],
  dibromochloromethane: ['dibromochloromethane', 'chlorodibromomethane'], bromoform: ['bromoform', 'tribromomethane'],
  'monochloroacetic acid': ['monochloroacetic acid', 'mcaa'], 'dichloroacetic acid': ['dichloroacetic acid', 'dcaa'],
  'trichloroacetic acid': ['trichloroacetic acid', 'tcaa'], 'monobromoacetic acid': ['monobromoacetic acid', 'mbaa'],
  'dibromoacetic acid': ['dibromoacetic acid', 'dbaa'],
};

export const byId = (id: string | null) => LIBRARY.find(c => c.id === id);
export const unregById = (id: string | null) => UNREGULATED.find(c => c.id === id);

const norm = (s: string) => s.toLowerCase().replace(/[*†#]/g, '').replace(/\s+/g, ' ').replace(/\s*\((µg|ug|mg|ng|pci)\/l\)|\s*\(pp[bmt]\)/g, '').replace(/^epa \d+(\.\d+)?\s*/, '').trim();
export function matchName(raw: string): string | null {
  const n = norm(raw);
  if (!n) return null;
  for (const c of LIBRARY) if (c.id === n || c.name.toLowerCase() === n || c.aliases.includes(n)) return c.id;
  for (const c of UNREGULATED) if (c.aliases.includes(n)) return c.id;
  for (const [k, al] of Object.entries(COMPONENTS)) if (al.includes(n)) return `part:${k}`;
  return null;
}

/** The unit a named item is held in once imported. */
export function targetUnit(id: string): Unit {
  if (id.startsWith('part:')) return id.startsWith('part:radium') ? 'pCi/L' : 'µg/L';
  return byId(id)?.ccrUnit ?? unregById(id)?.unit ?? 'other';
}

/** Lead's action level depends on when sampling ended. */
export const LEAD_CHANGE = '2027-11-01';
export function limitFor(c: Contaminant, lastDate: string): number | null {
  if (c.id === 'lead') return lastDate >= LEAD_CHANGE ? 10 : 15;
  return c.limit.value;
}

/** Library fields counted for honesty reporting. */
export function provenanceTally() {
  const t = { confirmed: 0, unverified: 0, limitsConfirmed: 0, limitsTotal: 0 };
  for (const c of LIBRARY) {
    for (const f of [c.limit, c.goal, c.typicalSource, c.health, c.traditionalMgL, c.statusNote]) {
      if (!f) continue;
      if (f.prov.status === 'read') t.confirmed++; else t.unverified++;
    }
    t.limitsTotal++; if (c.limit.prov.status === 'read') t.limitsConfirmed++;
  }
  return t;
}
