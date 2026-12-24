// The only two things the studio asks of its local server: which cutout model is installed, and a mask for a small copy of a photo.
// Nothing is stored and nothing leaves this computer.
import { fork } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { freemem, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
export const MODELS = {
  best: { file: 'birefnet-lite.onnx', size: 1024, label: 'BiRefNet lite', url: 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx', sha256: '5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333', mb: 224, licence: 'MIT' },
  light: { file: 'u2netp.onnx', size: 320, label: 'U2-Net small', url: 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx', sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8', mb: 5, licence: 'Apache-2.0' },
};
const path = (k) => join(root, 'models', MODELS[k].file), have = (k) => existsSync(path(k));
/** The best model needs about 7 GB while it runs, so small machines get the light one unless told otherwise. */
export function choose() { const want = process.env.SPECREEL_MODEL; if (want && MODELS[want] && have(want)) return want; if (have('best') && totalmem() > 11e9) return 'best'; return have('light') ? 'light' : have('best') ? 'best' : null; }
let child = null, idle = null, seq = 0; const wait = new Map();
function ask(k, rgb) {
  clearTimeout(idle); if (!child) { child = fork(join(here, 'worker.mjs')); child.on('message', (m) => { wait.get(m.id)?.(m); wait.delete(m.id); }); child.on('exit', () => { child = null; for (const f of wait.values()) f({ error: 'The cutout model stopped, most likely because the computer ran out of memory.' }); wait.clear(); }); }
  return new Promise((r) => { const id = ++seq; wait.set(id, (m) => { idle = setTimeout(() => child?.kill(), 45000); idle.unref?.(); r(m); }); child.send({ id, file: path(k), size: MODELS[k].size, rgb }); });
}
const PORT = join(root, '..', 'portfolio'), samples = () => (existsSync(PORT) ? readdirSync(PORT).filter((d) => existsSync(join(PORT, d, 'project.json'))) : []);
let queue = Promise.resolve();
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
/** Returns true when it handled the request. */
export async function api(req, res) {
  const u = new URL(req.url, 'http://x'); if (!u.pathname.startsWith('/api/')) return false;
  if (u.pathname === '/api/model') { const k = choose(); json(res, 200, k ? { model: k, size: MODELS[k].size, label: MODELS[k].label, freeGB: +(freemem() / 1e9).toFixed(1) } : { model: null }); return true; }
  if (u.pathname === '/api/matte' && req.method === 'POST') {
    const k = choose(); if (!k) { json(res, 503, { error: 'No cutout model is installed. Run: npm run setup' }); return true; }
    const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > 6e6) { json(res, 413, { error: 'Request too large' }); return true; } parts.push(c); } const body = Buffer.concat(parts), s = MODELS[k].size; if (body.length !== s * s * 3) { json(res, 400, { error: 'Expected ' + s * s * 3 + ' bytes' }); return true; }
    const run = queue.then(() => ask(k, body.toString('base64'))); queue = run.catch(() => {}); let r = await run, used = k; if (r.error && k === 'best' && have('light')) { json(res, 409, { error: r.error, retry: 'light', size: MODELS.light.size }); process.env.SPECREEL_MODEL = 'light'; return true; }
    if (r.error) json(res, 500, { error: r.error }); else { res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'X-Model': used }); res.end(Buffer.from(r.mask, 'base64')); } return true;
  }
  // our own demo projects, when the portfolio folder sits next to the studio
  if (u.pathname === '/api/samples') { json(res, 200, samples().map((id) => { const p = JSON.parse(readFileSync(join(PORT, id, 'project.json'), 'utf8')); return { id, name: p.brief.name, direction: p.look.direction, photo: p.photos[0].src }; })); return true; }
  const m = u.pathname.match(/^\/api\/samples\/([a-z0-9-]+)\/(project\.json|photos\/[A-Za-z0-9_-]+\.(webp|jpg|png))$/);
  if (m && samples().includes(m[1]) && existsSync(join(PORT, m[1], m[2]))) { res.writeHead(200, { 'Content-Type': m[3] ? 'image/' + m[3].replace('jpg', 'jpeg') : 'application/json' }); res.end(readFileSync(join(PORT, m[1], m[2]))); return true; }
  json(res, 404, { error: 'Unknown request' }); return true;
}
