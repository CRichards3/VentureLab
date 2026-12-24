import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import { COMPS, compById, type Subject } from '../compositions';
import type { CompId, Design } from '../compositions/design';
import { showDesign, spotView, TERRAIN_VIEW } from '../compositions/presets';
import { PALETTES } from '../engine/palettes';
import { TYPESETS, typeById } from '../engine/types';
import { SIZES, sizeById } from '../engine/units';
import type { Scene } from '../engine/scene';
import { missingGlyphs } from '../engine/text';
import { PLACES } from '../data/places';
import { TERRAINS } from '../data/terrain';
import { SAMPLES, sampleText, type SampleId } from '../data/samples';
import { formatLatLon, localFrame, parseLatLon, haversine } from '../engine/geo';
import { clock } from '../engine/track';
import { searchCities, type City } from '../data/world';
import { loadFonts } from '../fonts/load';
import { paint, Render } from './PrintCanvas';
import { ExportPanel, saveBlob } from './ExportPanel';
import { autoWords, designKey, fitTerrain, OCCASIONS, readRouteFile, routeDate, sampleRoute, sceneFor, subjectName, switchComp, terrainFor, type LoadedRoute, type Touched } from './studio';

const KEY = 'hachure.bench.v1';
interface Saved { d: Design; touched: Touched; sample?: SampleId }
function initial(q: URLSearchParams): { d: Design; touched: Touched; route: LoadedRoute | null; restored: boolean } {
  const c = q.get('c') as CompId | null, o = OCCASIONS.find(x => x.id === q.get('o')); const want = o?.comp ?? (c && COMPS.some(x => x.id === c) ? c : null);
  if (!want) try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null; if (s?.d && COMPS.some(x => x.id === s.d.comp)) { const base = showDesign(s.d.comp).design; return { d: { ...base, ...s.d }, touched: s.touched ?? {}, route: s.sample ? sampleRoute(s.sample) : null, restored: true }; } } catch { /* private mode or an old shape: start fresh */ }
  const s = showDesign(want ?? 'curtain', o?.over); return { d: s.design, touched: {}, route: s.sample ? sampleRoute(s.sample) : null, restored: false };
}
const SUBJECTS: Subject[] = ['route', 'terrain', 'place', 'trio', 'trip'];

export function App({ query }: { query: URLSearchParams }) {
  loadFonts();
  const [init] = useState(() => initial(query)); const [d, setD] = useState(init.d), [route, setRoute] = useState(init.route), [touched, setTouched] = useState(init.touched);
  const [scene, setScene] = useState<Scene | null>(null), [busy, setBusy] = useState(true), [error, setError] = useState(''), [note, setNote] = useState(''), [sheet, setSheet] = useState<null | 'comps' | 'palettes'>(null), [pinning, setPinning] = useState(false), [over, setOver] = useState(false), [bleed, setBleed] = useState(0), [marks, setMarks] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), table = useRef<HTMLDivElement>(null), fileRef = useRef<HTMLInputElement>(null); const [box, setBox] = useState({ w: 600, h: 700 });
  const subject = compById(d.comp).subject, size = sizeById(d.size), key = designKey(d, route);
  const patch = (p: Partial<Design>, t: Touched = {}) => { setD(x => ({ ...x, ...p })); if (Object.keys(t).length) setTouched(x => ({ ...x, ...t })); };

  // remember the bench (never the person's own GPX: that stays in memory only)
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ d, touched, sample: route?.sampleId } satisfies Saved)); } catch { /* storage off */ } }, 400); return () => clearTimeout(t); }, [d, touched, route]);
  useEffect(() => { const el = table.current!; const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  // compose after a short pause so typing stays smooth
  useEffect(() => { setBusy(true); const t = setTimeout(() => { try { setScene(sceneFor(d, route)); setError(''); } catch (e) { setError((e as Error).message); setScene(null); } setBusy(false); }, 90); return () => clearTimeout(t); }, [key]); // eslint-disable-line
  const phone = box.w < 560, rul = phone ? 0 : 26, pad = phone ? 14 : 34, sw = size.w + bleed * 2, sh = size.h + bleed * 2, s = Math.min((box.w - rul - pad * 2) / sw, (box.h - rul - pad * 2) / sh), pw = Math.max(60, sw * s), ph = Math.max(60, sh * s);
  useEffect(() => { if (cv.current && scene && !sheet) { paint(cv.current, scene, pw, { bleed }); cv.current.style.transform = ''; } }, [scene, pw, bleed, sheet]);

  const go = (c: CompId) => { const r = switchComp(d, c, touched, route); setD(r.design); setRoute(r.route); setPinning(false); setSheet(null); };
  const takeFile = async (f?: File | null) => {
    if (!f) return; setNote(''); setError('');
    try {
      const r = await readRouteFile(f), on = terrainFor(r); setRoute(r); let next = { ...d };
      if (subject !== 'route' && subject !== 'terrain') { next = { ...switchComp(d, 'curtain', touched, r).design }; } else if (subject === 'terrain') { if (on) { next.terrainId = on.id; next.tview = fitTerrain(on.id, r); } else { next = switchComp(d, 'curtain', touched, r).design; } }
      const w = autoWords(next, r); if (!touched.title) next.title = r.name || w.title; if (!touched.subtitle) next.subtitle = ''; if (!touched.date) next.date = routeDate(r);
      setD(next); setSheet(null); setNote([subject === 'terrain' && !on ? 'That route is outside the three parks baked into this demo, so it is shown as a Curtain instead.' : '', ...r.warnings].filter(Boolean).join(' '));
    } catch (e) { setNote(`Could not read ${f.name}. ${(e as Error).message}`); }
    if (fileRef.current) fileRef.current.value = '';
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void takeFile(e.dataTransfer.files[0]); };

  // ---- pan, zoom, turn
  const field = subject === 'terrain' ? 'tview' : 'view'; const canPan = (subject === 'terrain' || (subject === 'place' && d.comp !== 'nightflight')), canTurn = d.comp === 'curtain' || d.comp === 'nightflight', canZoom = canPan || d.comp === 'nightflight' || d.comp === 'overlap';
  const live = scene?.view ?? d[field]; const pan = (dx: number, dy: number) => patch({ [field]: { cx: live.cx - dx * live.span, cy: live.cy + dy * live.span, span: live.span } }); // dx,dy as fractions of sheet width
  const zoom = (f: number) => { const [lo, hi] = subject === 'terrain' ? [3000, 15300] : d.comp === 'overlap' ? [1500, 6500] : [1400, 12700]; patch({ [field]: { ...(d.comp === 'nightflight' || d.comp === 'overlap' ? d.view : { cx: live.cx, cy: live.cy }), span: Math.max(lo, Math.min(hi, (canPan ? live.span : d.view.span) * f)) } }); };
  const turn = (a: number) => patch({ heading: (((d.heading + a) % 360) + 360) % 360 });
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const down = (e: RPE) => { if (e.button) return; if (pinning && scene?.view) { const r = cv.current!.getBoundingClientRect(), mm = sw / r.width, x = (e.clientX - r.left) * mm - bleed, y = (e.clientY - r.top) * mm - bleed, v = scene.view, m = v.span / size.w; const p = PLACES.find(q => q.id === d.placeId)!; patch({ spot: localFrame(p).inv(v.cx + (x - v.px) * m, v.cy - (y - v.py) * m), marker: true }); setPinning(false); return; } if (!canPan && !canTurn) return; drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; cv.current!.setPointerCapture(e.pointerId); };
  const move = (e: RPE) => { const g = drag.current; if (!g || !cv.current) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; cv.current.style.transform = canPan ? `translate(${dx}px,${dy}px)` : `translate(${dx * 0.25}px,0)`; };
  const up = (e: RPE) => { const g = drag.current; drag.current = null; if (!g || !cv.current) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.abs(dx) + Math.abs(dy) < 3) { cv.current.style.transform = ''; return; } if (canPan) pan(dx / (size.w * s), dy / (size.w * s)); else turn(-dx * 0.35); setTimeout(() => { if (cv.current) cv.current.style.transform = ''; }, 400); };
  const keys = (e: KeyboardEvent) => { const k: Record<string, () => void> = { ...(canPan ? { ArrowLeft: () => pan(0.06, 0), ArrowRight: () => pan(-0.06, 0), ArrowUp: () => pan(0, 0.06), ArrowDown: () => pan(0, -0.06) } : canTurn ? { ArrowLeft: () => turn(-10), ArrowRight: () => turn(10) } : {}), ...(canZoom ? { '+': () => zoom(0.85), '=': () => zoom(0.85), '-': () => zoom(1.18) } : {}) }; if (k[e.key]) { e.preventDefault(); k[e.key](); } };

  const missing = useMemo(() => { const t = typeById(d.type); return [...new Set([...missingGlyphs(t.display, d.title), ...missingGlyphs(t.body, d.subtitle + d.inscription)])]; }, [d.type, d.title, d.subtitle, d.inscription]);
  const outside = route && !route.sample && subject === 'terrain' && !terrainFor(route); const reset = () => { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } const x = showDesign(d.comp); setTouched({}); setD(x.design); if (x.sample) setRoute(sampleRoute(x.sample)); setNote(''); };
  return <div className={`app ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={e => { if (e.currentTarget === e.target || !e.relatedTarget) setOver(false); }} onDrop={drop}>
    <header className="bar"><a className="mark" href="#/">Hachure</a><div className="views" role="group" aria-label="View"><button aria-pressed={!sheet} onClick={() => setSheet(null)}>One print</button><button aria-pressed={sheet === 'comps'} onClick={() => setSheet('comps')}>All nine</button><button aria-pressed={sheet === 'palettes'} onClick={() => setSheet('palettes')}>All palettes</button></div><button className="plainbtn" onClick={reset}>Start this one over</button></header>
    <nav className="cabinet" aria-label="Drawings">{SUBJECTS.map(sj => <div className="case" key={sj}><h2>{subjectName[sj]}</h2>{COMPS.filter(c => c.subject === sj).map(c => <button key={c.id} className="drawer" aria-current={c.id === d.comp || undefined} onClick={() => go(c.id)}><span className="card">{c.name}</span><span className="pull" aria-hidden="true" /></button>)}</div>)}</nav>
    <div className="table" ref={table}>
      {sheet ? <div className="contact" tabIndex={0} aria-label="Contact sheet">{(sheet === 'comps' ? COMPS.map(c => { const r = switchComp(d, c.id, touched, route); return { k: c.id, name: c.name, d: r.design, r: r.route, act: () => go(c.id), on: c.id === d.comp }; }) : PALETTES.map(p => ({ k: p.id, name: p.name, d: { ...d, palette: p.id }, r: route, act: () => { patch({ palette: p.id }, { palette: true }); setSheet(null); }, on: p.id === d.palette }))).map(x => <button key={x.k} className="frame" aria-current={x.on || undefined} onClick={x.act}><Render design={x.d} route={x.r} alt="" /><span>{x.name}</span></button>)}</div>
        : <div className="bench" style={{ width: pw + rul, height: ph + rul }}>{rul > 0 && <Rulers w={size.w} h={size.h} s={s} bleed={bleed} unit={size.unit} t={rul} />}
          <div className="paper" style={{ left: rul, top: rul, width: pw, height: ph }}><canvas ref={cv} style={{ width: pw, height: ph, cursor: pinning ? 'crosshair' : canPan ? 'grab' : canTurn ? 'ew-resize' : 'default', touchAction: canPan || canTurn || pinning ? 'none' : 'auto', visibility: error ? 'hidden' : 'visible' }} tabIndex={0} role="img" aria-label={`Preview: ${compById(d.comp).name}, ${d.title || 'untitled'}, ${size.label}. ${canPan ? 'Arrow keys move the map, plus and minus zoom.' : canTurn ? 'Left and right arrows turn it.' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} />
            {bleed > 0 && <span className="trim" style={{ inset: bleed * s }} aria-hidden="true" />}{error && <div className="empty"><p>{error}</p>{subject === 'route' && <button className="btn" onClick={() => fileRef.current?.click()}>Choose a GPX file</button>}</div>}</div></div>}
      {!sheet && (canPan || canTurn || canZoom) && <div className="hands" role="group" aria-label="Move the picture">{canTurn && <><button onClick={() => turn(-15)}>Turn left</button><button onClick={() => turn(15)}>Turn right</button></>}{canZoom && <><button onClick={() => zoom(0.8)} aria-label="Zoom in">Closer</button><button onClick={() => zoom(1.25)} aria-label="Zoom out">Further</button></>}</div>}
      <p className="status" role="status">{busy ? 'Drawing' : pinning ? 'Click the map where it happened' : sheet ? 'Pick one to work on it' : canPan ? 'Drag to move the map' : canTurn ? 'Drag sideways to turn it' : ''}</p>
      {over && <div className="dropping" aria-hidden="true"><p>Drop the GPX file anywhere</p></div>}
    </div>
    <aside className="ticket" aria-label="Job ticket">
      <input ref={fileRef} type="file" accept=".gpx,application/gpx+xml,text/xml" hidden aria-label="GPX file" onChange={e => void takeFile(e.target.files?.[0])} />
      <section><h2>{compById(d.comp).name}</h2><p className="sub">{compById(d.comp).line}.</p>
        <label className="fld"><span>Occasion</span><select value="" onChange={e => { const o = OCCASIONS.find(x => x.id === e.target.value); if (o) go(o.comp); }}><option value="">Jump to one that suits</option>{OCCASIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
        {note && <p className={`msg ${note.startsWith('Could not') ? 'bad' : ''}`} role="alert">{note}</p>}
        {subject === 'place' && <PlaceFields d={d} patch={patch} touched={touched} pinning={pinning} setPinning={setPinning} />}
        {(subject === 'route' || subject === 'terrain') && <>
          {subject === 'terrain' && <label className="fld"><span>Ground</span><select value={d.terrainId} onChange={e => { const id = e.target.value, nd = { ...d, terrainId: id, tview: TERRAIN_VIEW[id] }; let r = route; if (!route || route.sample) { const sm = id === 'rainier' ? 'ridge' : id === 'grand-canyon' ? 'canyon' : null; if (sm) { r = sampleRoute(sm); setRoute(r); } } const w = autoWords(nd, r); patch({ terrainId: id, tview: TERRAIN_VIEW[id], ...(touched.title ? {} : { title: w.title }), ...(touched.subtitle ? {} : { subtitle: w.subtitle }), ...(touched.date ? {} : { date: w.date }) }); }}>{TERRAINS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
          <div className="route"><p>{route ? <><b>{route.name || 'Untitled route'}</b><br />{(route.track.length / (d.unit === 'km' ? 1000 : 1609.344)).toFixed(1)} {d.unit}{route.track.seconds ? `, ${clock(route.track.seconds, true)}` : ''}{route.track.hasEle ? `, ${Math.round(route.track.gain * (d.unit === 'km' ? 1 : 3.28084))} ${d.unit === 'km' ? 'm' : 'ft'} up` : ''}{route.sample && <><br />Sample data. Nobody recorded this.</>}</> : 'No route loaded.'}</p><button className="btn" onClick={() => fileRef.current?.click()}>Use my GPX file</button><p className="fine">Read here in the page. It is not uploaded or saved.</p></div>
          {outside && <p className="msg">Your route is not on this ground, so it is left off. Curtain and Kilometres work anywhere.</p>}
          <label className="fld"><span>Sample routes</span><select value={route?.sampleId ?? ''} onChange={e => { const id = e.target.value as SampleId; if (!id) return; const r = sampleRoute(id); setRoute(r); const t = terrainFor(r); const nd = { ...d, ...(subject === 'terrain' && t ? { terrainId: t.id, tview: TERRAIN_VIEW[t.id] } : {}) }; if (subject === 'terrain' && !t) { go('curtain'); return; } const w = autoWords(nd, r); setD({ ...nd, ...(touched.title ? {} : { title: w.title }), ...(touched.subtitle ? {} : { subtitle: w.subtitle }), ...(touched.date ? {} : { date: w.date }) }); }}><option value="">Your own file</option>{SAMPLES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
          {route?.sampleId && <button className="link" onClick={() => { const x = SAMPLES.find(q => q.id === route.sampleId)!; saveBlob(new Blob([sampleText(x.id)], { type: 'application/gpx+xml' }), x.file); }}>Save this sample as a GPX file</button>}
          {subject === 'terrain' && <label className="tick"><input type="checkbox" checked={d.showRoute} onChange={e => patch({ showRoute: e.target.checked })} />Draw the route</label>}</>}
        {subject === 'trio' && <TrioFields d={d} patch={patch} />}
        {subject === 'trip' && <StopFields d={d} patch={patch} />}
        {(subject !== 'place') && <fieldset className="pair"><legend>Distances in</legend>{(['km', 'mi'] as const).map(u => <label key={u}><input type="radio" name="unit" checked={d.unit === u} onChange={() => patch({ unit: u })} />{u === 'km' ? 'Kilometres' : 'Miles'}</label>)}</fieldset>}
      </section>
      <section><h2>Words</h2>
        <label className="fld"><span>Title</span><input value={d.title} maxLength={48} onChange={e => patch({ title: e.target.value }, { title: true })} /></label>
        <label className="fld"><span>Second line</span><input value={d.subtitle} maxLength={60} onChange={e => patch({ subtitle: e.target.value }, { subtitle: true })} /></label>
        <label className="fld"><span>Small note</span><input value={d.inscription} maxLength={70} placeholder="Optional" onChange={e => patch({ inscription: e.target.value }, { inscription: true })} /></label>
        <label className="fld"><span>Date</span><input type="date" value={d.date} onChange={e => patch({ date: e.target.value }, { date: true })} /></label>
        {d.comp === 'nightflight' && <p className="fine">The date sets the shape of the moon. Leave it empty for no moon.</p>}
        {missing.length > 0 && <p className="msg bad" role="alert">{typeById(d.type).name} cannot draw {missing.map(c => `“${c}”`).join(' ')}. {missing.length > 1 ? 'They' : 'It'} would print as a question mark. The type here covers Latin alphabets only.</p>}
      </section>
      <section><h2>Ink</h2><div className="inks" role="radiogroup" aria-label="Palette">{PALETTES.map(p => <label key={p.id} className="ink"><input type="radio" name="pal" checked={d.palette === p.id} onChange={() => patch({ palette: p.id }, { palette: true })} /><span className="chips" aria-hidden="true">{p.swatches.map((c, i) => <i key={i} style={{ background: c }} />)}</span><span className="nm">{p.name}</span></label>)}</div><p className="fine">{PALETTES.find(p => p.id === d.palette)?.note}.</p>
        {(d.comp === 'blockwork' || d.comp === 'lettered') && d.colourBy === 'bearing' && <button className="link" onClick={() => patch({ colourShift: (d.colourShift + 1) % 6 })}>Move the colours round by one</button>}</section>
      <section><h2>Lettering</h2><div className="types" role="radiogroup" aria-label="Lettering">{TYPESETS.map(t => <label key={t.id}><input type="radio" name="type" checked={d.type === t.id} onChange={() => patch({ type: t.id }, { type: true })} /><span><b>{t.name}</b>{t.note}</span></label>)}</div></section>
      <section><h2>Paper</h2><div className="sizes" role="radiogroup" aria-label="Paper size">{SIZES.map(z => <label key={z.id} title={z.note}><input type="radio" name="size" checked={d.size === z.id} onChange={() => patch({ size: z.id })} /><span className="sheetic" style={{ width: z.w / 14, height: z.h / 14 }} aria-hidden="true" /><span>{z.label}</span></label>)}</div></section>
      <ExportPanel scene={scene} design={d} bleed={bleed} setBleed={setBleed} marks={marks} setMarks={setMarks} />
    </aside>
  </div>;
}

function Rulers({ w, h, s, bleed, unit, t }: { w: number; h: number; s: number; bleed: number; unit: 'mm' | 'in'; t: number }) {
  const step = unit === 'in' ? 25.4 : 10, lab = unit === 'in' ? (w > 500 ? 6 : 2) : 5, draw = (len: number, vert: boolean) => { const n = Math.floor(len / step + 1e-6), o = []; for (let i = 0; i <= n; i++) { const p = t + (bleed + i * step) * s, big = i % lab === 0; o.push(vert ? <path key={i} d={`M${t - (big ? 9 : 5)} ${p}H${t - 1}`} /> : <path key={i} d={`M${p} ${t - (big ? 9 : 5)}V${t - 1}`} />); if (big && i) o.push(vert ? <text key={`t${i}`} transform={`translate(${t - 12} ${p}) rotate(-90)`} textAnchor="middle">{i}</text> : <text key={`t${i}`} x={p} y={t - 13} textAnchor="middle">{i}</text>); } return o; };
  return <svg className="rulers" aria-hidden="true" width={t + (w + bleed * 2) * s} height={t + (h + bleed * 2) * s}>{draw(w, false)}{draw(h, true)}<text x={2} y={t - 13}>{unit === 'in' ? 'in' : 'cm'}</text></svg>;
}
type P = (p: Partial<Design>, t?: Touched) => void;
function PlaceFields({ d, patch, touched, pinning, setPinning }: { d: Design; patch: P; touched: Touched; pinning: boolean; setPinning: (v: boolean) => void }) {
  const p = PLACES.find(x => x.id === d.placeId)!, [ll, setLl] = useState(''), [err, setErr] = useState('');
  const apply = () => { const q = parseLatLon(ll); if (!q) { setErr('Write it like 48.8554, 2.3450.'); return; } const near = PLACES.map(x => ({ x, m: haversine(x, q) })).sort((a, b) => a.m - b.m)[0], [x, y] = localFrame(near.x).fwd(q); if (Math.abs(x) > near.x.hx || Math.abs(y) > near.x.hy) { setErr(`That is ${Math.round(near.m / 1000).toLocaleString('en-US')} km from the middle of ${near.x.name}, the nearest map in this demo.`); return; } setErr(''); const nd = { ...d, placeId: near.x.id }; const w = autoWords(nd, null); patch({ placeId: near.x.id, spot: q, marker: true, view: { cx: x, cy: y, span: Math.min(d.view.span, 5000) }, ...(touched.title ? {} : { title: w.title }), ...(touched.subtitle ? {} : { subtitle: '' }) }); };
  return <><label className="fld"><span>Place</span><select value={d.placeId} onChange={e => { const id = e.target.value, q = PLACES.find(x => x.id === id)!, w = autoWords({ ...d, placeId: id }, null); patch({ placeId: id, spot: q.spot, view: spotView(id, Math.min(d.view.span, 6000)), ...(touched.title ? {} : { title: w.title }), ...(touched.subtitle ? {} : { subtitle: w.subtitle }) }); }}>{PLACES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <form className="fld join" onSubmit={e => { e.preventDefault(); apply(); }}><label htmlFor="ll">The exact spot</label><div><input id="ll" value={ll} onChange={e => setLl(e.target.value)} placeholder={formatLatLon(d.spot)} aria-describedby="llh" aria-invalid={!!err} /><button>Set</button></div><p id="llh" className={err ? 'fine bad' : 'fine'}>{err || `Paste coordinates inside ${p.name}, or point at the map.`}</p></form>
    {d.comp !== 'nightflight' && <button className="link" aria-pressed={pinning} onClick={() => setPinning(!pinning)}>{pinning ? 'Stop pointing' : 'Point at the map'}</button>}
    <label className="tick"><input type="checkbox" checked={d.marker} onChange={e => patch({ marker: e.target.checked })} />Mark the spot</label>
    {d.comp === 'blockwork' && <fieldset className="pair"><legend>Shape</legend>{([['bleed', 'Edge to edge'], ['roundel', 'Big disc'], ['arch', 'Arch']] as const).map(([v, l]) => <label key={v}><input type="radio" name="crop" checked={d.crop === v} onChange={() => patch({ crop: v })} />{l}</label>)}</fieldset>}
    {d.comp !== 'nightflight' && <label className="fld"><span>Colour the blocks by</span><select value={d.colourBy} onChange={e => patch({ colourBy: e.target.value as Design['colourBy'] })}><option value="bearing">The bearing they are built on</option><option value="distance">Distance from the spot</option><option value="size">Their size</option></select></label>}</>;
}
function TrioFields({ d, patch }: { d: Design; patch: P }) {
  const L = ['First circle', 'Second circle', 'Where they meet']; const set = (i: number, v: Partial<Design['trio'][0]>) => patch({ trio: d.trio.map((t, j) => (j === i ? { ...t, ...v } : t)) as Design['trio'] }, { trio: true });
  return <>{d.trio.map((t, i) => <fieldset className="duo" key={i}><legend>{L[i]}</legend><label><span className="vh">{L[i]} city</span><select value={t.placeId} onChange={e => { const p = PLACES.find(x => x.id === e.target.value)!; set(i, { placeId: p.id, spot: undefined, label: p.name }); }}>{PLACES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label><span className="vh">{L[i]} label</span><input value={t.label} maxLength={40} onChange={e => set(i, { label: e.target.value })} /></label></fieldset>)}</>;
}
function StopFields({ d, patch }: { d: Design; patch: P }) {
  const [q, setQ] = useState(''), hits = useMemo(() => searchCities(q), [q]); const add = (c: City) => { patch({ stops: [...d.stops, c] }); setQ(''); }; const mv = (i: number, by: number) => { const s = d.stops.slice(), [x] = s.splice(i, 1); s.splice(i + by, 0, x); patch({ stops: s }); };
  return <><ol className="stops">{d.stops.map((s, i) => <li key={`${s.name}${i}`}><span>{s.name}</span><button aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => mv(i, -1)}>Up</button><button aria-label={`Remove ${s.name}`} disabled={d.stops.length <= 2} onClick={() => patch({ stops: d.stops.filter((_, j) => j !== i) })}>Remove</button></li>)}</ol>
    {d.stops.length < 9 ? <div className="fld"><label htmlFor="city">Add a stop</label><input id="city" value={q} onChange={e => setQ(e.target.value)} placeholder="Start typing a city" autoComplete="off" onKeyDown={e => { if (e.key === 'Enter' && hits[0]) { e.preventDefault(); add(hits[0]); } }} />{q && <ul className="hits">{hits.map(c => <li key={c.name + c.country + c.lat}><button onClick={() => add(c)}>{c.name}<small>{c.country}</small></button></li>)}{!hits.length && <li className="none">No city by that name in the list of 5,700. Try the nearest larger one.</li>}</ul>}</div> : <p className="fine">Nine stops is the most that stays readable.</p>}</>;
}
