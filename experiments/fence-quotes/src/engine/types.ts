export interface Pt { x: number; y: number }
export type GradeMethod = 'rack' | 'step';
export type TearOut = 'none' | 'wood' | 'chainlink' | 'vinyl' | 'other';
export interface Segment { id: string; slopePct: number; grade: GradeMethod; tearOut: TearOut }
/** points.length === segments.length + 1 when open, === segments.length when closed */
export interface Run { id: string; points: Pt[]; segments: Segment[]; closed: boolean }
export interface Gate { id: string; segmentId: string; /** start of segment to near gate post center, ft */ offset: number; /** clear opening, ft */ opening: number; kind: 'walk' | 'double' }
export type ObstacleKind = 'tree' | 'rock' | 'utility' | 'structure' | 'other';
export interface Obstacle { id: string; x: number; y: number; kind: ObstacleKind; note: string; extraHours: number }
export interface Background { dataUrl: string; w: number; h: number; ftPerPx: number; x: number; y: number; opacity: number; calibrated: boolean }
export interface Site { runs: Run[]; gates: Gate[]; obstacles: Obstacle[]; background: Background | null; lengthBasis: 'ground' | 'level'; frostDepthIn: number }

export type FenceKind = 'wood' | 'chainlink' | 'vinyl' | 'aluminum' | 'woodpanel' | 'splitrail';
export type WoodStyle = 'privacy' | 'board-on-board' | 'spaced';
export interface FenceSpec {
  systemId: string; kind: FenceKind; heightFt: number; maxSpacingFt: number;
  layoutMode: 'even' | 'full'; minBayFt: number;
  postWidthIn: number; gatePostWidthIn: number;
  holeDiaIn: number; gateHoleDiaIn: number; gravelIn: number; bagLb: 50 | 60 | 80;
  wastePct: number; concreteWastePct: number;
  // wood
  woodStyle: WoodStyle; species: 'pine' | 'cedar'; picketWidthIn: number; picketGapIn: number; overlapIn: number; rails: number; railStockFt: 8 | 16; capTrim: boolean;
  // chain link
  coating: 'galv' | 'black'; topRailStockFt: number;
  /** Supplier orders: posts split by how they are routed or punched, and gates as whole leaves in the widths a yard stocks. */
  orderDetail?: boolean;
  // Rules that differ by maker. Left out, the engine uses the older general rule, so saved jobs keep their numbers.
  /** Hole depth: baseIn, plus perFtIn for every foot of height above overFt. Never less than the frost depth. */
  embed?: { baseIn: number; overFt: number; perFtIn: number };
  /** How much of the post is in the ground when that is less than the hole depth (chain link). Frost still wins. */
  postInGroundIn?: number;
  /** Concrete stops this far below the surface. */
  concreteTopIn?: number;
  /** Hole width for chain link end and corner posts. */
  termHoleDiaIn?: number;
  /** How far one panel can angle to follow a slope, in inches of rise per bay. */
  rackIn?: number;
  /** Chain link: brace rail and truss rod at every terminal. Left out, they are added at 8 ft and over. */
  brace?: boolean;
  /** Pool job: order self-closing hinges and a pool latch in place of the standard parts. */
  poolGate?: boolean;
}
export interface FenceOption { id: string; tier: string; title: string; blurb: string; enabled: boolean; spec: FenceSpec; qtyOverrides: Record<string, number> }

export interface BookItem { id: string; group: string; label: string; unit: string; cents: number; sample: boolean }
export type PriceBook = Record<string, BookItem>;
export interface LaborRates { perPost: number; perGatePost: number; woodPerFt: number; bobFactor: number; vinylPerPanel: number; chainPerFt: number; chainPerTerminal: number; walkGate: number; doubleGate: number; tearPerFt: number; tearPerPost: number; setup: number; capPerFt: number }
export interface Rates {
  laborCentsPerHour: number; crewSize: number; hoursPerDay: number; labor: LaborRates;
  materialsTaxPct: number; overheadPct: number;
  profitMode: 'margin' | 'markup'; profitPct: number;
  minimumCents: number; roundToCents: number;
  customerTaxPct: number;
  tearFtPerLoad: number;
}
export interface ExtraLine { id: string; label: string; qty: number; unitCents: number }
export interface DepositStep { id: string; label: string; pct: number }
export interface Company { name: string; phone: string; email: string; address: string; license: string }
export interface Customer { name: string; phone: string; email: string; address: string; notes: string }
export interface ProposalText { number: string; date: string; validDays: number; scope: string; inclusions: string[]; exclusions: string[]; deposit: DepositStep[]; permitBy: 'customer' | 'contractor' | 'not-needed'; startWindow: string }
export interface Job {
  schema: 1; id: string; name: string; sample: boolean; createdAt: string; updatedAt: string;
  customer: Customer; site: Site; options: FenceOption[]; crewOptionId: string;
  extras: ExtraLine[]; book: PriceBook; rates: Rates; company: Company; proposal: ProposalText; locateTicket: string;
}

export interface Issue { level: 'error' | 'warn'; code: string; message: string; segmentId?: string; gateId?: string }
