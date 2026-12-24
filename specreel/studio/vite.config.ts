import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
// @ts-expect-error plain JS module shared with `npm start`
import { api } from './server/api.mjs';
export default defineConfig({
  base: './', plugins: [react(), { name: 'specreel-api', configureServer(s: any) { s.middlewares.use(async (q: any, r: any, next: any) => { if (!(await api(q, r))) next(); }); } }],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { input: { main: 'index.html', render: 'render.html' } } },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
