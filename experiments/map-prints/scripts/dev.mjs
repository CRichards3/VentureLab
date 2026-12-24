// Development helper: loads the TypeScript engine without a build. usage: import { engine } from './dev.mjs'
import { createServer } from 'vite';
export async function engine(path) { const v = await createServer({ root: new URL('..', import.meta.url).pathname, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }); return { mod: await v.ssrLoadModule(path), load: p => v.ssrLoadModule(p), close: () => v.close() }; }
