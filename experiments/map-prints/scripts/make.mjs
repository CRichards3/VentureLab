// Makes print files for one order or many. usage: npm run make -- order.json --out DIR [--offline] [--preview 1400] [--no-data]
// Reads JSON (one order or a list) or CSV. Every finished file is read back and measured; the result goes in manifest.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { basename, dirname, extname, join, resolve } from 'node:path';
import { E, ROOT } from './engine.mjs';
const args = process.argv.slice(2), has = n => args.includes(`--${n}`), val = n => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; }, taken = new Set(['out', 'preview', 'cache'].map(n => args.indexOf(`--${n}`) + 1).filter(Boolean)), file = args.find((a, i) => !a.startsWith('--') && !taken.has(i));
const fail = m => { console.error(m); process.exit(1); }; if (!file || has('help')) fail('usage: npm run make -- order.json --out DIR\n       order.json may also be a CSV. samples/orders.csv is an example.'); if (!existsSync(file)) fail(`There is no file at ${file}`);
const out = resolve(val('out') ?? 'orders'), from = resolve(file), dir = dirname(from), T = join(ROOT, 'collection/designs'), templates = Object.fromEntries(readdirSync(T).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(readFileSync(join(T, f), 'utf8'))]));
let list; try { list = E.parseOrders(readFileSync(from, 'utf8')); } catch (e) { fail(`${basename(file)}: ${e.message}`); } for (const n of list.notes) console.log(n); E.loadFonts(); mkdirSync(out, { recursive: true }); const made = []; let bad = 0;
for (const o of list.orders) {
  const dest = join(out, o.id); try {
    // an order made before keeps its own map data, so a reprint is the same print
    const service = E.openService(val('cache') ?? process.env.HACHURE_CACHE ?? join(ROOT, '.cache'), { offline: has('offline'), extracts: [join(dest, 'map-data'), join(dir, 'map-data')] });
    const plan = E.planOrder(o, templates); if (plan.route && (resolve(dir, plan.route) !== join(dir, basename(plan.route)) || extname(plan.route).toLowerCase() !== '.gpx')) throw new Error('A route must be a .gpx file in the same folder as the order list.'); const m = await E.fulfil(plan, service, dest, { orderDir: dir, preview: +(val('preview') ?? 1400), keepData: !has('no-data'), root: out }); made.push(m); if (!m.ok) bad++;
    console.log(`${m.ok ? 'ok  ' : 'FAIL'} ${m.id}: ${m.drawing}, ${m.size}, ${m.files.map(f => `${f.format.toUpperCase()} ${f.widthPx ? `${f.widthPx}×${f.heightPx} at ${f.dpi} dpi` : f.trimMm ? `trim ${f.trimMm.join('×')} mm` : ''} ${(f.bytes / 1e6).toFixed(1)} MB`).join('; ')} (${m.seconds} s)`); for (const x of [...m.problems, ...m.notes]) console.log(`       ${x}`);
  } catch (e) { bad++; made.push({ id: o.id, ok: false, problems: [e.message] }); console.log(`FAIL ${o.id}: ${e.message}`); }
}
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ made: new Date().toISOString(), from: basename(file), orders: made }, null, 1) + '\n'); console.log(`${made.length - bad} of ${made.length} ready. ${join(out, 'manifest.json')}`); process.exit(bad ? 1 : 0);
