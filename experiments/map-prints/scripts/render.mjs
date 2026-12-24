// Renders sample prints from Node with the same engine the page uses.
// usage: node scripts/render.mjs OUT_DIR [comp,comp|all] [size] [palette] [pdf,svg]
import { createServer } from 'vite'; import { writeFileSync, mkdirSync } from 'node:fs';
const [out, which = 'all', size, palette, fmts = 'pdf'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const R = await v.ssrLoadModule('/src/node-render.ts');
for (const id of which === 'all' ? R.ids : which.split(',')) {
  const t = performance.now(), { scene, pdf, svg } = R.render(id, { ...(size && size !== '-' ? { size } : {}), ...(palette && palette !== '-' ? { palette } : {}) });
  const base = `${out}/${id}${size && size !== '-' ? '-' + size : ''}${palette && palette !== '-' ? '-' + palette : ''}`; let n = [];
  if (fmts.includes('pdf')) { const b = pdf(); writeFileSync(base + '.pdf', b); n.push('pdf ' + (b.length / 1e6).toFixed(2) + ' MB'); } if (fmts.includes('svg')) { const s = svg(); writeFileSync(base + '.svg', s); n.push('svg ' + (s.length / 1e6).toFixed(2) + ' MB'); }
  console.log(id, Math.round(performance.now() - t) + ' ms', n.join(', '), scene.notes.join('; '));
}
await v.close();
