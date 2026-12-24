// prints checks for every composition × size × palette × type
import { createServer } from 'vite'; const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const R = await v.ssrLoadModule('/src/node-render.ts'), C = await v.ssrLoadModule('/src/engine/checks.ts'), U = await v.ssrLoadModule('/src/engine/units.ts'), T = await v.ssrLoadModule('/src/engine/types.ts'); let bad = 0, n = 0;
for (const id of R.ids) for (const s of U.SIZES) for (const t of T.TYPESETS) { const c = C.printChecks(R.render(id, { size: s.id, type: t.id }).scene); n++; if (!c.ok) { bad++; console.log(id, s.id, t.id, c.lines.filter(l => !l.ok).map(l => l.label + ': ' + l.value).join('; ')); } }
console.log(n, 'combinations,', bad, 'with a failed check'); await v.close();
