import { useState, type ReactNode } from 'react';
import { compById } from '../compositions';
import { MAX_MARKERS, type Design, type FrameId, type Line, type Marker, type MarkerStyle } from '../compositions/design';
import { FRAMES } from '../compositions/framed';
import { PALETTES } from '../engine/palettes';
import { TYPESETS, typeById } from '../engine/types';
import { isSquare, SIZES, sizeById, type Shape } from '../engine/units';
import { formatLatLon } from '../engine/geo';
import { missingGlyphs } from '../engine/text';
import { clock } from '../engine/track';
import { PLACES } from '../data/places';
import { LAKES } from '../data/lakes';
import { TERRAINS } from '../data/terrain';
import { SAMPLES, sampleText, type SampleId } from '../data/samples';
import { refAt } from '../order/place';

import { saveBlob } from './ExportPanel';
import { Search, type Found } from './Search';
import { hasServer, type LoadedRoute, type Touched } from './studio';

export interface Bench {
  d: Design; route: LoadedRoute | null; patch: (p: Partial<Design>, touched?: Touched, tag?: string) => void;
  goto: (f: Found) => void; pinning: number | null; setPinning: (n: number | null) => void; pickFile: () => void; useSample: (id: SampleId | '') => void; routeOff: boolean; span: number; spanRange: [number, number] | null; setSpan: (m: number) => void;
}
const Radio = <T extends string>({ name, legend, value, of, set, cls = 'pair' }: { name: string; legend: string; value: T; of: { id: T; name: string }[]; set: (v: T) => void; cls?: string }) => <fieldset className={cls}><legend>{legend}</legend>{of.map(o => <label key={o.id}><input type="radio" name={name} checked={value === o.id} onChange={() => set(o.id)} />{o.name}</label>)}</fieldset>;
const Slider = ({ label, min, max, step, value, set, text }: { label: string; min: number; max: number; step: number; value: number; set: (v: number) => void; text: string }) => <label className="slide"><span>{label}<output>{text}</output></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={e => set(+e.target.value)} /></label>;
const dist = (m: number, u: Design['unit']) => { const v = u === 'mi' ? m / 1609.344 : m / 1000; return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${u}`; };

export function PlacePanel(b: Bench) {
  const { d, patch, route } = b, info = compById(d.comp), s = info.subject, single = s === 'place' || s === 'terrain' || s === 'lake'; const baked = s === 'lake' ? LAKES : s === 'terrain' ? TERRAINS.filter(t => d.comp !== 'outlook' || t.hx > 20000) : PLACES.filter(p => d.comp !== 'doorstep' && d.comp !== 'lamplight' || hasServer || p.id === (d.comp === 'doorstep' ? 'savannah' : 'new-york')), cur = s === 'lake' ? d.lakeId : s === 'terrain' ? d.terrainId : d.placeId;
  return <>
    {single && <><Search label={s === 'lake' ? 'Find a lake' : 'Find a place'} lake={s === 'lake'} onPick={b.goto} placeholder={s === 'lake' ? 'Lake, town, coordinates or a map link' : undefined} hint={hasServer ? undefined : `Opened as a file, this page holds ${s === 'lake' ? 'two lakes' : s === 'terrain' ? d.comp === 'outlook' ? 'one view' : 'five pieces of ground' : d.comp === 'doorstep' || d.comp === 'lamplight' ? 'the buildings of one neighbourhood' : 'six cities'}. Start Hachure with “npm start” to draw anywhere.`} />
      <div className="quick" role="group" aria-label="Places built into this page">{baked.map(p => <button key={p.id} type="button" aria-pressed={cur === p.id} onClick={() => { const spot = 'spot' in p ? p.spot : { lat: p.lat, lon: p.lon }; b.goto({ ...spot, name: p.name, region: p.region }); }}>{p.name}</button>)}</div>
      {b.spanRange && <Slider label="Ground shown" min={Math.log(b.spanRange[0])} max={Math.log(b.spanRange[1])} step={0.01} value={Math.log(Math.max(b.spanRange[0], Math.min(b.spanRange[1], b.span)))} set={v => b.setSpan(Math.exp(v))} text={`${dist(b.span, d.unit)} across`} />}
      {(d.comp === 'nightflight' || d.comp === 'outlook') && <Slider label="Looking" min={0} max={359} step={1} value={((Math.round(d.heading) % 360) + 360) % 360} set={v => patch({ heading: v }, {}, 'heading')} text={`${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((((d.heading % 360) + 360) % 360) / 45) % 8]}, ${((Math.round(d.heading) % 360) + 360) % 360}°`} />}
      <Markers {...b} /></>}
    {s === 'trio' && <Trio {...b} />}
    {s === 'trip' && <Stops {...b} />}
    {info.route && <RouteBox {...b} />}
    {s === 'route' && d.comp === 'curtain' && <Slider label="Turn" min={0} max={359} step={1} value={((Math.round(d.heading) % 360) + 360) % 360} set={v => patch({ heading: v }, {}, 'heading')} text={`${((Math.round(d.heading) % 360) + 360) % 360}°`} />}
    {!['lamplight', 'fineline', 'blockwork', 'lettered', 'doorstep'].includes(d.comp) && <Radio name="unit" legend="Distances in" value={d.unit} of={[{ id: 'km', name: 'Kilometres' }, { id: 'mi', name: 'Miles' }]} set={unit => patch({ unit })} />}
    {route && b.routeOff && <p className="msg">Your route is not on this ground, so it is left off. Choose “Go to the route” to move the picture there.</p>}
  </>;
}
const STYLE: { id: MarkerStyle; name: string }[] = [{ id: 'dot', name: 'Dot' }, { id: 'ring', name: 'Ring' }, { id: 'heart', name: 'Heart' }, { id: 'house', name: 'House' }, { id: 'dock', name: 'Dock' }, { id: 'canoe', name: 'Canoe' }, { id: 'cross', name: 'Cross' }, { id: 'none', name: 'Label only' }];
function Markers({ d, patch, pinning, setPinning }: Bench) {
  const no = ['outlook', 'lettered'].includes(d.comp), set = (i: number, m: Partial<Marker>, tag?: string) => patch({ markers: d.markers.map((x, j) => (j === i ? { ...x, ...m } : x)) }, {}, tag); if (no) return <p className="fine">Coordinates printed: {formatLatLon(d.spot)}</p>;
  return <fieldset className="marks"><legend>Marks on the map</legend>{d.markers.map((m, i) => <div className="mk" key={i}><label><span className="vh">Mark {i + 1} style</span><select value={m.style} onChange={e => set(i, { style: e.target.value as MarkerStyle })}>{STYLE.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label><span className="vh">Mark {i + 1} label</span><input value={m.label} maxLength={40} placeholder="Label (optional)" onChange={e => set(i, { label: e.target.value }, `mk${i}`)} /></label><button type="button" className="link" aria-pressed={pinning === i} onClick={() => setPinning(pinning === i ? null : i)}>{pinning === i ? 'Cancel' : 'Move'}</button><button type="button" className="link" aria-label={`Remove mark ${i + 1}`} onClick={() => patch({ markers: d.markers.filter((_, j) => j !== i) })}>Remove</button></div>)}
    {d.markers.length < MAX_MARKERS && <button type="button" className="link" onClick={() => { patch({ markers: [...d.markers, { ...d.spot, style: d.markers.length ? 'ring' : 'dot', label: '' }] }); if (d.markers.length) setPinning(d.markers.length); }}>Add a mark</button>}
    <p className="fine">{pinning !== null ? 'Click the map where it belongs.' : `Drag a mark to move it. The first mark sets the printed coordinates: ${formatLatLon(d.spot)}`}</p></fieldset>;
}
function RouteBox({ d, patch, route, pickFile, useSample, goto, routeOff }: Bench) {
  const s = compById(d.comp).subject; return <div className="route"><h3>Route</h3>{route ? <p><b>{route.name || 'Untitled route'}</b><br />{(route.track.length / (d.unit === 'km' ? 1000 : 1609.344)).toFixed(1)} {d.unit}{route.track.seconds ? `, ${clock(route.track.seconds, true)}` : ''}{route.track.hasEle ? `, ${Math.round(route.track.gain * (d.unit === 'km' ? 1 : 3.28084)).toLocaleString('en-US')} ${d.unit === 'km' ? 'm' : 'ft'} up` : ''}{route.sample && <><br />Sample data. Nobody recorded this.</>}</p> : <p>{s === 'route' ? 'This drawing needs a route.' : 'Add a run, ride or walk over the map.'}</p>}
    <button type="button" className="btn quiet" onClick={pickFile}>Use my GPX file</button>
    <label className="fld"><span>Sample routes</span><select value={route?.sampleId ?? ''} onChange={e => useSample(e.target.value as SampleId | '')}><option value="">{route && !route.sample ? 'Your own file' : 'None'}</option>{SAMPLES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
    {route?.sampleId && <button type="button" className="link" onClick={() => { const x = SAMPLES.find(q => q.id === route.sampleId)!; saveBlob(new Blob([sampleText(x.id)], { type: 'application/gpx+xml' }), x.file); }}>Save this sample as a GPX file</button>}
    {route && s !== 'route' && <label className="tick"><input type="checkbox" checked={d.showRoute} onChange={e => patch({ showRoute: e.target.checked })} />Draw the route</label>}
    {route && routeOff && <button type="button" className="link" onClick={() => { const c = route.track.bbox; goto({ lat: +((c[1] + c[3]) / 2).toFixed(5), lon: +((c[0] + c[2]) / 2).toFixed(5), name: route.name, region: '' }); }}>Go to the route</button>}<p className="fine">Your file is read here in the page. It is not uploaded or saved.</p></div>;
}
function Trio({ d, patch }: Bench) {
  const over = d.comp === 'overlap', names = over ? ['First circle', 'Second circle', 'Where they meet'] : d.variant === 'two' ? ['First place', 'Second place'] : ['First place', 'Second place', 'Third place']; const set = (i: number, v: Partial<Design['trio'][0]>, tag?: string) => patch({ trio: d.trio.map((t, j) => (j === i ? { ...t, ...v } : t)) as Design['trio'] }, { trio: true }, tag);
  return <>{names.map((n, i) => { const t = d.trio[i]; return <fieldset className="duo" key={i}><legend>{n}</legend><Search label={`Place: ${PLACES.find(p => p.id === t.placeId)?.name ?? (t.spot ? formatLatLon(t.spot, 3) : 'chosen')}`} hint={hasServer ? '' : `Built in: ${PLACES.map(p => p.name).join(', ')}.`} onPick={f => { const near = PLACES.find(p => Math.hypot((p.lat - f.lat) * 111, (p.lon - f.lon) * 111 * Math.cos(f.lat / 57.3)) < Math.min(p.hx, p.hy) / 1000 - 1.8); set(i, { placeId: near ? near.id : refAt('place', f, 3000), spot: { lat: f.lat, lon: f.lon }, label: f.name || t.label }); }} />
      <label className="fld"><span>Words</span><input value={t.label} maxLength={40} onChange={e => set(i, { label: e.target.value }, `trio${i}`)} /></label>{!over && <label className="fld"><span>Date</span><input type="date" value={t.date ?? ''} onChange={e => set(i, { date: e.target.value }, `triod${i}`)} /></label>}</fieldset>; })}</>;
}
function Stops({ d, patch }: Bench) {
  const mv = (i: number, by: number) => { const s = d.stops.slice(), [x] = s.splice(i, 1); s.splice(i + by, 0, x); patch({ stops: s }); };
  return <><ol className="stops">{d.stops.map((s, i) => <li key={`${s.name}${i}`}><span>{s.name}</span><button type="button" aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => mv(i, -1)}>Up</button><button type="button" aria-label={`Remove ${s.name}`} disabled={d.stops.length <= 2} onClick={() => patch({ stops: d.stops.filter((_, j) => j !== i) })}>Remove</button></li>)}</ol>
    {d.stops.length < 7 ? <Search label="Add a stop" placeholder="Start typing a town" hint="Any town works here, with no download." onPick={f => patch({ stops: [...d.stops, { name: f.name || formatLatLon(f, 1), country: f.region, lat: f.lat, lon: f.lon }] })} /> : <p className="fine">Seven stops is the most that stays readable.</p>}</>;
}
export function WordsPanel({ d, patch }: Bench) {
  const t = typeById(d.type), missing = [...new Set([...missingGlyphs(t.display, d.title), ...missingGlyphs(t.body, d.subtitle + d.inscription)])];
  const row = (line: Line, label: string, field: ReactNode) => <div className="word"><div>{field}</div><label className="tick"><input type="checkbox" checked={!d.hide[line]} onChange={e => patch({ hide: { ...d.hide, [line]: !e.target.checked } })} aria-label={`Print the ${label}`} />Print</label></div>;
  return <><div className="words">
    {row('title', 'title', <label className="fld"><span>Title</span><input value={d.title} maxLength={60} onChange={e => patch({ title: e.target.value }, { title: true }, 'title')} /></label>)}
    {row('subtitle', 'second line', <label className="fld"><span>Second line</span><input value={d.subtitle} maxLength={80} onChange={e => patch({ subtitle: e.target.value }, { subtitle: true }, 'sub')} /></label>)}
    {row('note', 'small note', <label className="fld"><span>Small note</span><input value={d.inscription} maxLength={90} placeholder="Names, a family, a line you like" onChange={e => patch({ inscription: e.target.value }, { inscription: true }, 'note')} /></label>)}
    {row('date', 'date', <label className="fld"><span>Date</span><input type="date" value={/^\d{4}-\d\d-\d\d$/.test(d.date) ? d.date : ''} onChange={e => patch({ date: e.target.value }, { date: true }, 'date')} /></label>)}
    {['place', 'lake', 'terrain'].includes(compById(d.comp).subject) && row('coords', 'coordinates', <p className="fld"><span>Coordinates</span><b className="ro">{formatLatLon(d.spot)}</b></p>)}</div>
    {d.comp === 'nightflight' && <p className="fine">The date sets the shape of the moon. Leave it empty for no moon.</p>}
    {missing.length > 0 && <p className="msg bad" role="alert">{t.name} cannot draw {missing.map(c => `“${c}”`).join(' ')}. {missing.length > 1 ? 'They' : 'It'} would print as a question mark. The lettering here covers Latin alphabets only.</p>}
    <h3>Lettering</h3><div className="types" role="radiogroup" aria-label="Lettering">{TYPESETS.map(x => <label key={x.id}><input type="radio" name="type" checked={d.type === x.id} onChange={() => patch({ type: x.id }, { type: true })} /><span className="spec" style={{ fontFamily: `"Spec-${x.display}"`, textTransform: x.caps ? 'uppercase' : 'none', letterSpacing: `${x.displayTrack * 0.6}em` }} aria-hidden="true">{(d.title || x.name).slice(0, 26)}</span><span className="nm"><b>{x.name}</b> {x.note}</span></label>)}</div></>;
}
export function LookPanel({ d, patch }: Bench) {
  const info = compById(d.comp), groups = [['bright', 'Bright'], ['quiet', 'Quiet'], ['dark', 'Dark']] as const;
  return <>{info.looks && <div className="looks" role="radiogroup" aria-label="Look">{info.looks.map(l => <label key={l.id}><input type="radio" name="look" checked={(info.looks!.some(x => x.id === d.variant) ? d.variant : info.looks![0].id) === l.id} onChange={() => patch({ variant: l.id })} /><span><b>{l.name}</b>{l.line}</span></label>)}</div>}
    {d.comp === 'blockwork' && <Radio name="crop" legend="Cut" value={d.crop} of={[{ id: 'bleed', name: 'Edge to edge' }, { id: 'roundel', name: 'Big disc' }, { id: 'arch', name: 'Arch' }]} set={crop => patch({ crop })} />}
    {(d.comp === 'blockwork' || d.comp === 'lettered') && <><label className="fld"><span>Colour the blocks by</span><select value={d.colourBy} onChange={e => patch({ colourBy: e.target.value as Design['colourBy'] })}><option value="bearing">The bearing they are built on</option><option value="distance">Distance from the spot</option><option value="size">Their size</option></select></label>{d.colourBy === 'bearing' && <button type="button" className="link" onClick={() => patch({ colourShift: (d.colourShift + 1) % 6 })}>Move the colours round by one</button>}</>}
    {groups.map(([m, label]) => <div key={m}><h3>{label}</h3><div className="inks" role="radiogroup" aria-label={`${label} palettes`}>{PALETTES.filter(p => p.mood === m).map(p => <label key={p.id} className="ink" title={p.note}><input type="radio" name="pal" checked={d.palette === p.id} onChange={() => patch({ palette: p.id }, { palette: true })} /><span className="chips" aria-hidden="true">{p.swatches.map((c, i) => <i key={i} style={{ background: c }} />)}</span><span className="nm">{p.name}</span></label>)}</div></div>)}<p className="fine">{PALETTES.find(p => p.id === d.palette)?.note}.</p>
    <Radio name="frame" legend="Border" value={d.frame} of={FRAMES as { id: FrameId; name: string }[]} set={frame => patch({ frame })} /></>;
}
export function PaperPanel({ d, patch }: Bench) {
  const sq = d.shape === 'square', area = (z: { w: number; h: number }) => Math.log(z.w * z.h), turn = (shape: Shape) => { const now = sizeById(d.size); if ((shape === 'square') === isSquare(now)) return patch({ shape }); const near = SIZES.filter(z => isSquare(z) === (shape === 'square')).sort((a, b) => Math.abs(area(a) - area(now)) - Math.abs(area(b) - area(now)))[0]; patch({ shape, size: near.id }); }; const list = SIZES.filter(z => isSquare(z) === sq), groups = [['in', 'Inches'], ['mm', 'Metric']] as const;
  return <><Radio name="shape" legend="Orientation" value={d.shape} of={[{ id: 'portrait', name: 'Portrait' }, { id: 'landscape', name: 'Landscape' }, { id: 'square', name: 'Square' }]} set={turn} />
    {groups.map(([u, label]) => <div key={u}><h3>{label}</h3><div className="sizes" role="radiogroup" aria-label={`${label} sizes`}>{list.filter(z => z.unit === u).map(z => { const [w, h] = d.shape === 'landscape' ? [z.h, z.w] : [z.w, z.h]; return <label key={z.id} title={z.note}><input type="radio" name="size" checked={d.size === z.id} onChange={() => patch({ size: z.id })} /><span className="sheetic" style={{ width: Math.max(9, w / 15), height: Math.max(12, h / 15) }} aria-hidden="true" /><span>{d.shape === 'landscape' ? z.label.replace(/^(\d+) × (\d+)/, '$2 × $1') : z.label}</span></label>; })}</div></div>)}<p className="fine">{sizeById(d.size).note.replace(/^./, c => c.toUpperCase())}. The drawing is made again for each size, so lines and lettering keep their weight.</p></>;
}
