import { copyFileSync, existsSync, statSync } from 'node:fs'; const src = new URL('../dist/index.html', import.meta.url).pathname, dir = new URL('../../../preview/', import.meta.url).pathname;
console.log('dist/index.html', (statSync(src).size / 1e6).toFixed(2), 'MB'); if (existsSync(dir)) { copyFileSync(src, dir + 'map-prints.html'); console.log('copied to', dir + 'map-prints.html'); }
