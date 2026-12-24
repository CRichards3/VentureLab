export type Format = '9:16' | '4:5' | '1:1' | '16:9';
export type DirectionId = 'atelier' | 'kinetic' | 'datum' | 'salon' | 'parade' | 'circuit' | 'hearth' | 'bulletin';
export type PhotoRole = 'hero' | 'angle' | 'detail' | 'lifestyle' | 'variant';
export type SceneType = 'hero' | 'feature' | 'number' | 'detail' | 'views' | 'lifestyle' | 'offer';
export interface Pt { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface Photo {
  id: string; name: string;
  /** What the engine draws. For a cutout this is the transparent version. */
  src: string;
  /** The untouched upload, kept so the cutout can be redone and shown next to the ad. */
  original?: string;
  cutout: boolean; role: PhotoRole;
  /** Shown for variants ("Rust") and close-ups ("Brass knobs"). */
  label?: string;
  /** 0..1, stays in frame when the photo is cropped. */
  focal?: Pt;
}
/** A selling point. A leader line is only ever drawn when the seller has placed a pin. */
export interface Point { id: string; text: string; sub?: string; pin?: Pt & { photoId: string } }
export interface Spec { id: string; label: string; value: string; note?: string }
export interface Brief {
  brand: string; name: string; tagline: string; description: string;
  price: string; was?: string; offer?: string; cta: string; url?: string;
  points: Point[]; specs: Spec[];
  /** Real outer size, used by the measuring scene. */
  size?: { w?: string; h?: string };
}
export interface Look {
  direction: DirectionId; format: Format; duration: number; seed: number; music: boolean;
  /** Seller's own colours. Anything left out is taken from the hero photo. */
  primary?: string; accent?: string; logo?: string;
}
export interface Item { text: string; sub?: string; pin?: Pt; photoId?: string }
export interface Scene {
  id: string; type: SceneType; beats: number; variant: number;
  photoIds: string[];
  text: { kicker?: string; title?: string; body?: string; value?: string; unit?: string; note?: string; price?: string; was?: string; cta?: string; url?: string };
  items: Item[];
}
export interface Project {
  version: 2; id: string;
  /** Set on our own samples: says what is invented and where the photos come from. */
  demo?: string;
  brief: Brief; photos: Photo[]; look: Look; scenes: Scene[];
  /** Scenes were changed by hand, so new details no longer rebuild them on their own. */
  edited?: boolean;
  /** Answers to the claim check, by flag. */
  proof?: Record<string, string>;
}
export const FPS = 30;
export const FRAME: Record<Format, { W: number; H: number }> = { '9:16': { W: 1080, H: 1920 }, '4:5': { W: 1080, H: 1350 }, '1:1': { W: 1080, H: 1080 }, '16:9': { W: 1920, H: 1080 } };
