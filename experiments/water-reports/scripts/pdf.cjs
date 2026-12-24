// node scripts/pdf.cjs <html dir> <pdf dir>: prints each HTML file the way Chrome's "Save as PDF" does.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => { const [, , inn, out] = process.argv; fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(); const p = await b.newPage();
  for (const f of fs.readdirSync(inn).filter(f => f.endsWith('.html'))) { await p.goto('file://' + path.resolve(inn, f)); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: path.join(out, f.replace('.html', '.pdf')), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true }); }
  await b.close(); })();
