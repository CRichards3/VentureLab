import type { Scene } from '../engine/scene';
import { blockwork } from './blockwork'; import { nightflight } from './nightflight'; import { curtain } from './curtain'; import { strata } from './strata'; import { hachure } from './hachure';
import { overlap } from './overlap'; import { oneline } from './oneline'; import { lettered } from './lettered'; import { kilometres } from './kilometres';
import { fineline, LINE_LOOKS } from './fineline'; import { ripple, LAKE_LOOKS } from './ripple'; import { homeward } from './homeward'; import { throughline } from './throughline'; import { doorstep } from './doorstep';
import { lamplight } from './lamplight'; import { tideline } from './tideline'; import { relief } from './relief'; import { outlook } from './outlook'; import { ferry } from './ferry'; import { surveyor } from './surveyor'; import { framed } from './framed';
import { normaliseDesign } from './normalise';
import type { CompId, Design, RouteInput } from './design';
export type Subject = 'lake' | 'place' | 'route' | 'terrain' | 'trio' | 'trip';
export interface CompInfo { id: CompId; name: string; subject: Subject; line: string; good: string; /** finishes to choose from */ looks?: { id: string; name: string; line: string }[]; /** can carry a GPX line over the map */ route?: boolean }
export const COMPS: CompInfo[] = [
  { id: 'ripple', name: 'Lake', subject: 'lake', line: 'One lake, whole, with every cove and island', good: 'Cabins, family summers', looks: LAKE_LOOKS },
  { id: 'doorstep', name: 'Doorstep', subject: 'place', line: 'Every building near one door, printed solid', good: 'New homes', route: true },
  { id: 'homeward', name: 'Every way home', subject: 'place', line: 'The shortest walk to one crossing from every other corner', good: 'First dates, homes', looks: [{ id: '', name: 'Dark', line: 'Light on a dark sheet' }, { id: 'paper', name: 'Paper', line: 'Ink on a light sheet' }] },
  { id: 'throughline', name: 'Throughline', subject: 'trio', line: 'Two or three places, joined end to end by one real street from each', good: 'Couples, anniversaries', looks: [{ id: '', name: 'Three places', line: 'Met, engaged, married' }, { id: 'two', name: 'Two places', line: 'Yours and mine' }] },
  { id: 'lamplight', name: 'Lamplight', subject: 'place', line: 'The town in the dark, with one building lit', good: 'First dates, proposals' },
  { id: 'surveyor', name: 'Surveyor', subject: 'place', line: 'An engraved plate with ruled blocks and lined water', good: 'Weddings, hometowns' },
  { id: 'tideline', name: 'Tideline', subject: 'place', line: 'The coast with the sea stepping out from the shore', good: 'Beach houses, summers', route: true },
  { id: 'ferry', name: 'Late ferry', subject: 'terrain', line: 'Water and shaded slopes in three inks, with the boat’s way across', good: 'Honeymoons' },
  { id: 'outlook', name: 'Outlook', subject: 'terrain', line: 'The real skyline from one spot, ridge behind ridge', good: 'Cabins, park trips' },
  { id: 'relief', name: 'Lightfall', subject: 'terrain', line: 'Contours that catch the light on one side', good: 'Islands, summits', route: true },
  { id: 'fineline', name: 'Fine line', subject: 'place', line: 'Every street corner as one mark, or the streets as hairlines', good: 'Graduations, hometowns', looks: LINE_LOOKS, route: true },
  { id: 'blockwork', name: 'Blockwork', subject: 'place', line: 'Every city block a solid tile, coloured by the bearing it was built on', good: 'Hometowns, first flats' },
  { id: 'nightflight', name: 'Night flight', subject: 'place', line: 'The streets as lights from a plane window, under that night’s moon', good: 'First dates, weddings' },
  { id: 'lettered', name: 'Lettered', subject: 'place', line: 'The name fills the sheet and the map shows through it', good: 'Hometowns, new homes' },
  { id: 'overlap', name: 'Overlap', subject: 'trio', line: 'Two places as two discs, and a third where they meet', good: 'Couples, weddings' },
  { id: 'curtain', name: 'Curtain', subject: 'route', route: true, line: 'Your route stood up as a wall: height is height, colour is pace', good: 'Marathons, rides' },
  { id: 'kilometres', name: 'Kilometres', subject: 'route', route: true, line: 'The route cut at every split and laid out as specimens', good: 'Marathons, long walks' },
  { id: 'strata', name: 'Strata', subject: 'terrain', route: true, line: 'The ground as cut paper, one sheet per height band', good: 'Hikes, summits' },
  { id: 'hachure', name: 'Hachure', subject: 'terrain', route: true, line: 'Pen strokes that run downhill, fatter where it is steeper', good: 'Hikes, summits' },
  { id: 'oneline', name: 'One line', subject: 'trip', line: 'Each leg gets a strip map, joined into a single unbroken line', good: 'Trips, honeymoons' },
];
export const compById = (id: CompId) => COMPS.find(c => c.id === id)!;
export class NeedsRoute extends Error {}
function draw(d: Design, route: RouteInput | null): Scene {
  switch (d.comp) {
    case 'blockwork': return blockwork(d); case 'nightflight': return nightflight(d); case 'lettered': return lettered(d); case 'overlap': return overlap(d); case 'oneline': return oneline(d);
    case 'strata': return strata(d, route); case 'hachure': return hachure(d, route); case 'ripple': return ripple(d); case 'fineline': return fineline(d, route); case 'homeward': return homeward(d); case 'throughline': return throughline(d);
    case 'doorstep': return doorstep(d, route); case 'lamplight': return lamplight(d); case 'surveyor': return surveyor(d); case 'tideline': return tideline(d, route); case 'ferry': return ferry(d); case 'outlook': return outlook(d); case 'relief': return relief(d, route);
    case 'curtain': case 'kilometres': if (!route) throw new NeedsRoute('Drop in a GPX file, or open a sample, to draw this one.'); return d.comp === 'curtain' ? curtain(d, route) : kilometres(d, route);
  }
}
/** The one way in: a design (and a route, if it has one) becomes a display list in millimetres. Lines switched off are left out here, so no drawing needs to know. */
export function compose(design: Design, route: RouteInput | null = null): Scene {
  const d = normaliseDesign(design), h = d.hide; return framed({ ...d, title: h.title ? '' : d.title, subtitle: h.subtitle ? '' : d.subtitle, date: h.date ? '' : d.date, inscription: h.note ? '' : d.inscription }, x => draw(x, route));
}
