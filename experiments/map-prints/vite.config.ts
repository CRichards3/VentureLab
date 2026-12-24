import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({
  base: './', assetsInclude: ['**/*.bin'], plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5, cssCodeSplit: false },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60000 },
});
