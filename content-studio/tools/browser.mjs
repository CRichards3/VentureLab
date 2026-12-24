/** Opens the built studio page in a headless browser with the best graphics this machine has. */
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
export const root = path.resolve(import.meta.dirname, '..');
const req = createRequire(import.meta.url);
const pw = () => { for (const m of ['playwright', 'playwright-core']) try { return req(m); } catch {} const g = execFileSync('npm', ['root', '-g']).toString().trim(); for (const m of ['playwright', 'playwright-core']) try { return req(path.join(g, m)); } catch {} console.error('Playwright is missing. Run: npm install -g playwright && npx playwright install chromium'); process.exit(1); };
const GPU = process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'];
export async function open(ep, query = '') {
  const file = path.join(root, 'dist-studio/studio.html'); if (!fs.existsSync(file)) { console.error('Build first: npm run studio:build'); process.exit(1); }
  const { chromium } = pw(); let b; for (const o of [{ args: GPU, channel: 'chromium' }, { args: GPU }, { args: GPU, channel: 'chrome' }]) { try { b = await chromium.launch(o); break; } catch (e) { b = e; } } if (b instanceof Error) throw b;
  const p = await b.newPage(); p.on('pageerror', e => console.error('page error:', e.message)); p.on('console', m => { if (m.type() === 'error' || /shader|WebGL/i.test(m.text()) && m.type() === 'warning') console.error('console:', m.text().slice(0, 400)); });
  await p.goto(pathToFileURL(file).href + `?capture&ep=${ep}${query}`); await p.waitForFunction(() => window.__studio || window.__error, null, { timeout: 180000 });
  const err = await p.evaluate(() => window.__error); if (err) { console.error(err); await b.close(); process.exit(1); } return { b, p, meta: await p.evaluate(() => window.__studio.meta) };
}
