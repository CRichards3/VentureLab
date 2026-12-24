import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { execSync } from 'node:child_process';
const root = join(import.meta.dirname, '..');
function playwright() { const r = createRequire(import.meta.url); for (const p of ['playwright', join(execSync('npm root -g').toString().trim(), 'playwright')]) try { return r(p); } catch {} throw new Error('The command-line renderer needs Playwright: npm i -g playwright && npx playwright install chromium. The studio itself does not.'); }
export const TYPE = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
export const dataUrl = (f) => `data:${TYPE[extname(f).toLowerCase()]};base64,${readFileSync(f).toString('base64')}`;
/** Photos in a project file may be paths next to it. */
export function readProject(file) { const p = JSON.parse(readFileSync(file, 'utf8')), at = (s) => (s && !s.startsWith('data:') ? dataUrl(resolve(dirname(file), s)) : s); for (const ph of p.photos) { ph.src = at(ph.src); delete ph.original; } if (p.look.logo) p.look.logo = at(p.look.logo); return p; }
/** Starts the local server if it is not already running. DEV=1 uses the source through Vite instead of the build. */
export async function serve() {
  const port = Number(process.env.PORT ?? 4600), url = `http://localhost:${port}`, up = async () => fetch(url + '/render.html').then((r) => r.ok).catch(() => false); if (await up()) return { url, stop() {} };
  const c = process.env.DEV ? spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' }) : spawn(process.execPath, [join(root, 'scripts/serve.mjs')], { cwd: root, env: { ...process.env, NO_OPEN: '1' }, stdio: ['ignore', 'ignore', 'inherit'] }); for (let i = 0; i < 100; i++) { if (await up()) return { url, stop: () => c.kill() }; await new Promise((r) => setTimeout(r, 100)); } c.kill(); throw new Error('The local server did not start.');
}
export async function openPage(url) { const b = await playwright().chromium.launch({ args: ['--use-angle=default', '--ignore-gpu-blocklist'] }), page = await b.newPage(); page.on('pageerror', (e) => console.error('page error:', e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.text().includes('THREE') && !m.text().includes('GPU stall'))) console.error('page:', m.text().slice(0, 300)); }); await page.goto(url + '/render.html'); await page.waitForFunction(() => window.specreel); return { b, page }; }
export const fromData = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64');
