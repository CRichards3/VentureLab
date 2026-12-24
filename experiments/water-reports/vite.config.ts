import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()], build: { target: 'es2022', assetsInlineLimit: 1e8 }, test: { include: ['tests/**/*.test.ts'] } } as any);
