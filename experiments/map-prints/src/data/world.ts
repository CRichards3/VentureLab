import { mesh, merge } from 'topojson-client';
import { inflateText } from './bin';
import worldUri from './world.bin?inline';
let w: { land: any; borders: any } | null = null;
export function loadWorld() {
  if (!w) { const t = JSON.parse(inflateText(worldUri)); const c = t.objects.countries; w = { land: merge(t, c.geometries), borders: mesh(t, c, (a: any, b: any) => a !== b) }; }
  return w;
}
export { searchCities, type City } from './gazetteer';
