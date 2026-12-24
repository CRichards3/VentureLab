import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import { COMPS, compById, type Subject } from '../compositions';
import type { CompId, Design } from '../compositions/design';
import { normaliseDesign } from '../compositions/normalise';
import { showDesign } from '../compositions/presets';
import { PALETTES } from '../engine/palettes';
import { sheet, sizeById } from '../engine/units';
import type { Scene } from '../engine/scene';
import { placeMeta } from '../data/places';
import { heldLake } from '../data/lakes';
import { terrainMeta } from '../data/terrain';
import { parseRef } from '../data/need';
import type { SampleId } from '../data/samples';
import { haversine, localFrame, type LL } from '../engine/geo';
import { loadFonts } from '../fonts/load';
import { loadSpecimens } from '../fonts/ui';
import { widen } from '../order/place';
import { routeOnTerrain } from '../compositions/terrainkit';
import { paint, Render } from './PrintCanvas';
import { ExportPanel } from './ExportPanel';
import { Batch } from './Batch';
import { Licences } from './Licences';
import { LookPanel, PaperPanel, PlacePanel, WordsPanel, type Bench } from './Panels';
import type { Found } from './Search';
import { designKey, goTo, groundFor, hasServer, OCCASIONS, readRouteFile, routeDate, sampleRoute, sceneLive, subjectName, switchComp, type LoadedRoute, type Touched } from './studio';

const KEY = 'hachure.bench.v2';
interface Work { d: Design; route: LoadedRoute | null; touched: Touched }
function initial(q: URLSearchParams): Work {
  const c = q.get('c') as CompId | null, o = OCCASIONS.find(x => x.id === q.get('o')), want = o?.comp ?? (c && COMPS.some(x => x.id === c) ? c : null);
  if (!want) try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.d && COMPS.some(x => x.id === s.d.comp)) return { d: normaliseDesign(s.d), touched: s.touched ?? {}, route: s.sample ? sampleRoute(s.sample) : null }; } catch { /* private mode or an old shape: start fresh */ }
  const s = showDesign(want ?? 'ripple', o?.over); return { d: normaliseDesign(s.design), touched: {}, route: s.sample ? sampleRoute(s.sample) : null };
}
const SUBJECTS: Subject[] = ['lake', 'place', 'trio', 'terrain', 'route', 'trip'], TABS = [['place', 'Place'], ['words', 'Words'], ['look', 'Look'], ['paper', 'Paper'], ['file', 'File']] as const; type Tab = (typeof TABS)[number][0];

export function App({ query }: { query: URLSearchParams }) {
  loadFonts(); useEffect(loadSpecimens, []);
  const [work, setWork] = useState<Work>(() => initial(query)), past = useRef<Work[]>([]), next = useRef<Work[]>([]), last = useRef({ tag: '', t: 0 }), [, bump] = useState(0); const { d, route, touched } = work;
  const [scene, setScene] = useState<Scene | null>(null), [busy, setBusy] = useState('Drawing'), [error, setError] = useState(''), [note, setNote] = useState(''), [sheetView, setSheet] = useState<null | 'comps' | 'palettes'>(null), [tab, setTab] = useState<Tab>('place'), [pinning, setPinning] = useState<number | null>(null), [over, setOver] = useState(false), [bleed, setBleed] = useState(0), [marks, setMarks] = useState(false), [dialog, setDialog] = useState<null | 'batch' | 'licences'>(null);
  const cv = useRef<HTMLCanvasElement>(null), table = useRef<HTMLDivElement>(null), fileRef = useRef<HTMLInputElement>(null), ghost = useRef<HTMLSpanElement>(null); const [box, setBox] = useState({ w: 600, h: 700 });
  const info = compById(d.comp), subject = info.subject, paper = sheet(d.size, d.shape), key = designKey(d, route);

  // ---- every change goes through here, so every change can be undone; typing and sliding count as one step
  const commit = useCallback((f: (w: Work) => Work, tag = '') => setWork(w => { const n = f(w); if (n === w) return w; const now = performance.now(); if (!(tag && tag === last.current.tag && now - last.current.t < 1200)) { past.current.push(w); if (past.current.length > 80) past.current.shift(); } last.current = { tag, t: now }; next.current = []; return n; }), []);
  const undo = useCallback(() => setWork(w => { const p = past.current.pop(); if (!p) return w; next.current.push(w); last.current.tag = ''; return p; }), []), redo = useCallback(() => setWork(w => { const p = next.current.pop(); if (!p) return w; past.current.push(w); last.current.tag = ''; return p; }), []);
  useEffect(() => bump(n => n + 1), [work]);
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || dialog) return; const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); (e.shiftKey ? redo : undo)(); } else if (k === 'y') { e.preventDefault(); redo(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [undo, redo, dialog]);
  const patch = (p: Partial<Design>, t: Touched = {}, tag = '') => { setNote(''); commit(w => ({ ...w, d: normaliseDesign({ ...w.d, ...p, ...(p.markers?.[0] && p.markers.length && p.markers[0] !== w.d.markers[0] ? { spot: { lat: p.markers[0].lat, lon: p.markers[0].lon } } : {}) }), touched: { ...w.touched, ...t } }), tag); };

  // on a phone the drawers are one row, so bring the open one into view
  useEffect(() => { const c = document.querySelector('.cabinet'), o = c?.querySelector<HTMLElement>('[aria-current]'); if (c && o && c.scrollWidth > c.clientWidth) c.scrollLeft = o.offsetLeft - c.clientWidth / 2 + o.offsetWidth / 2; }, [d.comp]);
  // remember the bench (never the person's own GPX: that stays in memory only)
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ d, touched, sample: route?.sampleId })); } catch { /* storage off */ } }, 400); return () => clearTimeout(t); }, [d, touched, route]);
  useEffect(() => { const el = table.current!; const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  // draw after a short pause so typing stays smooth; a newer change wins over an older one still fetching
  useEffect(() => {
    let dead = false; setBusy('Drawing'); const t = setTimeout(() => { sceneLive(d, route, s => !dead && setBusy(s)).then(s => { if (dead) return; setScene(s); setError(''); if (subject === 'lake' && !touched.title && d.title === 'Right here') { const n = heldLake(d.lakeId)?.name; if (n) setWork(w => (w.d === d ? { ...w, d: { ...w.d, title: n } } : w)); } }).catch(e => { if (dead) return; setError((e as Error).message); setScene(null); }).finally(() => { if (!dead) setBusy(''); }); }, 90); return () => { dead = true; clearTimeout(t); };
  }, [key]); // eslint-disable-line
  const phone = box.w < 560, rul = phone ? 0 : 26, pad = phone ? 14 : 34, sw = paper.w + bleed * 2, sh = paper.h + bleed * 2, s = Math.min((box.w - rul - pad * 2) / sw, (box.h - rul - pad * (phone ? 2 : 1) - (phone ? 0 : 62)) / sh), pw = Math.max(60, sw * s), ph = Math.max(60, sh * s);
  useEffect(() => { if (cv.current && scene && !sheetView) { paint(cv.current, scene, pw, { bleed }); cv.current.style.transform = ''; } }, [scene, pw, bleed, sheetView]);

  // ---- choosing what to draw
  const go = (c: CompId) => { const r = switchComp(d, c, touched, route); commit(w => ({ ...w, d: normaliseDesign(r.design), route: r.route })); setNote(r.note); setPinning(null); setSheet(null); };
  const goto = (f: Found) => { setNote(''); const at: LL = { lat: f.lat, lon: f.lon }, n = { ...goTo(d, at, f.name, f.region, touched), ...(f.water ? { markers: [] } : {}) }, id = subject === 'place' ? n.placeId : subject === 'terrain' ? n.terrainId : n.lakeId; if (parseRef(id) && !hasServer) { setNote(`${f.name || 'That spot'} is not built into this page. Start Hachure with “npm start”, and this box will draw anywhere.`); return; } commit(w => ({ ...w, d: normaliseDesign(n), touched: { ...w.touched, place: true } })); setPinning(null); };
  const useRoute = (r: LoadedRoute, w: Work): { work: Work; note: string } => {
    let nd = { ...w.d, showRoute: true }, said = ''; if (!compById(nd.comp).route) nd = switchComp(nd, 'curtain', w.touched, r).design;
    if (compById(nd.comp).subject !== 'route') { const g = groundFor(nd, r); if (g) nd = g; else { const was = compById(nd.comp).name; nd = switchComp(nd, 'curtain', w.touched, r).design; said = `That route is outside the ground built into this page, so it is shown as a Curtain instead of ${was}. Start Hachure with “npm start” to draw it anywhere.`; } }
    if (!w.touched.title) nd.title = r.name.replace(/ \(sample\)$/, '') || nd.title; if (!w.touched.subtitle) nd.subtitle = ''; if (!w.touched.inscription) nd.inscription = ''; if (!w.touched.date) nd.date = routeDate(r); return { work: { d: normaliseDesign(nd), route: r, touched: w.touched }, note: [said, ...r.warnings].filter(Boolean).join(' ') };
  };
  const useSample = (id: SampleId | '') => { if (!id) { commit(w => ({ ...w, route: w.route?.sample ? null : w.route })); return; } const r = useRoute(sampleRoute(id), work); commit(() => r.work); setNote(r.note); };
  const takeFile = async (f?: File | null) => {
    if (!f) return; setNote(''); if (fileRef.current) fileRef.current.value = '';
    try {
      if (/\.json$/i.test(f.name) || f.type === 'application/json') { if (f.size > 2e6) throw new Error('That is too large to be a design.'); const j = JSON.parse(await f.text()), raw = j.design ?? j; if (!raw || !COMPS.some(c => c.id === raw.comp)) throw new Error('It is not a design saved from Hachure.'); const sm = raw.sample ?? j.sample; commit(() => ({ d: normaliseDesign(raw), route: sm ? sampleRoute(sm) : null, touched: { title: true, subtitle: true, date: true, inscription: true, palette: true, type: true, trio: true, place: true } })); setNote(j.ownRoute ? `Opened ${f.name}. It used your own route “${j.ownRoute}”, which is never saved in a design: add the GPX file again.` : `Opened ${f.name}.`); return; }
      const r = useRoute(await readRouteFile(f), work); commit(() => r.work); setSheet(null); setNote(r.note); if (compById(r.work.d.comp).route) setTab('place');
    } catch (e) { setNote(`Could not read ${f.name}. ${(e as Error).message}`); }
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void takeFile(e.dataTransfer.files[0]); };

  // ---- pan, zoom, turn, and marks that can be dragged
  const field = subject === 'terrain' ? 'tview' : subject === 'lake' ? 'lview' : 'view', v = scene?.view, canPan = !!v && ['place', 'terrain', 'lake'].includes(subject), canTurn = ['curtain', 'nightflight', 'outlook'].includes(d.comp), canZoom = canPan || ['nightflight', 'overlap', 'throughline', 'outlook'].includes(d.comp);
  const live = v ?? { ...d[field] }, base = subject === 'place' ? placeMeta(d.placeId) : terrainMeta(d.terrainId), bakedMax = Math.min(base.hx, base.hy) * 1.8, fit = subject === 'lake' && heldLake(d.lakeId) ? Math.max(heldLake(d.lakeId)!.hx, heldLake(d.lakeId)!.hy) * 5 : 0; const range: [number, number] | null = !canZoom ? null : d.comp === 'overlap' || d.comp === 'throughline' ? [1200, 6500] : d.comp === 'nightflight' ? [2500, 9000] : d.comp === 'outlook' ? [9000, hasServer ? 60000 : 42000] : subject === 'lake' ? [1500, Math.max(6000, fit)] : subject === 'terrain' ? [3000, hasServer ? 300000 : bakedMax] : ['doorstep', 'lamplight'].includes(d.comp) ? [700, 3000] : d.comp === 'homeward' ? [1200, 6000] : [900, hasServer ? 60000 : bakedMax]; const span = canPan ? live.span : d[field].span || 30000;
  const setView = (nv: { cx: number; cy: number; span: number }, tag: string) => commit(w => ({ ...w, d: widen(normaliseDesign({ ...w.d, [field]: nv }), hasServer) }), tag);
  const pan = (dx: number, dy: number) => { const m = live.span / Math.min(paper.w, paper.h); setView({ cx: live.cx - dx * m, cy: live.cy + dy * m, span: live.span }, 'pan'); }; // dx, dy in mm of paper
  const setSpan = (m: number) => { const x = range ? Math.max(range[0], Math.min(range[1], m)) : m; setView(canPan ? { cx: live.cx, cy: live.cy, span: x } : { ...d[field], span: x }, 'zoom'); }, zoom = (f: number) => setSpan(span * f), turn = (a: number) => patch({ heading: (((d.heading + a) % 360) + 360) % 360 }, {}, 'turn');
  const toMm = (e: { clientX: number; clientY: number }) => { const r = cv.current!.getBoundingClientRect(), mm = sw / r.width; return [(e.clientX - r.left) * mm - bleed, (e.clientY - r.top) * mm - bleed] as const; };
  const ground = (x: number, y: number): LL | null => { if (!v || !scene?.origin) return null; const m = v.span / v.w, p = localFrame(scene.origin).inv(v.cx + (x - v.px) * m, v.cy - (y - v.py) * m); return { lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6) }; };
  const onSheet = (p: LL): [number, number] | null => { if (!v || !scene?.origin) return null; const [x, y] = localFrame(scene.origin).fwd(p), k = v.w / v.span; return [v.px + (x - v.cx) * k, v.py - (y - v.cy) * k]; };
  const putMark = (i: number, p: LL) => patch({ markers: d.markers.length ? d.markers.map((m, j) => (j === i ? { ...m, ...p } : m)) : [{ ...p, style: 'dot', label: '' }] }, { place: true });
  const drag = useRef<{ x: number; y: number; mark: number } | null>(null);
  const down = (e: RPE) => { if (e.button) return; const [x, y] = toMm(e); if (pinning !== null) { const p = ground(x, y); if (p) putMark(pinning, p); setPinning(null); return; } const grab = v ? d.markers.findIndex(m => { const q = onSheet(m); return q && Math.hypot(q[0] - x, q[1] - y) * s < (e.pointerType === 'touch' ? 26 : 15); }) : -1; if (grab < 0 && !canPan && !canTurn) return; drag.current = { x: e.clientX, y: e.clientY, mark: grab }; cv.current!.setPointerCapture(e.pointerId); };
  const move = (e: RPE) => { const g = drag.current; if (!g || !cv.current) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (g.mark >= 0) { const el = ghost.current!, r = cv.current.getBoundingClientRect(); el.style.display = 'block'; el.style.left = `${e.clientX - r.left}px`; el.style.top = `${e.clientY - r.top}px`; } else cv.current.style.transform = canPan ? `translate(${dx}px,${dy}px)` : `translate(${dx * 0.25}px,0)`; };
  const up = (e: RPE) => { const g = drag.current; drag.current = null; if (ghost.current) ghost.current.style.display = 'none'; if (!g || !cv.current) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.abs(dx) + Math.abs(dy) < 3) { cv.current.style.transform = ''; return; } if (g.mark >= 0) { const p = ground(...toMm(e)); if (p) putMark(g.mark, p); } else if (canPan) pan(dx / s, dy / s); else turn(-dx * 0.35); setTimeout(() => { if (cv.current && !drag.current) cv.current.style.transform = ''; }, 400); };
  const wheel = useRef<(e: WheelEvent) => void>(() => {}); wheel.current = e => { if (!canZoom || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.004)); }; useEffect(() => { const el = table.current!, f = (e: WheelEvent) => wheel.current(e); el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  const keys = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey) return; const st = paper.w * 0.06, k: Record<string, () => void> = { ...(canPan ? { ArrowLeft: () => pan(st, 0), ArrowRight: () => pan(-st, 0), ArrowUp: () => pan(0, st), ArrowDown: () => pan(0, -st) } : canTurn ? { ArrowLeft: () => turn(-10), ArrowRight: () => turn(10) } : {}), ...(canZoom ? { '+': () => zoom(0.85), '=': () => zoom(0.85), '-': () => zoom(1.18) } : {}), Escape: () => setPinning(null) }; if (k[e.key]) { e.preventDefault(); k[e.key](); } };
  const centre = () => { if (scene?.origin) { const [cx, cy] = localFrame(scene.origin).fwd(d.spot); setView({ cx, cy, span: live.span }, ''); } };

  const routeOff = useMemo(() => { if (!route || subject === 'route' || !info.route) return false; if (subject === 'terrain') return !routeOnTerrain(terrainMeta(d.terrainId) as any, route); const p = placeMeta(d.placeId), c = { lat: (route.track.bbox[1] + route.track.bbox[3]) / 2, lon: (route.track.bbox[0] + route.track.bbox[2]) / 2 }; return haversine(p, c) > Math.hypot(p.hx, p.hy); }, [route, d.terrainId, d.placeId, d.comp]); // eslint-disable-line
  const bench: Bench = { d, route, patch, goto, pinning, setPinning, pickFile: () => fileRef.current?.click(), useSample, routeOff, span, spanRange: range, setSpan };
  const reset = () => { const x = showDesign(d.comp); commit(() => ({ d: normaliseDesign(x.design), touched: {}, route: x.sample ? sampleRoute(x.sample) : null })); setNote(''); };
  const needs = error && /not built into the page/.test(error), hint = busy || (pinning !== null ? 'Click the map where it belongs' : sheetView ? 'Pick one to work on it' : canPan ? 'Drag the map or a mark' : canTurn ? 'Drag sideways to turn it' : '');
  const tabKey = (e: KeyboardEvent) => { const i = TABS.findIndex(t => t[0] === tab), n = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : -1; if (n >= 0) { e.preventDefault(); setTab(TABS[n][0]); document.getElementById(`tab-${TABS[n][0]}`)?.focus(); } };
  return <div className={`app ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={e => { if (e.currentTarget === e.target || !e.relatedTarget) setOver(false); }} onDrop={drop}>
    <header className="bar"><a className="mark" href="#/">Hachure</a><div className="views" role="group" aria-label="View"><button aria-pressed={!sheetView} onClick={() => setSheet(null)}>{phone ? 'Print' : 'One print'}</button><button aria-pressed={sheetView === 'comps'} onClick={() => setSheet('comps')}>{phone ? 'Drawings' : 'All drawings'}</button><button aria-pressed={sheetView === 'palettes'} onClick={() => setSheet('palettes')}>{phone ? 'Palettes' : 'All palettes'}</button></div><button className="plainbtn" disabled={!past.current.length} onClick={undo}>Undo</button><button className="plainbtn" disabled={!next.current.length} onClick={redo}>Redo</button><button className="plainbtn far" onClick={reset}>Start over</button></header>
    <nav className="cabinet" aria-label="Drawings">{SUBJECTS.map(sj => <div className="case" key={sj}><h2>{subjectName[sj]}</h2>{COMPS.filter(c => c.subject === sj).map(c => <button key={c.id} className="drawer" aria-current={c.id === d.comp || undefined} title={c.line} onClick={() => go(c.id)}><span className="card">{c.name}</span><span className="pull" aria-hidden="true" /></button>)}</div>)}</nav>
    <div className="table" ref={table} aria-busy={!!busy}>
      {sheetView ? <div className="contact" tabIndex={0} aria-label="Contact sheet">{(sheetView === 'comps' ? COMPS.map(c => { const x = showDesign(c.id); return { k: c.id, name: c.name, d: normaliseDesign(x.design), r: x.sample ? sampleRoute(x.sample) : null, act: () => go(c.id), on: c.id === d.comp }; }) : PALETTES.map(p => ({ k: p.id, name: p.name, d: { ...d, palette: p.id }, r: route, act: () => { patch({ palette: p.id }, { palette: true }); setSheet(null); }, on: p.id === d.palette }))).map(x => <button key={x.k} className="frame" aria-current={x.on || undefined} onClick={x.act}><Render design={x.d} route={x.r} alt="" /><span>{x.name}</span></button>)}{sheetView === 'comps' && <p className="fine all">These are samples. Your own place, words and paper size carry over when you pick one.</p>}</div>
        : <div className="bench" style={{ width: pw + rul, height: ph + rul, marginTop: Math.max(phone ? 14 : 24, (box.h - (phone ? 0 : 56) - ph - rul) / 2) }}>{rul > 0 && <Rulers w={paper.w} h={paper.h} s={s} bleed={bleed} unit={sizeById(d.size).unit} t={rul} />}
          <div className="paper" style={{ left: rul, top: rul, width: pw, height: ph }}><canvas ref={cv} style={{ width: pw, height: ph, cursor: pinning !== null ? 'crosshair' : canPan ? 'grab' : canTurn ? 'ew-resize' : 'default', touchAction: canPan || canTurn || pinning !== null ? 'none' : 'auto', visibility: error ? 'hidden' : 'visible' }} tabIndex={0} role="img" aria-label={`Preview: ${info.name}, ${d.title || 'untitled'}, ${sizeById(d.size).label}, ${d.shape}. ${canPan ? 'Arrow keys move the map, plus and minus zoom.' : canTurn ? 'Left and right arrows turn it.' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} /><span className="ghost" ref={ghost} aria-hidden="true" />
            {bleed > 0 && <span className="trim" style={{ inset: bleed * s }} aria-hidden="true" />}{busy.startsWith('Fetching') && <span className="wait" aria-hidden="true"><i /></span>}{error && <div className="empty" role="alert"><p>{error}</p>{subject === 'route' && !route && <button className="btn" onClick={() => fileRef.current?.click()}>Choose a GPX file</button>}{(needs || subject !== 'route') && <button className="btn quiet" onClick={past.current.length ? undo : reset}>{past.current.length ? 'Go back one step' : 'Show the sample'}</button>}</div>}</div></div>}
      {!sheetView && (canPan || canTurn || canZoom) && <div className="hands" role="group" aria-label="Move the picture">{canTurn && <><button onClick={() => turn(-15)}>Turn left</button><button onClick={() => turn(15)}>Turn right</button></>}{canZoom && <><button onClick={() => zoom(0.8)} aria-label="Zoom in">Closer</button><button onClick={() => zoom(1.25)} aria-label="Zoom out">Further</button></>}{canPan && <button onClick={centre}>Centre</button>}</div>}
      <p className={`status${sheetView ? ' vh' : ''}`} role="status">{hint}</p>
      {over && <div className="dropping" aria-hidden="true"><p>Drop a GPX file or a saved design anywhere</p></div>}
    </div>
    <aside className="ticket" aria-label="Job ticket">
      <input ref={fileRef} type="file" accept=".gpx,.json,application/gpx+xml,text/xml,application/json" hidden aria-label="GPX file or saved design" onChange={e => void takeFile(e.target.files?.[0])} />
      <div className="top"><h2>{info.name}</h2><p className="sub">{info.line}.</p></div>
      <div className="tabs" role="tablist" aria-label="Job ticket" onKeyDown={tabKey}>{TABS.map(([id, name]) => <button key={id} id={`tab-${id}`} role="tab" aria-selected={tab === id} aria-controls="panel" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{name}</button>)}</div>
      {!note && scene && scene.notes.some(n => /Move the mark|few streets|No room/.test(n)) && <p className="msg">{scene.notes.filter(n => /Move the mark|few streets|No room/.test(n)).join(' ')}</p>}
      {note && <p className={`msg ${note.startsWith('Could not') ? 'bad' : ''}`} role="alert">{note}</p>}
      <div className="panel" id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
        {tab === 'place' && <PlacePanel {...bench} />}{tab === 'words' && <WordsPanel {...bench} />}{tab === 'look' && <LookPanel {...bench} />}{tab === 'paper' && <PaperPanel {...bench} />}
        {tab === 'file' && <ExportPanel scene={scene} design={d} route={route} bleed={bleed} setBleed={setBleed} marks={marks} setMarks={setMarks} open={() => fileRef.current?.click()} batch={() => setDialog('batch')} licences={() => setDialog('licences')} />}
      </div>
    </aside>
    {dialog === 'batch' && <Batch close={() => setDialog(null)} current={d} />}{dialog === 'licences' && <Licences close={() => setDialog(null)} />}
  </div>;
}


function Rulers({ w, h, s, bleed, unit, t }: { w: number; h: number; s: number; bleed: number; unit: 'mm' | 'in'; t: number }) {
  const step = unit === 'in' ? 25.4 : 10, lab = unit === 'in' ? (Math.max(w, h) > 700 ? 6 : 2) : 5, draw = (len: number, vert: boolean) => { const n = Math.floor(len / step + 1e-6), o = []; for (let i = 0; i <= n; i++) { const p = t + (bleed + i * step) * s, big = i % lab === 0; o.push(vert ? <path key={i} d={`M${t - (big ? 9 : 5)} ${p}H${t - 1}`} /> : <path key={i} d={`M${p} ${t - (big ? 9 : 5)}V${t - 1}`} />); if (big && i) o.push(vert ? <text key={`t${i}`} transform={`translate(${t - 12} ${p}) rotate(-90)`} textAnchor="middle">{i}</text> : <text key={`t${i}`} x={p} y={t - 13} textAnchor="middle">{i}</text>); } return o; };
  return <svg className="rulers" aria-hidden="true" width={t + (w + bleed * 2) * s} height={t + (h + bleed * 2) * s}>{draw(w, false)}{draw(h, true)}<text x={2} y={t - 13}>{unit === 'in' ? 'in' : 'cm'}</text></svg>;
}
