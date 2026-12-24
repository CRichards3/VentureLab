// Re-takes the images in screenshots/. Usage: node tests/shots.cjs
const { chromium } = require('playwright'); const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../dist/index.html'), out = path.resolve(__dirname, '../screenshots');
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, touch] of [['desktop', 1440, 900, false], ['mobile', 390, 844, true]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
    const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
    const shot = async (n, full = false) => { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${n}-${name}.png`, fullPage: full }); const o = await p.evaluate(() => document.documentElement.scrollWidth - (innerWidth <= 768 ? 390 : innerWidth)); if (o > 0) console.log('H-SCROLL', n, name, o); };
    await p.goto(url); await shot('landing'); await shot('landing-full', true);
    await p.goto(url + '#/app'); await shot('start');
    await p.goto(url + '#/sample'); await p.waitForSelector('.plan-view'); await shot('app');
    await p.locator('[data-kind=dining]').focus(); await p.keyboard.press('Enter'); await p.getByRole('tab', { name: 'Cost' }).click(); if (touch) await p.evaluate(() => scrollTo(0, 420)); await shot('app-cost');
    if (!touch) { // a layout that does not work, to show the warnings
      await p.evaluate(() => { const k = 'backyard-studio.project', q = JSON.parse(localStorage[k]); window.__ok = localStorage[k]; sessionStorage.ok = localStorage[k]; for (const i of q.alternatives[0].items) { if (i.kind === 'dining') i.y -= 1.5; if (i.group === 'fire') { i.y -= 10.5; } } q.alternatives[0].items = q.alternatives[0].items.filter((i) => i.kind !== 'path'); localStorage[k] = JSON.stringify(q); });
      await p.goto('about:blank'); await p.goto(url + '#/app'); await shot('app-warnings'); await p.evaluate(() => { localStorage['backyard-studio.project'] = sessionStorage.ok; }); await p.goto('about:blank');
    }
    await p.goto(url + '#/app/yard'); await p.getByRole('button', { name: 'Give me a starting layout' }).click(); await shot('yard', true);
    for (const v of ['prices', 'compare', 'packet']) { await p.goto(url + '#/app/' + v); await shot(v, v !== 'packet' || touch); }
    await p.goto(url + '#/app/bids'); await p.getByRole('button', { name: /made-up bids/ }).click(); await shot('bids', true);
    if (!touch) { // main output
      await p.goto(url + '#/app/packet'); await p.getByRole('radio', { name: 'Your copy' }).check();
      for (const [btn, f] of [['Save your PDF', 'sample-owner-packet.pdf'], ['Plan as PNG', 'sample-plan.png'], ['Plan as SVG', 'sample-plan.svg'], ['Save plan file', 'sample-yard.json']]) { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: btn }).click()]); await d.saveAs(path.resolve(__dirname, '../fixtures', f)); await p.waitForTimeout(300); }
      try { require('child_process').execFileSync('pdftoppm', ['-r', '110', '-png', path.resolve(__dirname, '../fixtures/sample-owner-packet.pdf'), `${out}/output-packet`]); } catch { console.log('pdftoppm not available, packet pages not rasterised'); }
    }
    await c.close();
  }
  await b.close();
})();
