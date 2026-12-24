/** The same engine, bundled for Node: used by the local server, the order maker and the collection script. */
import { defineConfig } from 'vite';
export default defineConfig({ assetsInclude: ['**/*.bin'], logLevel: 'warn', build: { ssr: 'src/node/index.ts', outDir: 'dist/node', emptyOutDir: true, target: 'node22', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5, rollupOptions: { output: { entryFileNames: 'engine.mjs', codeSplitting: false } } } });
