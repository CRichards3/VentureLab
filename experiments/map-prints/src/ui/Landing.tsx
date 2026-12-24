import { COMPS } from '../compositions';
import { showDesign } from '../compositions/presets';
import type { CompId, Design } from '../compositions/design';
import { sizeById } from '../engine/units';
import { Render } from './PrintCanvas';
import { OCCASIONS, sampleRoute } from './studio';
const show = (id: CompId, over: Partial<Design> = {}) => { const s = showDesign(id, over); return { design: s.design, route: s.sample ? () => sampleRoute(s.sample!) : null }; };
const ALT: Record<CompId, string> = {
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
    <header className="top"><a className="mark" href="#/">Hachure</a><nav><a href="#nine" onClick={e => { e.preventDefault(); document.getElementById('nine')?.scrollIntoView(); }}>Nine drawings</a><a href="#/app">Open the drawers</a></nav></header>
    <main>
      <section className="wall">
        <div className="say"><h1>Prints drawn from where you went</h1><p>Drop in the GPX file from your watch, or pick a place, a peak or a string of cities. Hachure draws it nine different ways, then saves a file at the exact size of your frame.</p><p className="go"><a className="btn" href="#/app">Open the drawers</a></p><p className="fine">Works in this page. Your route file never leaves your computer.</p></div>
        <Hung id="curtain" size="24x36" eager cls="h1" /><Hung id="hachure" size="18x24" eager cls="h2" /><Hung id="nightflight" size="18x24" cls="h3" /><Hung id="blockwork" size="12x16" cls="h4" /><Hung id="overlap" size="12x16" cls="h5" /><Hung id="oneline" size="18x24" cls="h6" />
      </section>
      <p className="scale">Hung to scale with each other. Every picture on this page is drawn live by the same code that makes the print file. The marathon, the couple and the ridge walk are made up.</p>
      <section className="actual"><div className="actual-text"><h2>Up close</h2><p>A piece of the 24 × 36 in Rainier sheet at roughly the size it hangs. The shading is not a photo filter. Each stroke starts on a contour and runs straight downhill, fatter where the ground is steeper and thinner on the sides that face the light.</p><p>About 30,000 strokes make one sheet, and they stay strokes in the PDF.</p></div>
        <div className="crop"><Render {...close} crop={{ x: 250, y: 330, w: 176, h: 112 }} alt="Close view of downhill pen strokes around the Rainier summit" /></div><div className="crop two"><Render {...night} crop={{ x: 262, y: 564, w: 74, h: 112 }} alt="Close view of street lights as dots along the Seine" /></div></section>
      <section className="for"><h2>Start from what happened</h2><ul>{OCCASIONS.map(o => <li key={o.id}><a href={`#/app?o=${o.id}`}><span className="occ">{o.label}</span><span className="how">{o.line}</span></a></li>)}</ul></section>
      <section className="nine" id="nine"><h2>Nine drawings, not nine colours</h2><p className="lede">Each one is built differently from the same ground. Colour, lettering and paper size are separate choices, and there are eight palettes and five sets of type.</p>
        <div className="sheet">{COMPS.map(c => <figure key={c.id}><a href={`#/app?c=${c.id}`} aria-label={`Open ${c.name} in the studio`}><Render {...show(c.id, c.id === 'blockwork' ? { palette: 'loganberry', crop: 'roundel', placeId: 'amsterdam', title: 'Amsterdam', subtitle: 'Noord-Holland', date: '', spot: { lat: 52.3752, lon: 4.884 }, view: { cx: -300, cy: 500, span: 5200 }, marker: false } : c.id === 'hachure' ? { terrainId: 'crater-lake', tview: { cx: 0, cy: 0, span: 13000 }, palette: 'lido', title: 'Crater Lake', subtitle: 'Oregon', date: '' } : c.id === 'curtain' ? { palette: 'tarmac' } : c.id === 'nightflight' ? { placeId: 'new-york', palette: 'lido', title: 'Fourth floor, no lift', subtitle: 'Washington Square', date: '2021-03-21', heading: 20, spot: { lat: 40.7308, lon: -73.9973 } } : {})} alt={ALT[c.id]} /></a><figcaption><b>{c.name}</b><br />{c.line}</figcaption></figure>)}<div className="yours"><p>Now put your own route, town or trip through all nine.</p><a className="btn" href="#/app">Open the drawers</a></div></div></section>
      <section className="plain"><div><h2>What you get</h2><ul><li>A vector PDF or SVG at the true paper size, with every letter turned to outlines.</li><li>A 300 dpi PNG up to 24 × 36 in, 7,200 by 10,800 pixels.</li><li>Bleed and crop marks if a print shop asks for them.</li><li>A check of the thinnest line and smallest lettering at that size, before you pay anyone to print it.</li></ul></div>
        <div><h2>What this demo cannot do yet</h2><ul><li>Street maps cover six cities: Amsterdam, Barcelona, New York, Paris, San Francisco and Savannah. Terrain covers three parks.</li><li>A route from anywhere works in Curtain and Kilometres. Without a baked city underneath, it stands on a plain disc.</li><li>There is no shop. You save a file and print it where you like.</li></ul></div></section>
    </main>
    <footer><p>Streets, water, parks and blocks: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Overture Maps Foundation, under the ODbL. Terrain: USGS 3DEP via AWS Terrain Tiles. Coastlines and cities: Natural Earth. Typefaces are open source under the OFL.</p><p>A prototype. Not affiliated with any race, park or city.</p></footer>
  </div>;
}
