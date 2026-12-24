import { COMPS } from '../compositions';
import { showDesign } from '../compositions/presets';
import type { CompId, Design } from '../compositions/design';
import { PALETTES } from '../engine/palettes';
import { TYPESETS } from '../engine/types';
import { sizeById } from '../engine/units';
import { Render } from './PrintCanvas';
import { hasServer, OCCASIONS, sampleRoute } from './studio';
const show = (id: CompId, over: Partial<Design> = {}) => { const s = showDesign(id, over); return { design: s.design, route: s.sample ? () => sampleRoute(s.sample!) : null }; };
const ALT: Record<CompId, string> = {
  ripple: 'Lake Winnipesaukee drawn whole with all its islands, one small house on the shore', doorstep: 'Every building near Forsyth Park in Savannah printed solid, one house in a second colour', homeward: 'Walking routes branching out from one San Francisco corner like a river system', throughline: 'Street maps of San Francisco, Paris and Barcelona stacked and joined by one line',
  lamplight: 'New York buildings in the dark with one window lit', surveyor: 'Amsterdam as an engraved plate with ruled blocks and lined water', tideline: 'San Francisco with bands of colour stepping out from the shore', ferry: 'Crater Lake in three flat inks with a dotted boat route', outlook: 'Smoky Mountain ridges, one behind another in paling blues', relief: 'Crater Lake in contour lines that catch the light on one side', fineline: 'Savannah with every street corner printed as one small mark',
  blockwork: 'Map of Barcelona with every city block a solid colour, mostly red, streets left white', nightflight: 'Paris at night as thousands of dots of light under a red sky and a full moon', lettered: 'The word Savannah filling the sheet, with a street map showing through the letters',
  overlap: 'Two overlapping street-map discs, Amsterdam and San Francisco, with Barcelona in the shared part', curtain: 'A marathon route over San Francisco drawn as a standing wall, coloured by pace', kilometres: 'Forty-two tiles, each holding one kilometre of a route',
  strata: 'The Grand Canyon as stacked layers of cut paper with a hiking route across it', hachure: 'Mount Rainier drawn in thousands of black pen strokes with a red route', oneline: 'Four strip maps side by side joined by one unbroken line from Lisbon to Tbilisi',
};
function Hung({ id, size, over, eager, cls }: { id: CompId; size: string; over?: Partial<Design>; eager?: boolean; cls: string }) {
  const s = show(id, { ...over, size }), c = COMPS.find(x => x.id === id)!;
  return <figure className={`hung ${cls}`}><a href={`#/app?c=${id}`} aria-label={`Open ${c.name} in the studio`}><Render {...s} alt={ALT[id]} eager={eager} /></a><figcaption><b>{c.name}</b>, {sizeById(size).label}<br />{c.line}</figcaption></figure>;
}
export function Landing() {
  const close = show('hachure', { size: '24x36' }), night = show('nightflight', { size: '24x36' });
  return <div className="landing">
    <header className="top"><a className="mark" href="#/">Hachure</a><nav><a href="#all" onClick={e => { e.preventDefault(); document.getElementById('all')?.scrollIntoView(); }}>All {COMPS.length} drawings</a><a href="#/app">Open the drawers</a></nav></header>
    <main>
      <section className="wall">
        <div className="say"><h1>Prints of the places you keep going back to</h1><p>A lake and its whole shore. The street with your front door on it. The ridge, the marathon, the three cities it took. Hachure draws it from the real map and saves a file at the exact size of your frame.</p><p className="go"><a className="btn" href="#/app">Open the drawers</a></p><p className="fine">{hasServer ? 'Running on this computer, with maps for anywhere.' : 'Works in this page, with a few places built in.'}</p></div>
        <Hung id="ripple" size="24x36" eager cls="h1" /><Hung id="doorstep" size="18x24" eager cls="h2" /><Hung id="homeward" size="18x24" cls="h3" /><Hung id="nightflight" size="12x16" cls="h4" /><Hung id="throughline" size="12x16" cls="h5" /><Hung id="curtain" size="18x24" cls="h6" />
      </section>
      <p className="scale">Hung to scale with each other. Every picture on this page is drawn live by the same code that makes the print file. The families, the couples and the marathon are made up. The places are real.</p>
      <section className="actual"><div className="actual-text"><h2>Up close</h2><p>A piece of the 24 × 36 in Rainier sheet at roughly the size it hangs. The shading is not a photo filter. Each stroke starts on a contour and runs straight downhill, fatter where the ground is steeper and thinner on the sides that face the light.</p><p>They stay strokes in the PDF, so a print shop can go as large as it likes.</p></div>
        <div className="crop"><Render {...close} crop={{ x: 250, y: 330, w: 176, h: 112 }} alt="Close view of downhill pen strokes around the Rainier summit" /></div><div className="crop two"><Render {...night} crop={{ x: 262, y: 564, w: 74, h: 112 }} alt="Close view of street lights as dots along the Seine" /></div></section>
      <section className="for"><h2>Start from what happened</h2><ul>{OCCASIONS.map(o => <li key={o.id}><a href={`#/app?o=${o.id}`}><span className="occ">{o.label}</span><span className="how">{o.line}</span></a></li>)}</ul></section>
      <section className="nine" id="all"><h2>{COMPS.length} drawings, not {COMPS.length} colours</h2><p className="lede">Each one is built differently from the same ground. Colour, lettering, border and paper are separate choices: {PALETTES.length} palettes, {TYPESETS.length} sets of lettering, portrait, landscape or square.</p>
        <div className="sheet">{COMPS.map(c => <figure key={c.id}><a href={`#/app?c=${c.id}`} aria-label={`Open ${c.name} in the studio`}><Render {...show(c.id)} alt={ALT[c.id]} /></a><figcaption><b>{c.name}</b><br />{c.line}</figcaption></figure>)}</div></section>
      <section className="plain"><div><h2>What you get</h2><ul><li>A vector PDF at the true paper size, with every letter turned to outlines.</li><li>A 300 dpi PNG up to 24 × 36 in, 7,200 by 10,800 pixels.</li><li>Bleed and crop marks if a print shop asks for them.</li><li>A check of the thinnest line and smallest lettering at that size, before anyone pays to print it.</li></ul></div>
        <div><h2>What it cannot do</h2><ul><li>Find a street address. That needs an online lookup, which this has not got. Copy the coordinates from any map and paste them instead: they are exact.</li>{!hasServer && <li>Reach beyond its built-in places when opened as a file. Start it with “npm start” to draw anywhere.</li>}<li>Know more than the map does. Small ponds, new houses and footpaths can be missing or rough in the open map data.</li><li>Take an order. You save a file and print it where you like.</li></ul></div></section>
    </main>
    <footer><p>Streets, water, parks and blocks: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Overture Maps Foundation, under the ODbL. Terrain: AWS Terrain Tiles, credited on each print. Towns: GeoNames, CC BY 4.0. Country outlines: Natural Earth. Typefaces are open source under the OFL.</p><p>A prototype. Not affiliated with any race, park or city.</p></footer>
  </div>;
}
