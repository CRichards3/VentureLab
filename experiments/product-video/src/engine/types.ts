export type FactKind = 'measure' | 'dimension' | 'material' | 'feature' | 'inbox' | 'price' | 'offer' | 'variants';

/** Something the seller has told us. The only source any on-screen claim may point to. */
export interface Fact {
  id: string;
  kind: FactKind;
  label: string;
  value: string;
  /** How the seller knows: "own test, 12 Nov", "supplier data sheet"... */
  source?: string;
  /** Test condition or limit that changes what the number means. */
  condition?: string;
}

export type PhotoRole = 'hero' | 'variant' | 'detail' | 'inbox' | 'scene';
export interface Pt { x: number; y: number }

export interface Photo {
  id: string;
  name: string;
  src: string;
  role: PhotoRole;
  /** true when the file has a transparent background */
  cutout: boolean;
  /** 0..1 in the whole image; the part that must stay in frame when cropped */
  focal: Pt;
  /** Where on this photo a fact can be seen: fact id -> 0..1 position */
  pins?: Record<string, Pt>;
  /** Fact this photo illustrates (an in-the-box item, a material close-up) */
  factId?: string;
  /** For a hero: the same shot with the product switched on or open */
  altOf?: string;
}

export type SceneType = 'reveal' | 'number' | 'callouts' | 'scale' | 'macro' | 'variants' | 'box' | 'offer';
export type StyleId = 'poster' | 'datum' | 'set';
export type TransitionId = 'cut' | 'shove' | 'slats' | 'wipe' | 'dissolve' | 'blades';
export type LayoutId = 'a' | 'b';
export type RefId = 'card' | 'a4' | 'can' | 'tennis';

export interface Line {
  id: string;
  slot: string;
  text: string;
  /** smaller companion text, e.g. the label over a value */
  sub?: string;
  factIds: string[];
  /** Set when the seller takes responsibility for a line no fact supports. Void as soon as the wording changes. */
  confirmed?: { wording: string; note: string };
}

export interface Scene {
  id: string;
  type: SceneType;
  layout: LayoutId;
  duration: number;
  transition: TransitionId;
  photoIds: string[];
  /** zoom 1 = fit; x,y shift the focal point, 0..1 */
  crop: { x: number; y: number; zoom: number };
  ref?: RefId;
  lines: Line[];
}

export interface Brand { ground: string; ink: string; accent: string; font: FontId }
export type FontId = 'sofia' | 'familjen' | 'outfit' | 'newsreader' | 'zilla';

export interface Project {
  version: 1;
  id: string;
  fictional?: boolean;
  product: { name: string; brand: string; description: string };
  facts: Fact[];
  photos: Photo[];
  brand: Brand;
  style: StyleId;
  scenes: Scene[];
}

export interface Box { x: number; y: number; w: number; h: number }
export const W = 1080;
export const H = 1920;
export const FPS = 30;
