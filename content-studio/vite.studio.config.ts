import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { outDir: 'dist-studio', chunkSizeWarningLimit: 9000, rolldownOptions: { input: 'studio.html' } } });
