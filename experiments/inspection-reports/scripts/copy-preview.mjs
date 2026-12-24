// Copies the finished single file next to the other prototypes, when that folder exists.
import { copyFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../dist/index.html', import.meta.url)), dir = fileURLToPath(new URL('../../../preview/', import.meta.url));
console.log(`dist/index.html ${(statSync(src).size / 1e6).toFixed(2)} MB`);
if (existsSync(dir)) { copyFileSync(src, dir + 'inspection-reports.html'); console.log('copied to preview/inspection-reports.html'); }
