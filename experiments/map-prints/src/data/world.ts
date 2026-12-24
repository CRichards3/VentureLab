import { mesh, merge } from 'topojson-client';
import { inflateText } from './bin';
import worldUri from './world.bin?inline';
import citiesUri from './cities.bin?inline';
import type { LL } from '../engine/geo';
let w: { land: any; borders: any } | null = null;
export function loadWorld() {
  if (!w) { const t = JSON.parse(inflateText(worldUri)); const c = t.objects.countries; w = { land: merge(t, c.geometries), borders: mesh(t, c, (a: any, b: any) => a !== b) }; }
  return w;
}
export interface City extends LL { name: string; country: string }
let cities: (City & { key: string })[] | null = null;
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function loadCities() { return (cities ??= (JSON.parse(inflateText(citiesUri)) as [string, string, number, number][]).map(([name, country, lat, lon]) => ({ name, country, lat, lon, key: fold(name) }))); }
export function searchCities(q: string, n = 7): City[] {
  const k = fold(q.trim()); if (!k) return []; const all = loadCities();
  return [...all.filter(c => c.key.startsWith(k)), ...all.filter(c => !c.key.startsWith(k) && c.key.includes(k))].slice(0, n);
}
