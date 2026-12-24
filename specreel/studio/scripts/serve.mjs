// npm start  -> serves the built studio on http://localhost:4600 and opens it. Only this computer can reach it.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { api, choose } from '../server/api.mjs';
const root = join(import.meta.dirname, '..', 'dist'), port = Number(process.env.PORT ?? 4600);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4' };
if (!existsSync(join(root, 'index.html'))) { console.error('Not built yet. Run: npm run build'); process.exit(1); }
const server = createServer(async (req, res) => {
  try {
    const host = (req.headers.host ?? '').split(':')[0]; if (host !== 'localhost' && host !== '127.0.0.1') { res.writeHead(403); return res.end(); }
    if (await api(req, res)) return; let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (p.endsWith(sep)) p += 'index.html'; const f = join(root, p); if (!f.startsWith(root + sep) || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPE[extname(f)] ?? 'application/octet-stream', 'Content-Length': statSync(f).size, 'Cache-Control': 'no-cache' }); createReadStream(f).pipe(res);
  } catch (e) { if (!res.headersSent) res.writeHead(500); res.end(String(e)); }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Is the studio already open? Otherwise: PORT=4700 npm start` : e); process.exit(1); });
server.listen(port, '127.0.0.1', () => { const u = `http://localhost:${port}`, m = choose(); console.log(`Specreel Studio: ${u}\nCutout model: ${m ?? 'none (run npm run setup; plain backgrounds still work)'}\nPress Ctrl+C to stop.`); if (process.platform === 'darwin' && !process.env.NO_OPEN) spawn('open', [u]); });
