// Packs what the shop page needs: map pieces for the twelve sample prints, card pictures and blank rooms. usage: node scripts/shop-data.mjs [folder with rendered rooms]
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { createRequire } from 'node:module';
import { E, ROOT } from './engine.mjs'; const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
E.loadFonts(); const shop = join(ROOT, 'src/shop'), list = JSON.parse(readFileSync(join(shop, 'products.json'), 'utf8')), service = E.openService(join(ROOT, '.cache')); for (const d of ['data', 'img', 'rooms']) mkdirSync(join(shop, d), { recursive: true }); for (const f of readdirSync(join(shop, 'data'))) if (f.endsWith('.bin')) unlinkSync(join(shop, 'data', f));
const webp = async (jpg, w, h, q, name) => { const c = createCanvas(w, h); c.getContext('2d').drawImage(await loadImage(jpg), 0, 0, w, h); const b = c.toBuffer('image/webp', q); writeFileSync(name, b); return b.length; }; let total = 0;
for (const p of list) {
  const raw = JSON.parse(readFileSync(join(ROOT, 'collection/designs', p.design + '.json'), 'utf8')), { scene, refs } = await E.drawDesign(E.planOrder({ id: p.id, design: raw }).design, null, service);
  // other sizes can ask for a wider piece of the same place; only the widest is packed
  const need = [...refs], square = scene.w === scene.h; for (const size of square ? ['12x12', '16x16', '20x20'] : ['11x14', '16x20', '18x24', '24x36']) need.push(...(await E.drawDesign(E.planOrder({ id: p.id, design: { ...raw, size } }).design, null, service)).refs);
  for (const kind of new Set(need.map(r => r.kind))) { const r = need.filter(x => x.kind === kind).sort((a, b) => b.radius - a.radius)[0], b = await service.fetch(r), f = E.refId(r.kind, r).replace(/[:,]/g, '_') + '.bin'; writeFileSync(join(shop, 'data', f), b); total += b.length; }
  const long = 1000, s = long / Math.max(scene.w, scene.h), j = E.jpeg(scene, { long: 2000, quality: 95 }).data; total += await webp(j, Math.round(scene.w * s), Math.round(scene.h * s), 82, join(shop, 'img', p.id + '.webp'));
}
if (process.argv[2]) for (const f of readdirSync(process.argv[2]).filter(f => /-blank\.webp$/.test(f))) copyFileSync(join(process.argv[2], f), join(shop, 'rooms', f));
console.log((total / 1e6).toFixed(2), 'MB of map pieces and pictures');
