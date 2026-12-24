// Writes the two sample reports and checklists as HTML, for the PDF step.
import { build } from 'vite'; import { mkdirSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
await build({ configFile: false, logLevel: 'error', build: { ssr: 'scripts/samples-entry.ts', outDir: `${out}/b`, emptyOutDir: true, assetsInlineLimit: 1e8 } });
const m = await import(pathToFileURL(`${out}/b/samples-entry.js`).href);
for (const [k, v] of Object.entries(m.samples())) writeFileSync(`${out}/${k}.html`, v as string);
