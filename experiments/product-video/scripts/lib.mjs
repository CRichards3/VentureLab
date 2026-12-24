import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export function playwright() { const r = createRequire(import.meta.url); try { return r('playwright'); } catch { return r(resolve(execSync('npm root -g').toString().trim(), 'playwright')); } }
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
export function readProject(file) {
  const p = JSON.parse(readFileSync(file, 'utf8')); if (p.version !== 1 || !Array.isArray(p.scenes)) throw new Error(`${file} is not a Specreel project file`);
  for (const ph of p.photos) if (!ph.src.startsWith('data:')) { const f = resolve(dirname(file), ph.src); if (!existsSync(f)) throw new Error(`Picture missing: ${f}`); ph.src = `data:${MIME[extname(f).toLowerCase()] ?? 'image/png'};base64,${readFileSync(f).toString('base64')}`; } return p;
}
export async function openEngine() {
  const html = resolve(ROOT, 'dist/index.html'); if (!existsSync(html)) throw new Error('Run `npm run build` first.'); const browser = await playwright().chromium.launch(); const page = await browser.newPage({ viewport: { width: 400, height: 300 } }); page.on('pageerror', (e) => console.error('page error:', e.message)); await page.goto(pathToFileURL(html).href + '#/engine'); await page.waitForFunction(() => window.specreel); return { browser, page };
}
