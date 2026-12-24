/** read: taken from, or compared with, the opened official page. unverified: not checked against one. */
export type ProvStatus = 'read' | 'unverified';
export interface Prov { status: ProvStatus; url?: string; note?: string }
export interface Sourced<T> { value: T; prov: Prov }

export type MassUnit = 'mg/L' | 'µg/L' | 'ng/L';
export type Unit = MassUnit | 'pCi/L' | 'NTU' | 'P/A' | 'other';
export type Family = 'mass' | 'activity' | 'turbidity' | 'presence' | 'other';
export type Basis = 'single' | 'lraa' | 'raa-system' | 'p90' | 'ecoli' | 'turbidity' | 'none';
export type LimitKind = 'MCL' | 'MRDL' | 'AL' | 'TT' | 'none';

export interface Contaminant {
  id: string;
  /** short name residents see */
  name: string;
  formal?: string;
  group: 'Germs' | 'Radioactive' | 'Metals and minerals' | 'Disinfectants and by-products' | 'PFAS' | 'Industrial and farm chemicals' | 'Lead and copper' | 'Not regulated';
  aliases: string[];
  family: Family;
  /** unit used in the report table */
  ccrUnit: Unit;
  basis: Basis;
  limitKind: LimitKind;
  /** limit in CCR units; null for treatment techniques */
  limit: Sourced<number | null>;
  limitText?: string;
  goal: Sourced<number | null>;
  /** limit as written in the CFR, mg/L (mass contaminants only) */
  traditionalMgL?: Sourced<number>;
  /** number of decimals the limit is stated to, used for rounding against the limit */
  limitDecimals: number;
  typicalSource: Sourced<string>;
  /** Appendix A health effects language, word for word */
  health: Sourced<string>;
  components?: string[];
  acute?: boolean;
  statusNote?: Sourced<string>;
}

export interface Result {
  id: string;
  line?: number;
  contaminantId: string | null;
  rawName: string;
  site: string;
  date: string | null;
  rawDate?: string;
  rawValue: string;
  rawUnit: string;
  unit: Unit | null;
  nd: boolean;
  /** numeric value in the unit as reported */
  reported: number | null;
  /** value in the contaminant's report unit; null when it cannot be converted */
  value: number | null;
  sigfigs: number;
  presence?: 'present' | 'absent';
  estimated?: boolean;
  asNO3?: boolean;
  /** user or importer decided not to use this row */
  excluded?: string;
  computedFrom?: string[];
  /** came from the built-in sample paste */
  demo?: boolean;
}

export type ViolationKind = 'mcl' | 'monitoring' | 'treatment' | 'reporting' | 'other';
export interface Violation {
  id: string;
  kind: ViolationKind;
  contaminantId: string | null;
  title: string;
  start: string;
  end: string;
  whatHappened: string;
  whatWeDid: string;
}

export interface WaterSource { name: string; kind: 'groundwater' | 'surface water' | 'purchased'; where: string }

export interface SystemProfile {
  name: string; pwsid: string; kind: string; population: number | null;
  contactName: string; contactTitle: string; phone: string; email: string; address: string; website: string;
  sources: WaterSource[]; treatment: string;
  filtersSurfaceWater: boolean;
  assessment: string; meetings: string; paperCopy: string; translation: string;
  leadEfforts: string; serviceLines: string;
  delivery: 'mail' | 'electronic' | 'waiver' | '';
}

export type YesNo = 'yes' | 'no' | '';
export interface QuestionAnswer { answer: YesNo; text: string }

/** `basis` is the standard text at the time of checking. If that changes (another year, another level), it has to be checked again. */
export interface OfficialText { text: string; checkedBy: string; checkedOn: string; basis?: string }

export interface Project {
  format: 'plainwater-project'; version: 1;
  sample: boolean;
  year: number;
  system: SystemProfile;
  results: Result[];
  violations: Violation[];
  /** contaminant id -> operator's explanation of why an over-limit result was not a violation */
  notViolation: Record<string, string>;
  questions: Record<string, QuestionAnswer>;
  official: Record<string, OfficialText>;
  valueChecks: Record<string, { by: string; on: string }>;
  /** check id -> the exact text that was acknowledged, so a changed result has to be looked at again */
  acknowledged: Record<string, string>;
  turbidityLowestPct: number | null;
  attestation: { by: string; on: string; tableCompared: boolean; stateRules: boolean };
  final: boolean;
  /** fingerprint of everything in the project when it was marked final */
  finalStamp?: string;
}

export interface Finding {
  contaminantId: string;
  basisUsed: string;
  level: number | null; levelText: string;
  low: number | null; high: number | null; rangeText: string;
  limit: number | null; limitText: string; goalText: string; unit: string;
  ratio: number | null;
  status: 'within' | 'above' | 'rounding' | 'nd' | 'no-limit' | 'judge';
  nSamples: number; nDetects: number; sites: string[];
  firstDate: string; lastDate: string; fromYear: number;
  sitesAboveAL?: number;
  workings: string[];
  lraaAbove?: { site: string; value: number }[];
  windowsIncomplete?: boolean;
  smallN?: boolean; interpolated?: { lower: number; upper: number };
  olderThanYear: boolean;
}
