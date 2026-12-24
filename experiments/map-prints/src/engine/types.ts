import type { FontKey } from './text';
export interface TypeSet { id: string; name: string; note: string; display: FontKey; body: FontKey; strong: FontKey; figures: FontKey; caps: boolean; displayTrack: number; bodyTrack: number; /** optical size correction for body */ bodyScale: number }
export const TYPESETS: TypeSet[] = [
  { id: 'poster', name: 'Hoarding', note: 'League Gothic with Barlow Condensed', display: 'league', body: 'barlow', strong: 'barlowBold', figures: 'barlow', caps: true, displayTrack: 0.005, bodyTrack: 0.02, bodyScale: 1.08 },
  { id: 'survey', name: 'Survey', note: 'Old Standard, roman and italic', display: 'oldstandard', body: 'oldstandardItalic', strong: 'oldstandardBold', figures: 'oldstandard', caps: false, displayTrack: 0, bodyTrack: 0, bodyScale: 1.05 },
  { id: 'signal', name: 'Signal', note: 'Syne with Martian Mono', display: 'syne', body: 'martian', strong: 'martian', figures: 'martian', caps: false, displayTrack: -0.02, bodyTrack: -0.02, bodyScale: 0.78 },
  { id: 'depot', name: 'Depot', note: 'Archivo Black with Familjen Grotesk', display: 'archivo', body: 'familjen', strong: 'familjenBold', figures: 'familjen', caps: false, displayTrack: -0.02, bodyTrack: 0, bodyScale: 0.95 },
  { id: 'fairground', name: 'Fairground', note: 'Bevan with Barlow Condensed', display: 'slab', body: 'barlow', strong: 'barlowBold', figures: 'barlow', caps: false, displayTrack: 0, bodyTrack: 0.015, bodyScale: 1.08 },
  { id: 'cabin', name: 'Cabin', note: 'Jost, light capitals set wide', display: 'jostLight', body: 'jost', strong: 'jostBold', figures: 'jost', caps: true, displayTrack: 0.14, bodyTrack: 0.02, bodyScale: 0.96 },
  { id: 'letter', name: 'Letter', note: 'Cormorant Garamond, roman and italic', display: 'cormorant', body: 'cormorantItalic', strong: 'cormorantBold', figures: 'cormorant', caps: false, displayTrack: -0.01, bodyTrack: 0.005, bodyScale: 1.2 },
  { id: 'vow', name: 'Vow', note: 'Pinyon Script with Cormorant', display: 'pinyon', body: 'cormorant', strong: 'cormorantBold', figures: 'cormorant', caps: false, displayTrack: 0, bodyTrack: 0.01, bodyScale: 1.18 },
  { id: 'atelier', name: 'Atelier', note: 'Bodoni Moda with Jost', display: 'bodoni', body: 'jost', strong: 'jostBold', figures: 'jost', caps: false, displayTrack: -0.015, bodyTrack: 0.02, bodyScale: 0.94 },
  { id: 'almanac', name: 'Almanac', note: 'IM Fell English, cast in the 1670s', display: 'fell', body: 'fellItalic', strong: 'fell', figures: 'fell', caps: false, displayTrack: 0, bodyTrack: 0.005, bodyScale: 1.08 },
  { id: 'gazette', name: 'Gazette', note: 'Instrument Serif with Instrument Sans', display: 'instrument', body: 'instrumentSans', strong: 'instrumentSansBold', figures: 'instrumentSans', caps: false, displayTrack: -0.02, bodyTrack: 0, bodyScale: 0.88 },
  { id: 'marquee', name: 'Marquee', note: 'Big Shoulders with Jost', display: 'shoulders', body: 'jost', strong: 'jostBold', figures: 'jost', caps: true, displayTrack: -0.005, bodyTrack: 0.02, bodyScale: 0.96 },
];
export const typeById = (id: string) => TYPESETS.find(t => t.id === id) ?? TYPESETS[0];
