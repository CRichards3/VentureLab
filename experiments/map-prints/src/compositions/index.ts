import type { Scene } from '../engine/scene';
import { blockwork } from './blockwork'; import { nightflight } from './nightflight'; import { curtain } from './curtain'; import { strata } from './strata'; import { hachure } from './hachure';
import { overlap } from './overlap'; import { oneline } from './oneline'; import { lettered } from './lettered'; import { kilometres } from './kilometres';
import type { CompId, Design, RouteInput } from './design';
export type Subject = 'place' | 'route' | 'terrain' | 'trio' | 'trip';
export interface CompInfo { id: CompId; name: string; subject: Subject; line: string; good: string }
export const COMPS: CompInfo[] = [
  { id: 'blockwork', name: 'Blockwork', subject: 'place', line: 'Every city block a solid tile, coloured by the bearing it was built on', good: 'Hometowns, first flats' },
  { id: 'nightflight', name: 'Night flight', subject: 'place', line: 'The streets as lights from a plane window, under that night’s moon', good: 'First dates, weddings' },
  { id: 'lettered', name: 'Lettered', subject: 'place', line: 'The name fills the sheet and the map shows through it', good: 'Hometowns, new homes' },
  { id: 'overlap', name: 'Overlap', subject: 'trio', line: 'Two places as two discs, and a third where they meet', good: 'Couples, weddings' },
  { id: 'curtain', name: 'Curtain', subject: 'route', line: 'Your route stood up as a wall: height is height, colour is pace', good: 'Marathons, rides' },
  { id: 'kilometres', name: 'Kilometres', subject: 'route', line: 'The route cut at every split and laid out as specimens', good: 'Marathons, long walks' },
  { id: 'strata', name: 'Strata', subject: 'terrain', line: 'The ground as cut paper, one sheet per height band', good: 'Hikes, summits' },
  { id: 'hachure', name: 'Hachure', subject: 'terrain', line: 'Pen strokes that run downhill, fatter where it is steeper', good: 'Hikes, summits' },
  { id: 'oneline', name: 'One line', subject: 'trip', line: 'Each leg gets a strip map, joined into a single unbroken line', good: 'Trips, honeymoons' },
];
export const compById = (id: CompId) => COMPS.find(c => c.id === id)!;
export class NeedsRoute extends Error {}
export function compose(d: Design, route: RouteInput | null): Scene {
  switch (d.comp) {
    case 'blockwork': return blockwork(d); case 'nightflight': return nightflight(d); case 'lettered': return lettered(d); case 'overlap': return overlap(d); case 'oneline': return oneline(d);
    case 'strata': return strata(d, route); case 'hachure': return hachure(d, route);
    case 'curtain': case 'kilometres': if (!route) throw new NeedsRoute('Drop in a GPX file, or open a sample, to draw this one.'); return d.comp === 'curtain' ? curtain(d, route) : kilometres(d, route);
  }
}
