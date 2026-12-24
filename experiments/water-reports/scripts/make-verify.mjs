import { build } from 'vite'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)); const out = mkdtempSync(join(tmpdir(), 'pwv-')); process.argv[2] = join(root, 'VERIFY.md');
await build({ root, configFile: false, logLevel: 'error', build: { ssr: 'scripts/make-verify.ts', outDir: out, emptyOutDir: true } });
await import(pathToFileURL(join(out, 'make-verify.js')).href); rmSync(out, { recursive: true, force: true });
