/** Thumbnail pictures: a clean frame from the film with one or two big lines. Also makes a sheet at phone-grid size, because that is how people see them. */
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { open } from './browser.mjs';
export async function make(id, e, dir) {
  fs.mkdirSync(dir, { recursive: true }); const { b, p } = await open(id), files = [];
  for (const [i, t] of e.thumbs.entries()) {
    const r = await p.evaluate(([a, v, x]) => window.__studio.thumb(a, v, x), [t.t, t.v ?? 'main', t.text]), f = path.join(dir, `${id}-thumbnail-${i + 1}-${t.id}.jpg`);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-frames:v', '1', '-q:v', '2', f], { input: Buffer.from(r.img, 'base64') }); files.push(f); console.log('wrote', path.relative(process.cwd(), f));
  }
  await b.close();
  const sheet = path.join(dir, `${id}-thumbnails-at-phone-size.jpg`), cells = files.map((_, i) => `[${i}]scale=250:-1,pad=262:456:6:6:0x141414[v${i}]`).join(';'), names = files.map((_, i) => `[v${i}]`).join('');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap(f => ['-i', f]), '-filter_complex', `${cells};${names}hstack=${files.length}`, '-frames:v', '1', '-q:v', '2', sheet]);
  return files;
}
