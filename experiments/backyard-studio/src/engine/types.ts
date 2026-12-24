/** All lengths are decimal feet. Drawing coordinates: x grows right, y grows down, origin = top-left yard corner. */
export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Kind = 'patio' | 'path' | 'lawn' | 'bed' | 'tree' | 'firepit' | 'dining' | 'seating' | 'pergola';
export type Material = 'pavers' | 'flagstone' | 'concrete' | 'gravel';
export type Fire = 'gas' | 'portable' | 'wood';
export type Seat = 'chair' | 'sofa' | 'bench';
export type Shape = 'rect' | 'ellipse';

export interface Item {
  id: string;
  kind: Kind;
  shape: Shape;
  /** centre */
  x: number;
  y: number;
  w: number;
  h: number;
  /** degrees clockwise */
  rot: number;
  material?: Material;
  fire?: Fire;
  seat?: Seat;
  seats?: number;
  /** already on site: drawn and checked, never priced */
  existing?: boolean;
  /** items sharing a group id move together */
  group?: string;
  note?: string;
}

export interface House {
  side: Side;
  /** distance along that edge (from left, or from top) to where the wall begins */
  start: number;
  length: number;
  /** how far the house projects into the drawn yard */
  projection: number;
  /** door centre, measured from the start of the wall */
  door: number;
}

export interface SiteFacts {
  gateWidthIn: number | null;
  existingSurface: string;
  slope: string;
  drainage: string;
  utilities: string;
  hoa: string;
  notes: string;
}

export interface Site {
  width: number;
  depth: number;
  house: House;
  fences: Record<Side, boolean>;
  /** compass bearing of the top of the drawing, degrees clockwise from north */
  northDeg: number;
  facts: SiteFacts;
}

export interface Preferences {
  budget: number;
  diners: 0 | 4 | 6 | 8;
  fire: Fire | 'none';
  loungeSeats: number;
  surface: Material;
  planting: 'light' | 'medium' | 'full';
}

export interface FireRule {
  structure: number;
  fence: number;
  overhead: number;
  seat: number;
}

export interface Guidance {
  walkway: number;
  chairPull: number;
  fire: Record<Fire, FireRule>;
}

export interface Specs {
  baseIn: number;
  sandIn: number;
  paverIn: number;
  concreteIn: number;
  gravelTopIn: number;
  mulchIn: number;
  wastePct: number;
  flagWastePct: number;
  /** loose volume ordered per compacted volume */
  compaction: number;
  sqftPerPlant: number;
}

export interface Range { low: number; likely: number; high: number }

export interface Allowance extends Range { id: string; label: string }

export interface Alternative { id: string; name: string; items: Item[]; notes: string[] }

export interface Bid {
  id: string;
  name: string;
  /** scope line key -> price; null = not quoted */
  prices: Record<string, number | null>;
  /** extra charges the contractor listed that are not in the scope */
  extras: number;
  answers: Record<string, string>;
}

export interface Project {
  version: 1;
  name: string;
  site: Site;
  prefs: Preferences;
  guidance: Guidance;
  specs: Specs;
  /** overrides by cost key */
  costs: Record<string, Range>;
  allowances: Allowance[];
  contingencyPct: number;
  includeFurniture: boolean;
  alternatives: Alternative[];
  activeId: string;
  bids: Bid[];
}

export interface Pt { x: number; y: number }
