// End-to-end check of the built single file, opened from disk. Needs `playwright` resolvable. Usage: npm run build && npm run smoke
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert');
const url = 'file://' + path.resolve(__dirname, '../dist/index.html');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bys-')), browser = await chromium.launch(), errors = [], net = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  const settle = () => p.waitForTimeout(160);
  let n = 0; const ok = (name, c, info = '') => { assert(c, `${name} ${info}`); console.log(`  ok ${++n} ${name}`); };
  const dollars = async () => (await settle(), Number((await p.locator('.verdict .mono').innerText()).split('of')[0].replace(/[^\d]/g, '')));
  const verdict = async () => (await settle(), p.locator('.verdict b').innerText());
  const save = async (name) => { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name }).click()]); const f = path.join(tmp, d.suggestedFilename()); await d.saveAs(f); return f; };
  const drag = async (loc, dx, dy) => { const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + (dx * i) / 8, y + (dy * i) / 8); await p.mouse.up(); await p.waitForTimeout(150); };

  // landing: the hero is live
  await p.goto(url); await p.waitForSelector('[data-id=pit]');
  const read = () => p.locator('.readout').innerText(), before = await read();
  await drag(p.locator('[data-id=pit]'), 0, -215);
  const after = await read(); ok('hero fire pit drags and the readout changes', before !== after); ok('hero warns when the pit is close to the house or table', /under the 10'-0" guidance|too close|overlap|cannot|is \d/i.test(after), after);
  await p.locator('[data-id=pit]').focus(); await p.keyboard.press('ArrowDown'); await settle(); ok('hero pit moves from the keyboard', (await read()) !== after);

  // yard form, bad input, starting layouts
  await p.getByRole('link', { name: 'Plan my yard' }).first().click(); await p.getByLabel('Width, left to right').fill('wide'); await p.getByLabel('Depth, top to bottom').focus();
  ok('bad measurement is explained', await p.getByText("Try 14 or 14'6\"").isVisible());
  await p.getByLabel('Width, left to right').fill("56'6\""); await p.getByLabel('Depth, top to bottom').fill('42'); await p.getByLabel('Wall length').fill('40'); await p.getByLabel('Budget').fill('22000'); await p.getByLabel('Lounge chairs').fill('5');
  await p.getByRole('button', { name: 'Give me a starting layout' }).click();
  ok('three starting layouts', (await p.locator('.layout').count()) === 3);
  await p.getByRole('button', { name: 'Open all three' }).click(); await p.waitForSelector('.plan-view');
  ok('layouts become options', (await p.locator('.alts button').count()) === 3); ok('a generated layout passes its checks', /Everything fits/.test(await verdict()), await verdict());

  // add, drag, resize, rotate, keyboard, delete, undo
  const c0 = await dollars(), count = async () => (await settle(), p.locator('.hit').count()), k0 = await count();
  await p.locator('.palette button', { hasText: 'Pergola' }).click(); ok('adding a pergola adds an item and cost', (await count()) === k0 + 1 && (await dollars()) > c0);
  await p.keyboard.press('Control+z'); ok('undo removes it', (await count()) === k0 && (await dollars()) === c0);
  await p.locator('.palette button', { hasText: /^Patio$/ }).click(); const c1 = await dollars();
  await drag(p.locator('[data-handle="1,1"]'), 60, 40); ok('dragging a corner makes the patio bigger and dearer', (await dollars()) > c1);
  const len = await p.getByLabel('Length').inputValue(); await p.getByLabel('Length').fill("20'6\""); await p.keyboard.press('Enter'); await settle(); ok('exact size can be typed', len !== "20'-6\"" && (await p.getByLabel('Length').inputValue()) === "20'-6\"");
  await p.getByLabel('Material').selectOption('flagstone'); const cf = await dollars(); await p.getByLabel('Material').selectOption('gravel'); ok('material changes the price', (await dollars()) < cf);
  await p.getByRole('button', { name: 'Turn 90°' }).click(); await settle(); ok('turns', (await p.getByLabel('Turned').inputValue()) === '90');
  await drag(p.locator('[data-handle=rotate]'), 40, 30); await settle(); ok('rotates with the handle', (await p.getByLabel('Turned').inputValue()) !== '90');
  await p.getByRole('button', { name: 'Delete' }).click();
  const table = p.locator('[data-kind=dining]').first(); await table.focus(); const away = async () => p.getByLabel('Center, out from house').inputValue(); await p.keyboard.press('Enter'); await settle(); const a0 = await away(); await p.keyboard.press('Shift+ArrowUp'); await settle(); ok('arrow keys nudge', a0 !== (await away()));
  await p.getByRole('button', { name: 'Move it on its own' }).click(); await p.locator('[data-kind=dining]').first().focus(); for (let i = 0; i < 3; i++) await p.keyboard.press('Shift+ArrowUp');
  await p.locator('[data-kind=dining]').first().focus(); for (let i = 0; i < 2; i++) await p.keyboard.press('Shift+ArrowUp');
  await p.waitForTimeout(200); ok('table pushed at the wall is flagged', /not fit|to look at/.test(await verdict()) && /pull out|runs into the house|crosses/.test(await p.locator('.checks').first().innerText()));
  for (let i = 0; i < 12 && !(/Everything fits/.test(await verdict())); i++) await p.keyboard.press('Control+z'); ok('undo gets back to a clean plan', /Everything fits/.test(await verdict()), await verdict());

  // costs
  await p.getByRole('tab', { name: 'Cost' }).click(); ok('cost range is shown', /likely, from \$[\d,]+ to \$[\d,]+/.test(await p.locator('.cost-head').innerText()));
  const cp = await dollars(); await p.goto(url + '#/app/prices'); await p.getByLabel('Concrete pavers, installed with base, likely').fill('40'); await p.keyboard.press('Tab');
  ok('out-of-order prices are called out', await p.getByText('out of order').isVisible()); await p.getByLabel('Concrete pavers, installed with base, high').fill('50'); await p.keyboard.press('Tab');
  await p.goto(url + '#/app'); ok('edited unit price moves the total', (await dollars()) > cp);
  await p.goto(url + '#/app/prices'); await p.getByLabel('Gas, built in, distance to house').fill('40'); await p.keyboard.press('Tab'); await p.goto(url + '#/app'); await p.waitForTimeout(150);
  ok('stricter fire distance raises a warning', /to look at/.test(await verdict()) && /from the house/.test(await p.locator('.checks').first().innerText()));

  // compare, packet
  await p.goto(url + '#/app/compare'); ok('compare shows three plans side by side', (await p.locator('.compare thead svg').count()) === 3); await p.locator('.compare').getByRole('button', { name: 'Copy' }).first().click(); ok('options can be copied', (await p.locator('.compare thead svg').count()) === 4);
  await p.goto(url + '#/app/packet'); await p.getByLabel('Slope').fill('Falls 6 in. to the back'); await p.waitForTimeout(100); ok('site notes reach the preview', (await p.locator('.sheets').innerHTML()).includes('Falls 6 in. to the back'));
  ok('contractor preview has no money', !/\$\d/.test(await p.locator('.sheets').innerHTML()));
  const pdf = await save('Save contractor PDF'); ok('contractor PDF', fs.readFileSync(pdf).subarray(0, 5).toString() === '%PDF-' && fs.statSync(pdf).size > 50_000, pdf);
  await p.getByRole('radio', { name: 'Your copy' }).check(); const own = await save('Save your PDF'); ok('owner PDF', fs.statSync(own).size > 50_000);
  const svg = fs.readFileSync(await save('Plan as SVG'), 'utf8'); ok('SVG plan', svg.startsWith('<svg') && svg.includes('P1') && svg.includes("56'-6&quot;"));
  const png = fs.readFileSync(await save('Plan as PNG')); ok('PNG plan', png.readUInt32BE(0) === 0x89504e47 && png.readUInt32BE(16) > 1500);
  const json = await save('Save plan file'); const total = await (async () => { await p.goto(url + '#/app'); return dollars(); })();

  // bids
  await p.goto(url + '#/app/bids'); await p.getByRole('button', { name: /made-up bids/ }).click(); ok('sample bids: cheapest on paper is not cheapest like for like', /lowest price on paper.*Once missing lines/s.test(await p.locator('.verdict-line').innerText()));

  // reload keeps the plan; saved file restores it in a clean browser; bad file is explained
  await p.reload(); await p.goto(url + '#/app'); ok('plan survives a reload', (await dollars()) === total);
  const c2 = await browser.newContext({ viewport: { width: 1200, height: 800 } }), q = await c2.newPage(); q.on('pageerror', (e) => errors.push(e.message)); await q.goto(url + '#/app');
  const bad = path.join(tmp, 'bad.json'); fs.writeFileSync(bad, '{"hello":1}'); await q.locator('#start-json').setInputFiles(bad); await q.getByRole('alert').waitFor(); ok('wrong file is explained', /does not contain a yard/.test(await q.getByRole('alert').innerText()));
  await q.locator('#start-json').setInputFiles(json); await q.waitForSelector('.plan-view'); ok('plan file opens elsewhere with the same total', Number((await q.locator('.verdict .mono').innerText()).split('of')[0].replace(/[^\d]/g, '')) === total);
  await q.getByRole('tab', { name: 'Photo' }).click(); await q.locator('#photo-in').setInputFiles(path.resolve(__dirname, '../fixtures/reference-photo.png')); await q.locator('.photo img').waitFor(); ok('reference photo pins locally', (await q.locator('.photo img').getAttribute('src')).startsWith('data:image/jpeg'));
  await q.goto(url + '#/sample'); await q.getByText('Replace your plan with the sample?').waitFor(); ok('sample asks before replacing a plan', true); await q.getByRole('button', { name: 'Keep mine' }).click();

  // phone: no sideways scroll anywhere, touch drag works
  const c3 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), m = await c3.newPage(); m.on('pageerror', (e) => errors.push(e.message)); m.on('console', (x) => x.type() === 'error' && errors.push(x.text()));
  await m.goto(url + '#/sample'); await m.waitForSelector('.plan-view');
  for (const r of ['/', '/app', '/app/yard', '/app/prices', '/app/compare', '/app/packet', '/app/bids']) { await m.goto(url + '#' + r); await m.waitForTimeout(120); const sb = m.getByRole('button', { name: /made-up bids/ }); if (await sb.count()) { await sb.click(); await m.waitForTimeout(120); } const o = await m.evaluate(() => document.documentElement.scrollWidth - 390); assert(o <= 0, `sideways scroll of ${o}px on ${r}`); }
  ok('no sideways scroll at 390px on 7 screens', true);
  await m.goto(url + '#/app'); const t = m.locator('[data-kind=firepit]'), tb = await t.boundingBox(), cdp = await c3.newCDPSession(m), x = tb.x + tb.width / 2, y = tb.y + tb.height / 2, pt = (dx, dy) => [{ x: x + dx, y: y + dy }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(0, 0) }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(i * 6, -i * 4) }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await m.waitForTimeout(200);
  const tb2 = await t.boundingBox(); ok('fire pit drags by touch', Math.abs(tb2.x - tb.x) > 20, JSON.stringify([tb, tb2]));

  ok('no console errors', errors.length === 0, errors.join('\n')); ok('no network requests', net.length === 0, net.join('\n'));
  await browser.close(); fs.rmSync(tmp, { recursive: true }); console.log(`\nsmoke passed: ${n} checks`);
})().catch((e) => { console.error('\nSMOKE FAILED:', e.message); process.exit(1); });
