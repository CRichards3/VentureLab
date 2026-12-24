const { chromium } = require('playwright'), path = require('node:path');
(async () => {
  const U = 'file://' + path.resolve(__dirname, '../dist/index.html'), b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
  await p.goto(U + '#/app'); await p.getByRole('button', { name: 'Open the sample unit' }).click(); await p.waitForURL(/sample-property/);
  await p.goto(U + '#/app/p/sample-property/new'); await p.getByRole('button', { name: 'Start the inspection' }).click(); await p.waitForURL(/\/i\//); await p.getByRole('link', { name: /Start: Living/ }).click();
  const f = p.locator('section.item').filter({ has: p.getByRole('heading', { name: 'Floor', exact: true }) });
  await f.locator('input[data-kind=files]').setInputFiles(path.resolve(__dirname, '../fixtures/photos/living-floor-b.jpg')); await f.locator('.thumbs img').waitFor();
  await f.getByRole('button', { name: 'Damaged' }).click(); await f.getByLabel('Note').fill('Dark ring stain about 50 cm across, right of centre.'); await f.getByLabel('Note').blur();
  await f.evaluate((e) => scrollTo(0, e.offsetTop - 66)); await p.waitForTimeout(700); await p.screenshot({ path: process.argv[2] }); await b.close();
})();
