import type { LL, } from '../engine/geo';
import type { Track, UnitSystem } from '../engine/track';
import type { City } from '../data/world';
export type CompId = 'blockwork' | 'nightflight' | 'curtain' | 'strata' | 'hachure' | 'overlap' | 'oneline' | 'lettered' | 'kilometres';
export interface MapView { /** offset of the view centre from the dataset centre, m */ cx: number; cy: number; /** metres across the sheet */ span: number }
export interface Trio { placeId: string; label: string; spot?: LL }
export interface Design {
  comp: CompId; palette: string; type: string; size: string;
  title: string; subtitle: string; date: string; inscription: string;
  placeId: string; view: MapView; spot: LL; marker: boolean;
  crop: 'bleed' | 'roundel' | 'arch'; colourBy: 'bearing' | 'distance' | 'size';
  heading: number; colourShift: number;
  terrainId: string; tview: MapView;
  unit: UnitSystem; showRoute: boolean;
  trio: [Trio, Trio, Trio];
  stops: City[];
}
export interface RouteInput { track: Track; sample: boolean }
