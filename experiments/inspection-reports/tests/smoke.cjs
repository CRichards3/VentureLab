// End-to-end check of the built single file, opened from file://. Needs `playwright` resolvable, plus pdftotext and pdfimages (poppler).
const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto'), { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..'), URL0 = 'file://' + ROOT + '/dist/index.html', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'asfound-')), SHOTS = path.join(ROOT, 'screenshots');
const BANNED = /\b(fault|liab\w*|negligen\w*|blame\w*|responsib\w*|wear (?:and|&) tear|deduct\w*|deposit\w*|charge\w*|refund\w*|penalt\w*|owe[sd]?|costs?|evidence|proofs?|violat\w*)\b/i;
let n = 0; const ok = (what, v = true) => { assert.ok(v, what); n++; console.log('  ok  ' + what); };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
/** Adds an EXIF DateTimeOriginal and a fake GPS marker string to a JPEG. */
function withExif(jpeg, date) {
  const t = Buffer.alloc(110); t.write('Exif\0\0', 0, 'latin1'); const B = 6; t.write('II*\0', B, 'latin1'); t.writeUInt32LE(8, B + 4); t.writeUInt16LE(1, B + 8); t.writeUInt16LE(0x8769, B + 10); t.writeUInt16LE(4, B + 12); t.writeUInt32LE(1, B + 14); t.writeUInt32LE(26, B + 18);
  t.writeUInt16LE(1, B + 26); t.writeUInt16LE(0x9003, B + 28); t.writeUInt16LE(2, B + 30); t.writeUInt32LE(20, B + 32); t.writeUInt32LE(44, B + 36); t.write(date + '\0', B + 44, 'latin1'); t.write('GPS-37.7749', B + 70, 'latin1');
  const h = Buffer.from([0xff, 0xe1, 0, 0]); h.writeUInt16BE(t.length + 2, 2); return Buffer.concat([jpeg.subarray(0, 2), h, t, jpeg.subarray(2)]);
}

(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true, locale: 'en-US', timezoneId: 'America/Los_Angeles' }), page = await ctx.newPage(), errors = [], outside = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  const h1 = (t) => page.getByRole('heading', { level: 1, name: t }).waitFor(), btn = (t, o = {}) => page.getByRole('button', { name: t, ...o }), card = (t) => page.locator('section.item').filter({ has: page.getByRole('heading', { name: t, exact: true }) });
  const saved = () => page.getByText('Saved on this device').waitFor();
  const layout = async (where) => {
    const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button, .btn, select, input:not([type=radio]):not([type=checkbox]):not([hidden]), .list a, .back')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 44 || b.width < 44); }).map((e) => e.textContent.slice(0, 30) || e.id), noname: [...document.querySelectorAll('button, a, input:not([hidden]), textarea, select')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || e.labels?.length)).length }));
    assert.deepEqual(r, { over: 0, small: [], noname: 0 }, `${where}: ${JSON.stringify(r)}`);
  };
  const download = async (act, name) => { const [d] = await Promise.all([page.waitForEvent('download'), act()]); const f = path.join(TMP, name || d.suggestedFilename()); await d.saveAs(f); return [f, d.suggestedFilename()]; };
  const pdfText = (f) => execFileSync('pdftotext', ['-layout', f, '-']).toString();

  console.log('landing'); await page.goto(URL0); await page.getByRole('heading', { level: 1 }).waitFor(); await layout('landing'); ok('opens from file:// with no sideways scroll at 390 px');

  console.log('first inspection'); await page.goto(URL0 + '#/app'); await h1('Properties'); await layout('home'); await page.getByRole('link', { name: 'Add a property' }).click();
  await btn('Next: set up the inspection').click(); ok('empty address is refused with a message', await page.getByText('Enter the street address.').isVisible());
  await page.getByLabel('Street address').fill('77 Test Lane, Springfield'); await page.getByLabel('Unit (optional)').fill('Flat B'); await btn('Next: set up the inspection').click(); await h1('New inspection'); await layout('new inspection');
  await page.getByLabel('Date of the visit').fill('2026-03-03'); await page.getByLabel('Your name (optional)').fill('Rae Tester'); await page.getByLabel(/Tenant names/).fill('Morgan Quill\nAda Finch');
  await btn('One more: Bedroom').click(); await btn('One fewer: Bathroom').click(); await btn('Start the inspection').click(); await h1('Move-in, 3 Mar 2026');
  ok('rooms come from the chosen templates', JSON.stringify(await page.locator('.rooms b').allTextContents()) === JSON.stringify(['Living room', 'Kitchen', 'Bedroom', 'Bedroom 2']));
  ok('nothing can be locked before anything is recorded', await btn('Finish and lock').isDisabled()); await layout('draft');

  const big = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1800; const g = c.getContext('2d'); g.fillStyle = '#b98'; g.fillRect(0, 0, 2400, 1800); g.fillStyle = '#333'; g.fillRect(900, 700, 500, 90); return c.toDataURL('image/jpeg', .9).split(',')[1]; }), 'base64');
  const bigFile = { name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer: withExif(big, '2026:03:03 10:14:09') };
  await page.getByRole('link', { name: 'Start: Living room' }).click(); await h1('Living room'); await layout('room');
  await card('Floor').getByRole('button', { name: 'Good' }).focus(); await page.keyboard.press('Space'); ok('condition can be set from the keyboard', (await card('Floor').getByRole('button', { name: 'Good' }).getAttribute('aria-pressed')) === 'true');
  ok('missing-photo nudge appears', await card('Floor').getByText('No photo yet').isVisible());
  await card('Floor').locator('input[data-kind=camera]').setInputFiles(bigFile); await card('Floor').locator('.thumbs img').waitFor(); ok('nudge clears once a photo is added', !(await card('Floor').locator('.nudge').count()));
  await card('Floor').getByRole('button', { name: 'Open photo 1 of Floor' }).click(); const dlg = page.getByRole('dialog'); await dlg.locator('img').waitFor(); const facts = await dlg.locator('.facts').innerText();
  ok('photo is reduced to 1600 px and keeps its camera date', facts.includes('1600 × 1200') && facts.includes('3 Mar 2026, 10:14')); const photoHash = (await dlg.locator('.code').innerText()).replace(/\s/g, '');
  const stored = Buffer.from(await dlg.locator('img').evaluate(async (i) => { const b = new Uint8Array(await (await fetch(i.src)).arrayBuffer()); let s = ''; b.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); }), 'base64');
  ok('shown SHA-256 equals an independent hash of the stored picture', sha(stored) === photoHash); ok('embedded metadata, location included, is gone from the stored copy', !stored.includes('Exif') && !stored.includes('GPS-37')); await page.keyboard.press('Escape');
  await card('Floor').locator('input[data-kind=files]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }); await card('Floor').getByText('could not be opened as a picture').waitFor(); ok('a file that is not a picture gives a clear error');
  await card('Walls and ceiling').getByRole('button', { name: 'Marked' }).click(); await card('Walls and ceiling').getByLabel('Note').fill('Tenant is liable'); ok('a note that draws a conclusion gets a hint', await card('Walls and ceiling').getByText('reads as a conclusion').isVisible());
  await card('Walls and ceiling').getByLabel('Note').fill('Scuff by the door, seen with Morgan. \u58c1\u306e\u50b7 \u2714'); await saved();
  await page.getByRole('link', { name: 'Next: Kitchen' }).click(); await h1('Kitchen'); await card('Countertop').getByRole('button', { name: 'Good' }).click(); await saved();
  await page.reload(); await h1('Kitchen'); ok('a reload keeps the work', (await card('Countertop').getByRole('button', { name: 'Good' }).getAttribute('aria-pressed')) === 'true');

  console.log('locking'); await page.getByRole('link', { name: 'Move-in, 3 Mar 2026' }).click(); await h1('Move-in, 3 Mar 2026'); ok('open points are listed, marks without photos first', (await page.locator('.nudges a').first().innerText()).includes('Walls and ceiling'));
  await btn('Finish and lock').click(); ok('lock dialog counts the gaps', /items not checked/.test(await dlg.innerText())); await btn('Lock the record').click(); await page.getByText(/^Locked \d/).waitFor();
  await btn('Check this record').click(); await page.getByText('Matches. The record code and all 1 photo hash').waitFor(); ok('locked record verifies');
  await page.getByRole('link', { name: /Living room/ }).click(); await h1('Living room'); ok('a locked room has no editing controls', (await page.locator('.conds, .shots, textarea').count()) === 0); const movein = page.url().match(/\/i\/([^/]+)/)[1];
  const refused = await page.evaluate((id) => new Promise((res) => { const r = indexedDB.open('asfound'); r.onsuccess = () => { const q = r.result.transaction('inspections').objectStore('inspections').get(id); q.onsuccess = () => res(!!q.result.locked && q.result.rooms.length); }; }), movein); ok('the lock is stored, not just shown', refused === 4);

  console.log('second inspection'); await page.goto(URL0 + '#/app'); await page.getByRole('link', { name: /Flat B/ }).click(); await page.getByRole('link', { name: 'New inspection' }).click(); await h1('New inspection');
  ok('offers the earlier room list and move-out by default', (await page.getByLabel('Move-out').isChecked()) && (await page.getByLabel(/Same rooms and items/).isChecked())); await page.getByLabel('Date of the visit').fill('2027-02-28'); await btn('Start the inspection').click(); await h1('Move-out, 28 Feb 2027');
  await page.getByRole('link', { name: 'Start: Living room' }).click(); await h1('Living room'); await card('Floor').getByRole('button', { name: 'Open the 3 Mar 2026 photo of Floor' }).click(); await dlg.locator('img').waitFor(); await layout('earlier photo');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn('Take matching photo').click()]); await chooser.setFiles({ name: 'b.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(ROOT + '/fixtures/photos/living-floor-b.jpg') }); await card('Floor').locator('.thumbs img').waitFor(); ok('matching photo is added from the earlier one');
  await card('Floor').getByRole('button', { name: 'Damaged' }).click(); await card('Floor').getByLabel('Note').fill('Ring stain, 50 cm'); await card('Walls and ceiling').getByRole('button', { name: 'Good' }).click(); await saved();
  await page.getByRole('link', { name: 'Move-out, 28 Feb 2027' }).click(); await h1('Move-out, 28 Feb 2027'); await btn('Finish and lock').click(); await btn('Lock the record').click(); await page.getByText(/^Locked \d/).waitFor();

  console.log('comparison'); await page.getByRole('link', { name: 'Compare', exact: true }).click(); await h1('Comparison'); await page.locator('.pair img').first().waitFor(); await layout('comparison'); const cmp = page.locator('main');
  ok('states the change exactly', await cmp.getByText('Condition recorded: Good on 3 Mar 2026; Damaged on 28 Feb 2027.').isVisible()); ok('an improvement is listed the same way', await cmp.getByText('Condition recorded: Marked on 3 Mar 2026; Good on 28 Feb 2027.').isVisible());
  ok('changed items come first', (await page.locator('main h2').first().innerText()) === 'Different recorded condition (2)'); ok('no judgement words on screen', !BANNED.test(await cmp.innerText()));
  await btn('Make comparison PDF').click(); await dlg.getByText('Leave tenant names off').click(); await layout('PDF dialog'); const [red, redName] = await download(() => btn('Save PDF').click()); let t = pdfText(red);
  ok('redacted PDF has no tenant names, in fields or notes', !/Morgan|Quill|Ada|Finch/.test(t) && t.includes('Names left off this copy') && t.includes('[name left off]')); ok('its file name has no address', redName === 'flat-b-comparison-2026-03-03-2027-02-28-no-names.pdf');
  ok('comparison PDF carries the statement, page numbers and signature lines', t.includes('Condition recorded: Good on 3 Mar 2026; Damaged on 28 Feb 2027.') && /Page 1 of \d+/.test(t) && t.includes('Signature')); ok('no judgement words anywhere in the PDF', !BANNED.test(t));
  execFileSync('pdfimages', ['-j', red, path.join(TMP, 'im')]); const hashes = fs.readdirSync(TMP).filter((f) => /^im.*\.jpg$/.test(f)).map((f) => sha(fs.readFileSync(path.join(TMP, f)))); ok('pictures pulled out of the PDF match the printed codes', hashes.length >= 2 && hashes.includes(photoHash) && hashes.every((x) => t.includes(x.slice(0, 12))));
  await btn('Close').click();
  await page.goto(URL0 + '#/app/i/' + movein); await h1('Move-in, 3 Mar 2026'); await btn('Make PDF').click(); await dlg.getByText('A4', { exact: true }).click(); const [full] = await download(() => btn('Save PDF').click(), 'movein.pdf'); t = pdfText(full);
  ok('inspection PDF names the tenants when asked to', t.includes('Morgan Quill, Ada Finch') && t.includes('Rae Tester') && t.includes('Camera date 3 Mar 2026, 10:14')); ok('A4 is honoured', /595.*841/.test(execFileSync('pdfinfo', [full]).toString())); await btn('Close').click();
  await btn('Add a dated note').click(); await dlg.getByText('Tenant', { exact: true }).click(); await dlg.getByLabel('Note').fill('Agreed by email'); await btn('Add note').click(); await page.getByText('Agreed by email').waitFor(); await btn('Check this record').click(); await page.getByText(/^Matches\./).waitFor(); ok('a dated note is added without breaking the lock');

  console.log('backup, wipe, restore'); await page.goto(URL0 + '#/app/data'); await h1('Your data'); await layout('data'); const [bk] = await download(() => btn('Save a backup file').click()); const j = JSON.parse(fs.readFileSync(bk, 'utf8')); ok('backup holds everything', j.inspections.length === 2 && j.photos.length === 2);
  await btn('Delete everything').click(); ok('delete needs the word typed', await dlg.getByRole('button', { name: 'Delete everything' }).isDisabled()); await dlg.getByLabel('Type DELETE to confirm').fill('delete'); await dlg.getByRole('button', { name: 'Delete everything' }).click(); await page.getByText('Everything has been deleted').waitFor();
  const left = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('asfound'); r.onsuccess = () => { const s = [...r.result.objectStoreNames], q = r.result.transaction(s), out = []; s.forEach((k) => { q.objectStore(k).count().onsuccess = (e) => out.push(e.target.result); }); q.oncomplete = () => res(out.reduce((a, b) => a + b, 0)); }; })); ok('storage is really empty', left === 0);
  await page.locator('input[data-kind=backup]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') }); await page.getByText('This is not an Asfound backup file.').waitFor(); ok('a wrong file is refused');
  await page.locator('input[data-kind=backup]').setInputFiles(bk); await page.getByText('All photos match their recorded hashes.').waitFor(); await btn('Restore', { exact: true }).click(); await page.getByText('2 inspections added').waitFor();
  await page.goto(URL0 + '#/app/i/' + movein); await h1('Move-in, 3 Mar 2026'); await btn('Check this record').click(); await page.getByText(/^Matches\./).waitFor(); ok('restored record still verifies');
  await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('asfound'); r.onsuccess = () => { const t = r.result.transaction('photos', 'readwrite'), s = t.objectStore('photos'); s.openCursor().onsuccess = (e) => { const c = e.target.result; if (c) { c.value.data[c.value.data.length - 40] ^= 1; c.update(c.value); c.continue(); } }; t.oncomplete = res; }; }));
  await btn('Check this record').click(); await page.getByText('Does not match. 1 photo changed.').waitFor(); ok('one flipped bit in a stored photo is caught');

  console.log('sample and screenshots'); fs.mkdirSync(SHOTS, { recursive: true });
  for (const [tag, vp, mobile] of [['mobile', { width: 390, height: 844 }, true], ['desktop', { width: 1440, height: 900 }, false]]) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'en-US' }), p = await c.newPage(); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', (e) => errors.push(String(e)));
    const shot = async (name, fullPage) => { await p.waitForFunction(() => !document.querySelector('.ph.wait')); await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {})))); await p.waitForTimeout(250); await p.screenshot({ path: `${SHOTS}/${name}-${tag}.png`, fullPage }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${tag} scrolls sideways`); };
    await p.goto(URL0); await shot('landing', true); await p.getByRole('button', { name: 'Open the sample comparison' }).click(); await p.getByText('10 items have a different recorded condition.').waitFor(); await p.locator('.pair img').nth(19).waitFor(); await p.locator('.cmp').nth(1).evaluate((e) => scrollTo(0, e.offsetTop - 70)); await shot('app-comparison');
    await p.goto(URL0 + '#/app/i/sample-move-out'); await p.getByRole('button', { name: 'Check this record' }).click(); await p.getByText('all 17 photo hashes').waitFor(); await shot('app-locked-record');
    await p.goto(URL0 + '#/app/p/sample-property/new'); await p.getByRole('button', { name: 'Start the inspection' }).click(); await p.waitForURL(/\/i\//); await p.getByRole('link', { name: 'Start: Living room' }).click(); await p.locator('.earlier img').first().waitFor(); const f = p.locator('section.item').nth(2);
    await f.locator('input[data-kind=files]').setInputFiles(ROOT + '/fixtures/photos/living-floor-b.jpg'); await f.locator('.thumbs img').waitFor(); await f.getByRole('button', { name: 'Damaged' }).click(); await f.evaluate((e) => scrollTo(0, e.offsetTop - 66)); await shot('app-room'); await c.close();
  }
  ok('sample opens from the landing page and verifies, on phone and desktop');
  assert.deepEqual(outside, []); ok('no network requests'); assert.deepEqual(errors, []); ok('no console errors');
  await browser.close(); fs.copyFileSync(red, path.join(TMP, 'redacted.pdf')); console.log(`\n${n} checks passed. Files from this run: ${TMP}`);
})().catch((e) => { console.error('\nFAILED:', e.message || e); process.exit(1); });
