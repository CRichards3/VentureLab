import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const stub = fileURLToPath(new URL('./src/pdf/stub.ts', import.meta.url));
export default defineConfig({ resolve: { alias: { html2canvas: stub, dompurify: stub, canvg: stub } }, test: { include: ['scripts/sample-pdfs.test.ts'] } });
