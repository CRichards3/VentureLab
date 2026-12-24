import { useId, useMemo, useState } from 'react';
import { searchCities } from '../data/gazetteer';
import { positionHelp, readPosition } from '../order/locate';
import type { LL } from '../engine/geo';
import lakes from '../data/lake-names.json';
import { hasServer } from './studio';
export interface Found extends LL { name: string; region: string; /** a lake from the list: the point is out on the water, so it gets no mark */ water?: boolean }
const key = (s: string) => s.toLowerCase().replace(/^lake\s+(of the\s+)?|\s+lake$/g, '');
export function findLakes(q: string, n = 5): Found[] { const k = q.trim().toLowerCase().split(',')[0], bare = key(k); if (bare.length < 2) return []; return (lakes as [string, string, number, number][]).filter(l => l[0].toLowerCase().startsWith(k) || key(l[0]).startsWith(bare)).slice(0, n).map(([name, region, lat, lon]) => ({ name, region, lat, lon, water: true })); }
/** One box for towns, lakes, coordinates and map links. Arrow keys, Enter and Escape work as in any combobox. */
export function Search({ label, hint, lake, onPick, placeholder }: { label: string; hint?: string; lake?: boolean; onPick: (f: Found) => void; placeholder?: string }) {
  const id = useId(), [q, setQ] = useState(''), [on, setOn] = useState(0), [err, setErr] = useState(''), pos = useMemo(() => readPosition(q), [q]);
  const hits = useMemo<Found[]>(() => (pos || !q.trim() ? [] : [...(lake ? findLakes(q) : []), ...searchCities(q, lake ? 3 : 6).map(c => ({ lat: c.lat, lon: c.lon, name: c.name, region: c.country }))]), [q, pos, lake]);
  const pick = (f: Found) => { setQ(''); setErr(''); setOn(0); onPick(f); }, go = () => { if (pos) pick({ ...pos, name: '', region: '' }); else if (hits[on]) pick(hits[on]); else if (q.trim()) setErr(positionHelp(q)); };
  return <div className="fld find"><label htmlFor={id}>{label}</label><div className="join"><div><input id={id} value={q} role="combobox" aria-expanded={hits.length > 0} aria-controls={`${id}l`} aria-activedescendant={hits.length ? `${id}o${on}` : undefined} aria-autocomplete="list" aria-describedby={`${id}h`} aria-invalid={!!err} autoComplete="off" spellCheck={false} placeholder={placeholder ?? 'Town, coordinates or a map link'} onChange={e => { setQ(e.target.value); setOn(0); setErr(''); }}
      onKeyDown={e => { if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); setOn((on + 1) % hits.length); } else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); setOn((on + hits.length - 1) % hits.length); } else if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') { setQ(''); setErr(''); } }} /><button type="button" onClick={go}>Go</button></div></div>
    {hits.length > 0 && <ul className="hits" id={`${id}l`} role="listbox" aria-label={label}>{hits.map((h, i) => <li key={`${h.name}${h.lat}${h.lon}`} id={`${id}o${i}`} role="option" aria-selected={i === on} onPointerEnter={() => setOn(i)} onClick={() => pick(h)}><span>{h.name}</span><small>{h.region}</small></li>)}</ul>}
    <p id={`${id}h`} className={err ? 'fine bad' : 'fine'} role={err ? 'alert' : undefined}>{err || (pos ? 'That reads as a position. Press Go.' : hint ?? (hasServer ? 'For an exact address, right-click it in any map and paste the coordinates.' : ''))}</p></div>;
}
