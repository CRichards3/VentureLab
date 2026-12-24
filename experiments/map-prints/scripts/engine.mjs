// Opens the built engine, or says how to build it.
import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url)); const file = new URL('../dist/node/engine.mjs', import.meta.url);
if (!existsSync(file)) { console.error('Hachure is not built yet. Run: npm run build'); process.exit(1); }
export const E = await import(file.href);
