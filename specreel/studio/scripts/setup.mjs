// npm run setup            downloads the cutout models (229 MB, once) and checks them
// npm run setup -- --light downloads only the small one (5 MB)
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { MODELS } from '../server/api.mjs';
const dir = join(import.meta.dirname, '..', 'models'); mkdirSync(dir, { recursive: true });
const sum = async (f) => { const h = createHash('sha256'); await pipeline(createReadStream(f), h); return h.digest('hex'); };
for (const [k, m] of Object.entries(MODELS)) {
  if (k === 'best' && process.argv.includes('--light')) continue; const out = join(dir, m.file);
  if (existsSync(out) && (await sum(out)) === m.sha256) { console.log(`${m.label}: already here`); continue; }
  console.log(`${m.label}: downloading ${m.mb} MB (${m.licence})`); const r = await fetch(m.url).catch((e) => ({ ok: false, status: e.message })); if (!r.ok) { console.error(`  could not download (${r.status}). The studio still works: plain backgrounds are removed without a model.`); process.exitCode = 1; continue; }
  const tmp = out + '.part'; await pipeline(Readable.fromWeb(r.body), createWriteStream(tmp)); if ((await sum(tmp)) !== m.sha256) { rmSync(tmp); console.error('  the file did not match its checksum and was removed. Try again.'); process.exitCode = 1; continue; } renameSync(tmp, out); console.log('  done');
}
