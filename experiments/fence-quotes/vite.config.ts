import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
const stub = fileURLToPath(new URL('./src/pdf/stub.ts', import.meta.url));
export default defineConfig({
  base: './', plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  // jsPDF's optional HTML renderers are never used here, so they are left out of the file.
  resolve: { alias: { html2canvas: stub, dompurify: stub, canvg: stub } },
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
  test: { include: ['tests/unit/**/*.test.ts', 'tests/yard/**/*.test.ts'] },
});
