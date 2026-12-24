import type { LL } from '../engine/geo';
import type { Shape } from '../engine/units';
import type { Track, UnitSystem } from '../engine/track';
import type { City } from '../data/world';

export type CompId =
  | 'blockwork' | 'nightflight' | 'curtain' | 'strata' | 'hachure' | 'overlap' | 'oneline' | 'lettered' | 'kilometres'
  | 'fineline' | 'ripple' | 'homeward' | 'throughline' | 'doorstep' | 'lamplight' | 'surveyor' | 'tideline' | 'relief' | 'outlook' | 'ferry';
export interface MapView { /** offset of the view centre from the dataset centre, m */ cx: number; cy: number; /** metres across the short side of the sheet; 0 = fit the subject */ span: number; /** measure cx, cy from the design's spot instead (lakes, whose centre is not known until they are fetched) */ on?: 'spot' }
export interface Trio { placeId: string; label: string; spot?: LL; /** shown beside the label where the drawing has room */ date?: string }
export type MarkerStyle = 'dot' | 'ring' | 'heart' | 'house' | 'dock' | 'canoe' | 'cross' | 'none';
export interface Marker extends LL { style: MarkerStyle; label: string }
export type FrameId = 'none' | 'hairline' | 'double' | 'mat' | 'neatline';
export type Line = 'title' | 'subtitle' | 'date' | 'note' | 'coords';
export const MAX_MARKERS = 3;

/** Everything a print is made of. Plain JSON: it can be saved, sent and drawn again. */
export interface Design {
  comp: CompId; palette: string; type: string; size: string; shape: Shape; frame: FrameId;
  /** a finish offered by some drawings; empty = its usual one */ variant: string;
  title: string; subtitle: string; date: string; inscription: string;
  /** lines switched off stay typed but are not printed */ hide: Partial<Record<Line, boolean>>;
  placeId: string; view: MapView; /** the point the print is about: coordinates, light and distances start here */ spot: LL; markers: Marker[];
  crop: 'bleed' | 'roundel' | 'arch'; colourBy: 'bearing' | 'distance' | 'size';
  heading: number; colourShift: number;
  terrainId: string; tview: MapView;
  lakeId: string; lview: MapView;
  unit: UnitSystem; showRoute: boolean;
  /** set while a frame is being drawn: the size left for the picture, mm */ sheet?: { w: number; h: number };
  trio: [Trio, Trio, Trio];
  stops: City[];
}
export interface RouteInput { track: Track; sample: boolean }
