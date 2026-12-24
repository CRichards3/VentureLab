import type { FontKey } from './text';
export interface TypeSet { id: string; name: string; note: string; display: FontKey; body: FontKey; strong: FontKey; figures: FontKey; caps: boolean; displayTrack: number; bodyTrack: number; /** optical size correction for body */ bodyScale: number }
export const TYPESETS: TypeSet[] = [
  { id: 'poster', name: 'Hoarding', note: 'League Gothic with Barlow Condensed', display: 'league', body: 'barlow', strong: 'barlowBold', figures: 'barlow', caps: true, displayTrack: 0.005, bodyTrack: 0.02, bodyScale: 1.08 },
  { id: 'survey', name: 'Survey', note: 'Old Standard, roman and italic', display: 'oldstandard', body: 'oldstandardItalic', strong: 'oldstandardBold', figures: 'oldstandard', caps: false, displayTrack: 0, bodyTrack: 0, bodyScale: 1.05 },
  { id: 'signal', name: 'Signal', note: 'Syne with Martian Mono', display: 'syne', body: 'martian', strong: 'martian', figures: 'martian', caps: false, displayTrack: -0.02, bodyTrack: -0.02, bodyScale: 0.78 },
  { id: 'depot', name: 'Depot', note: 'Archivo Black with Familjen Grotesk', display: 'archivo', body: 'familjen', strong: 'familjenBold', figures: 'familjen', caps: false, displayTrack: -0.02, bodyTrack: 0, bodyScale: 0.95 },
  { id: 'fairground', name: 'Fairground', note: 'Alfa Slab with Barlow Condensed', display: 'slab', body: 'barlow', strong: 'barlowBold', figures: 'barlow', caps: false, displayTrack: 0, bodyTrack: 0.015, bodyScale: 1.08 },
];
export const typeById = (id: string) => TYPESETS.find(t => t.id === id) ?? TYPESETS[0];
