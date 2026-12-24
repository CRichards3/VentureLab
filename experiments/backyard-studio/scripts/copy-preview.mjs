import fs from 'fs'; import path from 'path';
const out = path.resolve('../../preview');
if (fs.existsSync(out)) { fs.copyFileSync('dist/index.html', path.join(out, 'backyard-studio.html')); console.log('copied to', path.join(out, 'backyard-studio.html')); }
console.log('dist/index.html', (fs.statSync('dist/index.html').size / 1e6).toFixed(2), 'MB');
