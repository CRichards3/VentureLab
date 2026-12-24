import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const dst = fileURLToPath(new URL('../../../preview/water-reports.html', import.meta.url));
mkdirSync(new URL('../../../preview/', import.meta.url), { recursive: true }); copyFileSync(src, dst);
console.log(`preview/water-reports.html ${(statSync(dst).size / 1024).toFixed(0)} KB`);
