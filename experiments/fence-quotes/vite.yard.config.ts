import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url)), stub = at('./src/pdf/stub.ts');
/** The supplier planner: one offline file, dist/yard.html. `--mode engine` builds the same maths for the local server. */
export default defineConfig(({ mode }) => mode === 'engine'
  ? { build: { ssr: at('./src/yard/server-engine.ts'), outDir: 'dist', emptyOutDir: false, rollupOptions: { output: { entryFileNames: 'engine.mjs' } } }, ssr: { noExternal: true } }
  : { base: './', server: { open: '/yard.html' }, plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })], resolve: { alias: { html2canvas: stub, dompurify: stub, canvg: stub } }, build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000, emptyOutDir: false, rollupOptions: { input: at('./yard.html') } } });
