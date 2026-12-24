import type { Contaminant, Prov, Sourced, Unit, Basis, LimitKind, Family } from './types';

export const URLS = {
  appAcornell: 'https://www.law.cornell.edu/cfr/text/40/appendix-A_to_subpart_O_of_part_141',
  appAecfr: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141',
  subpartO: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O',
  part141: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141',
  s153: 'https://www.law.cornell.edu/cfr/text/40/141.153',
  s156: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-O/section-141.156',
  s80: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-D/part-141/subpart-I/section-141.80',
  frCcr: 'https://www.federalregister.gov/documents/2024/05/24/2024-10919/national-primary-drinking-water-regulations-consumer-confidence-reports',
  frLcri: 'https://www.federalregister.gov/documents/2024/10/30/2024-23549/national-primary-drinking-water-regulations-for-lead-and-copper-improvements-lcri',
  crosswalk: 'https://www.epa.gov/system/files/documents/2026-01/revised-ccr-rule-crosswalk-jan-2026.pdf',
  pfasRescind: 'https://www.epa.gov/sdwa/proposed-pfas-rescission-rule',
  pfasExtend: 'https://www.epa.gov/sdwa/proposed-pfoa-and-pfos-compliance-extension-rule',
  mass: 'https://www.mass.gov/info-details/consumer-confidence-reports',
  fr1998: 'https://www.govinfo.gov/content/pkg/FR-1998-08-19/html/98-22056.htm',
  reqInfo: 'https://www.epa.gov/sites/default/files/documents/CCR_Required_Info_Summary.pdf',
  ccrDeck: 'https://www.epa.gov/system/files/documents/2025-05/ccr-presentation_may-2025.pdf',
  dbpr: 'https://www.epa.gov/system/files/documents/2024-05/202404-dbpr-101-final.pdf',
};

const ok = (url: string, note?: string): Prov => ({ status: 'search-confirmed', url, note });
const no = (note = 'From general knowledge. Check against Appendix A to Subpart O.'): Prov => ({ status: 'unverified', note });
const S = <T,>(value: T, prov: Prov): Sourced<T> => ({ value, prov });

interface Row {
  id: string; name: string; formal?: string; group: Contaminant['group']; al: string[];
  u: Unit; fam?: Family; basis?: Basis; kind?: LimitKind;
  lim: number | null; goal: number | null; p: Prov; pg?: Prov;
  trad?: Sourced<number>; dec?: number; limitText?: string;
  src: string; ps?: Prov; health: string; components?: string[]; acute?: boolean; note?: Sourced<string>;
}
const C = URLS.appAcornell, A = URLS.appAecfr, O = URLS.subpartO, P = URLS.part141;

const rows: Row[] = [
  { id: 'ecoli', name: 'E. coli bacteria', group: 'Germs', al: ['e. coli', 'e.coli', 'e coli', 'escherichia coli', 'fecal coliform'], u: 'P/A', fam: 'presence', basis: 'ecoli', kind: 'MCL', lim: null, goal: 0, p: ok(O, 'The search result described the entry: a routine sample and its repeat are both total-coliform positive and one is E. coli positive, or required repeat sampling was not done.'), pg: no(), limitText: 'See note', acute: true,
    src: 'Human and animal waste', ps: no(), health: 'E. coli in water is a sign that it may be contaminated with human or animal waste. Germs in that waste can cause diarrhea, cramps, nausea and headaches, and can be more dangerous for infants, young children, older people and people with weakened immune systems.' },
  { id: 'turbidity', name: 'Cloudiness', formal: 'turbidity', group: 'Germs', al: ['turbidity', 'cloudiness', 'turbidity, filtered', 'cfe turbidity'], u: 'NTU', fam: 'turbidity', basis: 'turbidity', kind: 'TT', lim: null, goal: null, p: no('Limits depend on the filtration technology. Take them from your permit or state letter.'), limitText: 'Treatment rule',
    src: 'Soil runoff', ps: no(), health: 'Cloudy water has no health effects by itself, but it can get in the way of disinfection and may be a sign that disease-causing germs are present.' },
  { id: 'alpha', name: 'Alpha emitters', formal: 'Gross alpha particle activity', group: 'Radioactive', al: ['gross alpha', 'alpha emitters', 'gross alpha particle activity', 'alpha, gross', 'gross alpha (excl. radon & u)', 'adjusted gross alpha'], u: 'pCi/L', fam: 'activity', lim: 15, goal: 0, p: ok(A), src: 'Natural deposits wearing away', ps: ok(A), health: 'Some minerals give off alpha radiation. Drinking water above this limit for many years may raise the risk of cancer.' },
  { id: 'radium', name: 'Combined radium', formal: 'radium-226 and 228', group: 'Radioactive', al: ['combined radium', 'radium 226/228', 'combined radium (-226 & -228)', 'radium-226/228', 'radium, combined (226, 228)', 'ra-226 + ra-228', 'radium 226 + 228'], components: ['radium-226', 'radium-228'], u: 'pCi/L', fam: 'activity', lim: 5, goal: 0, p: ok(C), src: 'Natural deposits wearing away', ps: no(), health: 'Drinking water with radium above this limit for many years may raise the risk of cancer.' },
  { id: 'uranium', name: 'Uranium', group: 'Radioactive', al: ['uranium', 'uranium, total', 'combined uranium', 'uranium (total)'], u: 'µg/L', lim: 30, goal: 0, p: ok(C), src: 'Natural deposits wearing away', ps: no(), health: 'Drinking water with uranium above this limit for many years may raise the risk of cancer and may harm the kidneys.' },
  { id: 'antimony', name: 'Antimony', group: 'Metals and minerals', al: ['antimony', 'antimony, total', 'sb'], u: 'µg/L', lim: 6, goal: 6, p: ok(C), src: 'Refineries, fire retardants, ceramics, electronics and solder', ps: no(), health: 'Over many years above this limit, some people may have raised blood cholesterol and lower blood sugar.' },
  { id: 'arsenic', name: 'Arsenic', group: 'Metals and minerals', al: ['arsenic', 'arsenic, total', 'arsenic (total)', 'as, total', 'total arsenic'], u: 'µg/L', lim: 10, goal: 0, p: ok(C), trad: S(0.01, ok(URLS.crosswalk)), src: 'Natural deposits wearing away; runoff from orchards; glass and electronics waste', ps: no(), health: 'Over many years above this limit, some people may have skin damage or problems with blood circulation, and may have a higher risk of cancer.' },
  { id: 'barium', name: 'Barium', group: 'Metals and minerals', al: ['barium', 'barium, total', 'ba'], u: 'mg/L', lim: 2, goal: 2, p: ok(C), src: 'Drilling waste; metal refineries; natural deposits wearing away', ps: no(), health: 'Over many years above this limit, some people may have raised blood pressure.' },
  { id: 'beryllium', name: 'Beryllium', group: 'Metals and minerals', al: ['beryllium', 'beryllium, total'], u: 'µg/L', lim: 4, goal: 4, p: ok(A), src: 'Metal refineries, coal burning, electrical, aerospace and defense industries', ps: no('The search result says "industrial discharges" only.'), health: 'Over many years above this limit, some people may develop intestinal lesions.' },
  { id: 'cadmium', name: 'Cadmium', group: 'Metals and minerals', al: ['cadmium', 'cadmium, total'], u: 'µg/L', lim: 5, goal: 5, p: ok(P), src: 'Corroding galvanized pipes; natural deposits; metal refineries; waste batteries and paints', ps: no(), health: 'Over many years above this limit, some people may have kidney damage.' },
  { id: 'chromium', name: 'Chromium', formal: 'total', group: 'Metals and minerals', al: ['chromium', 'chromium, total', 'total chromium', 'chromium (total)'], u: 'µg/L', lim: 100, goal: 100, p: ok(A), src: 'Steel and pulp mills; natural deposits wearing away', ps: no('The search result confirmed natural deposits only.'), health: 'Over many years well above this limit, some people may have allergic skin reactions.' },
  { id: 'cyanide', name: 'Cyanide', group: 'Metals and minerals', al: ['cyanide', 'cyanide, free', 'free cyanide'], u: 'µg/L', lim: 200, goal: 200, p: ok(C), src: 'Steel, metal, plastic and fertilizer factories', ps: ok(C), health: 'Over many years above this limit, some people may have nerve damage or thyroid problems.' },
  { id: 'fluoride', name: 'Fluoride', group: 'Metals and minerals', al: ['fluoride', 'fluoride, total'], u: 'mg/L', lim: 4, goal: 4, p: ok(C), dec: 1, src: 'Natural deposits; added to water to protect teeth; fertilizer and aluminum factories', ps: ok(C), health: 'Over many years above this limit, some people may get bone disease, with pain and tender bones. In children, half this limit or more can cause mottled teeth.' },
  { id: 'mercury', name: 'Mercury', formal: 'inorganic', group: 'Metals and minerals', al: ['mercury', 'mercury, total', 'mercury (inorganic)'], u: 'µg/L', lim: 2, goal: 2, p: ok(O), src: 'Natural deposits; refineries and factories; runoff from landfills and cropland', ps: no(), health: 'Over many years well above this limit, some people may have kidney damage.' },
  { id: 'nitrate', name: 'Nitrate', formal: 'measured as nitrogen', group: 'Metals and minerals', al: ['nitrate', 'nitrate as n', 'nitrate-n', 'nitrate (as n)', 'nitrate nitrogen', 'no3-n', 'nitrate as no3', 'nitrate (as no3)', 'nitrate-no3'], u: 'mg/L', lim: 10, goal: 10, p: ok(O), acute: true, src: 'Fertilizer runoff; leaking septic tanks and sewage; natural deposits', ps: no(), health: 'Babies under six months old who drink water with nitrate above this limit could become seriously ill and, without treatment, may die. Signs include shortness of breath and blue baby syndrome.' },
  { id: 'nitrite', name: 'Nitrite', formal: 'measured as nitrogen', group: 'Metals and minerals', al: ['nitrite', 'nitrite as n', 'nitrite-n', 'nitrite (as n)', 'no2-n'], u: 'mg/L', lim: 1, goal: 1, p: ok(O), acute: true, src: 'Fertilizer runoff; leaking septic tanks and sewage; natural deposits', ps: no(), health: 'Babies under six months old who drink water with nitrite above this limit could become seriously ill and, without treatment, may die. Signs include shortness of breath and blue baby syndrome.' },
  { id: 'selenium', name: 'Selenium', group: 'Metals and minerals', al: ['selenium', 'selenium, total'], u: 'µg/L', lim: 50, goal: 50, p: ok(C), src: 'Petroleum and metal refineries; natural deposits; mines', ps: no(), health: 'Over many years above this limit, some people may lose hair or fingernails, or have numb fingers and toes or circulation problems.' },
  { id: 'thallium', name: 'Thallium', group: 'Metals and minerals', al: ['thallium', 'thallium, total'], u: 'µg/L', lim: 2, goal: 0.5, p: ok(C), src: 'Ore processing; electronics, glass and drug factories', ps: no(), health: 'Over many years above this limit, some people may have hair loss, changes in their blood, or kidney, intestine or liver problems.' },
  { id: 'chlorine', name: 'Chlorine', group: 'Disinfectants and by-products', al: ['chlorine', 'free chlorine', 'chlorine, free', 'chlorine residual', 'total chlorine', 'chlorine residual, free', 'free chlorine residual', 'cl2 residual', 'residual chlorine'], u: 'mg/L', basis: 'raa-system', kind: 'MRDL', lim: 4, goal: 4, p: ok(A), dec: 1, src: 'Added to kill germs', ps: ok(A), health: 'Some people who use water with chlorine well above this limit could have irritated eyes and nose, or stomach discomfort.' },
  { id: 'chloramines', name: 'Chloramines', group: 'Disinfectants and by-products', al: ['chloramines', 'chloramine', 'monochloramine'], u: 'mg/L', basis: 'raa-system', kind: 'MRDL', lim: 4, goal: 4, p: no(), dec: 1, src: 'Added to kill germs', ps: no(), health: 'Some people who use water with chloramines well above this limit could have irritated eyes and nose, stomach discomfort or anemia.' },
  { id: 'tthm', name: 'Total trihalomethanes', formal: 'TTHMs', group: 'Disinfectants and by-products', al: ['tthm', 'tthms', 'total trihalomethanes', 'trihalomethanes, total', 'total thm', 'total thms', 'tthm (total trihalomethanes)', 'trihalomethanes'], components: ['chloroform', 'bromodichloromethane', 'dibromochloromethane', 'bromoform'], u: 'µg/L', basis: 'lraa', lim: 80, goal: null, p: ok(C), trad: S(0.08, ok(URLS.dbpr)), src: 'Forms when chlorine reacts with natural material in the water', ps: no(), health: 'Over many years above this limit, some people may have problems with their liver, kidneys or central nervous system, and may have a higher risk of cancer.' },
  { id: 'haa5', name: 'Haloacetic acids', formal: 'HAA5', group: 'Disinfectants and by-products', al: ['haa5', 'haa', 'haas', 'haloacetic acids', 'haloacetic acids (haa5)', 'total haa5', 'total haloacetic acids', 'haa5, total', 'haloacetic acids (five)'], components: ['monochloroacetic acid', 'dichloroacetic acid', 'trichloroacetic acid', 'monobromoacetic acid', 'dibromoacetic acid'], u: 'µg/L', basis: 'lraa', lim: 60, goal: null, p: ok(P), trad: S(0.06, ok(URLS.dbpr)), src: 'Forms when chlorine reacts with natural material in the water', ps: no(), health: 'Over many years above this limit, some people may have a higher risk of cancer.' },
  { id: 'lead', name: 'Lead', group: 'Lead and copper', al: ['lead', 'lead, total', 'pb', 'lead (total)', 'lead, 1st draw', 'lead first draw'], u: 'µg/L', basis: 'p90', kind: 'AL', lim: 15, goal: 0, p: ok(URLS.frLcri, '0.015 mg/L until November 1, 2027, then 0.010 mg/L. The search result showed that current Appendix A already prints AL = 10.'), pg: ok(C), trad: S(0.015, ok(URLS.frLcri)), src: 'Corroding household plumbing and service lines; natural deposits', ps: no(), health: 'Lead can cause serious health problems for people of all ages, especially pregnant people, babies (fed by formula or breast milk) and young children. It can affect learning and behavior in children, and the heart, blood pressure, kidneys and nerves in adults.' },
  { id: 'copper', name: 'Copper', group: 'Lead and copper', al: ['copper', 'copper, total', 'cu', 'copper (total)', 'copper, 1st draw', 'copper first draw'], u: 'mg/L', basis: 'p90', kind: 'AL', lim: 1.3, goal: 1.3, p: ok(A), dec: 1, src: 'Corroding household plumbing; natural deposits', ps: ok(A), health: 'Over a short time above this level, some people may have stomach or intestinal distress. Over many years, some may have liver or kidney damage. People with Wilson’s disease should ask their doctor.' },
  { id: 'pfoa', name: 'PFOA', formal: 'Perfluorooctanoic acid', group: 'PFAS', al: ['pfoa', 'perfluorooctanoic acid', 'perfluorooctanoic acid (pfoa)'], u: 'ng/L', lim: 4, goal: 0, p: ok(URLS.pfasExtend), pg: ok(C), trad: S(0.000004, ok(C)), dec: 1, src: 'Factories, firefighting foam and some household products', ps: no(), health: 'Over many years above this limit, some people may have a higher risk of cancer, and of heart, immune, liver and developmental problems.',
    note: S('Limit of 4.0 ppt stands; the date to meet it is April 26, 2029. EPA proposed in May 2026 to let systems apply for two more years. No final rule was found as of October 18, 2026.', ok(URLS.pfasExtend)) },
  { id: 'pfos', name: 'PFOS', formal: 'Perfluorooctanesulfonic acid', group: 'PFAS', al: ['pfos', 'perfluorooctanesulfonic acid', 'perfluorooctanesulfonic acid (pfos)', 'perfluorooctane sulfonate'], u: 'ng/L', lim: 4, goal: 0, p: ok(URLS.pfasExtend), pg: ok(URLS.pfasExtend), dec: 1, src: 'Factories, firefighting foam and some household products', ps: no(), health: 'Over many years above this limit, some people may have a higher risk of cancer, and of heart, immune, liver and developmental problems.',
    note: S('Limit of 4.0 ppt stands; the date to meet it is April 26, 2029. EPA proposed in May 2026 to let systems apply for two more years. No final rule was found as of October 18, 2026.', ok(URLS.pfasExtend)) },
  ...(['pfhxs|PFHxS|Perfluorohexanesulfonic acid', 'pfna|PFNA|Perfluorononanoic acid', 'hfpo-da|HFPO-DA (GenX)|Hexafluoropropylene oxide dimer acid'] as const).map((t): Row => {
    const [id, name, formal] = t.split('|') as [string, string, string];
    return { id, name, formal, group: 'PFAS', al: [id, name.toLowerCase(), formal.toLowerCase(), `${formal.toLowerCase()} (${id})`, ...(id === 'hfpo-da' ? ['genx', 'hfpo-da'] : [])], u: 'ng/L', lim: 10, goal: 10, p: no('EPA proposed in May 2026 to withdraw this limit. Check whether it still applies.'), dec: 0, src: 'Factories, firefighting foam and some household products', ps: no(), health: 'Over many years above this limit, some people may have a higher risk of health problems, including thyroid, liver or developmental effects.',
      note: S('EPA proposed in May 2026 to withdraw this limit. Comments closed July 20, 2026. No final rule was found as of October 18, 2026.', ok(URLS.pfasRescind)) };
  }),
  { id: 'atrazine', name: 'Atrazine', group: 'Industrial and farm chemicals', al: ['atrazine'], u: 'µg/L', lim: 3, goal: 3, p: ok(P), src: 'Runoff of weed killer used on row crops', ps: ok(P), health: 'Over many years well above this limit, some people may have heart or reproductive problems.' },
  { id: 'pce', name: 'Tetrachloroethylene', formal: 'PCE', group: 'Industrial and farm chemicals', al: ['tetrachloroethylene', 'pce', 'tetrachloroethene', 'perchloroethylene'], u: 'µg/L', lim: 5, goal: 0, p: ok(P), src: 'Factories and dry cleaners', ps: ok(P), health: 'Over many years above this limit, some people may have liver problems and a higher risk of cancer.' },
  { id: 'tce', name: 'Trichloroethylene', formal: 'TCE', group: 'Industrial and farm chemicals', al: ['trichloroethylene', 'tce', 'trichloroethene'], u: 'µg/L', lim: 5, goal: 0, p: ok(A), src: 'Metal degreasing sites and factories', ps: ok(A), health: 'Over many years above this limit, some people may have liver problems and a higher risk of cancer.' },
  { id: 'benzene', name: 'Benzene', group: 'Industrial and farm chemicals', al: ['benzene'], u: 'µg/L', lim: 5, goal: 0, p: no(), src: 'Factories; leaking fuel tanks and landfills', ps: no(), health: 'Over many years above this limit, some people may have anemia or fewer blood platelets, and a higher risk of cancer.' },
  { id: 'vinyl-chloride', name: 'Vinyl chloride', group: 'Industrial and farm chemicals', al: ['vinyl chloride'], u: 'µg/L', lim: 2, goal: 0, p: no(), src: 'PVC pipe; plastics factories', ps: no(), health: 'Over many years above this limit, some people may have a higher risk of cancer.' },
  { id: 'carbofuran', name: 'Carbofuran', group: 'Industrial and farm chemicals', al: ['carbofuran'], u: 'µg/L', lim: 40, goal: 40, p: ok(A), pg: no(), trad: S(0.04, ok(A)), src: 'Soil fumigant used on rice and alfalfa', ps: no(), health: 'Over many years above this limit, some people may have problems with their blood, nervous or reproductive systems.' },
  { id: 'dbcp', name: 'DBCP', formal: 'Dibromochloropropane', group: 'Industrial and farm chemicals', al: ['dbcp', 'dibromochloropropane', '1,2-dibromo-3-chloropropane'], u: 'ng/L', lim: 200, goal: 0, p: ok(A), pg: no(), trad: S(0.0002, ok(A)), src: 'Soil fumigant used on soybeans, cotton, pineapples and orchards', ps: no(), health: 'Over many years above this limit, some people may have reproductive problems and a higher risk of cancer.' },
];

export const LIBRARY: Contaminant[] = rows.map(r => ({
  id: r.id, name: r.name, formal: r.formal, group: r.group, aliases: r.al, family: r.fam ?? 'mass', ccrUnit: r.u,
  basis: r.basis ?? 'single', limitKind: r.kind ?? 'MCL',
  limit: S(r.lim, r.p), limitText: r.limitText, goal: S(r.goal, r.pg ?? r.p),
  traditionalMgL: (r.fam ?? 'mass') === 'mass' && r.lim !== null
    ? r.trad ?? S(Number((r.lim / ({ 'mg/L': 1, 'µg/L': 1e3, 'ng/L': 1e6 } as Record<string, number>)[r.u]).toPrecision(6)), no('Worked out from the report-unit limit, not read from the rule.'))
    : undefined,
  limitDecimals: r.dec ?? 0,
  typicalSource: S(r.src, r.ps ?? r.p),
  healthParaphrase: S(r.health, no('Paraphrase. Replace with the official Appendix A wording.')),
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
    for (const f of [c.limit, c.goal, c.typicalSource, c.healthParaphrase, c.traditionalMgL, c.statusNote]) {
      if (!f) continue;
      if (f.prov.status === 'search-confirmed') t.confirmed++; else t.unverified++;
    }
    t.limitsTotal++; if (c.limit.prov.status === 'search-confirmed') t.limitsConfirmed++;
  }
  return t;
}
