import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT } from './lib.mjs';
const src = resolve(ROOT, 'dist/index.html'), dir = resolve(ROOT, '../../preview'); mkdirSync(dir, { recursive: true }); copyFileSync(src, resolve(dir, 'product-video.html')); console.log(`dist/index.html ${(statSync(src).size / 1e6).toFixed(2)} MB, copied to preview/product-video.html`);
