import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
/** The practice shop: a second page, built to its own single file. */
export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })], build: { outDir: 'dist-shop', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 1e5, cssCodeSplit: false, rollupOptions: { input: 'shop.html' } } });
