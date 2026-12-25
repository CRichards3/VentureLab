// NODE_PATH=$(npm root -g) node tests/one-photo.cjs <photo> <out folder>      (build first)
// One photo through the BUILT studio, using only what a person can click or type, to a downloaded full-size MP4. Defaults are left alone.
// Writes output.mp4, screenshots and run.json, which keeps hands-on actions and waiting for the machine apart.
// The hands are a script's. Times for them are estimates (Card, Moran and Newell's keystroke-level model), never a measured person.
const { chromium } = require('playwright'), { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const root = path.join(__dirname, '..'), port = 4691, url = `http://localhost:${port}/`, [photo, out] = process.argv.slice(2).map((x) => path.resolve(x)), dry = !!process.env.DRY; fs.mkdirSync(out, { recursive: true });
// From the photo's own listing (Amazon Berkeley Objects, item B075X2G512). Maker's brand left out, nothing added, no price because the data set has none.
const NAME = 'Vintage Task Lamp', TEXT = 'Both arm and hood adjust, allowing you to point light just where you need it.\n• Metal with antiqued brass finish\n• 9-watt LED bulb included\n• Easy assembly\nHeight: 14 inches\nWeight: 5 pounds';
const K = 0.28, P = 1.1, B = 0.2, H = 0.4, M = 1.35; // seconds: key, point, click, hand between mouse and keys, think
(async () => {
  const t0 = Date.now(), log = [], now = () => +((Date.now() - t0) / 1000).toFixed(2); let b;
  const hand = async (what, seconds, fn) => { const at = now(), r = await fn(); log.push({ at, kind: 'hands', what, estimate: +seconds.toFixed(2), script: +(now() - at).toFixed(2) }); return r; }, click = (what, l) => hand('Click ' + what, M + P + B, () => l.click()), wait = async (what, fn) => { const at = now(), r = await fn(); log.push({ at, kind: 'machine', what, seconds: +(now() - at).toFixed(2) }); return r; };
  const srv = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: port, NO_OPEN: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); let hello = ''; srv.stdout.on('data', (d) => (hello += d));
  try {
    for (let i = 0; i < 60 && !(await fetch(url).then((r) => r.ok).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 100));
    b = await chromium.launch({ args: ['--ignore-gpu-blocklist'] }); const g = await (await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })).newPage(), bad = [], net = [];
    g.on('pageerror', (e) => bad.push(e.message)); g.on('console', (m) => m.type() === 'error' && bad.push(m.text())); g.on('request', (r) => !new RegExp(`^(http://localhost:${port}|data:|blob:)`).test(r.url()) && net.push(r.url()));
    const shot = (n) => g.screenshot({ path: path.join(out, n + '.png') }), button = (name) => g.getByRole('button', { name, exact: true });
    await g.goto(url);
    const fc = await hand('Click Add photos', M + P + B, async () => { const [f] = await Promise.all([g.waitForEvent('filechooser'), button('Add photos').first().click()]); return f; });
    await hand('Pick the photo in the file window (allowance)', 6, () => fc.setFiles(photo));
    await wait('Background removed and first preview drawn', async () => { await g.locator('.ph').waitFor({ timeout: 180000 }); await g.locator('.screen canvas').waitFor({ timeout: 60000 }); }); assert.equal(await g.locator('.ph').count(), 1);
    const thumb = await g.locator('.ph .thumb img').getAttribute('src'); fs.writeFileSync(path.join(out, 'cutout.webp'), Buffer.from(await g.evaluate((u) => fetch(u).then((r) => r.blob()).then((x) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(x); })), thumb), 'base64')); await hand('Look at the cutout (allowance)', 5, () => shot('screen-1-cutout'));
    await click('Details', g.getByRole('tab', { name: 'Details' })); await hand('Type the product name', P + B + H + K * NAME.length + H, () => g.getByLabel('Product name').fill(NAME));
    await hand('Paste the listing text (copied beforehand)', M + P + B + H + 2 * K, () => g.getByLabel('Description').fill(TEXT)); await click('Find points', g.getByRole('button', { name: 'Find points' }));
    const offered = await g.getByRole('button', { name: /^\+ / }).allTextContents(); for (const o of offered) await click(o, g.getByRole('button', { name: o, exact: true })); await shot('screen-2-details');
    await click('Checks', g.getByRole('tab', { name: 'Checks' })); await hand('Read the checks (allowance)', 8, () => shot('screen-3-checks')); const flags = await g.locator('.flag').allTextContents(), rights = g.getByRole('checkbox').first(); await click('the photo-rights box', rights); assert(await rights.isChecked());
    await click('Export', button('Export')); await click('Render MP4', button('Render MP4')); if (dry) { await g.waitForTimeout(8000); await shot('dry'); console.log({ offered, flags, hello }); return; }
    await wait('Film drawn and packed, 1080p', () => g.locator('.file').waitFor({ timeout: 3600000 })); await shot('screen-4-exported'); const said = await g.locator('.file .hint').allTextContents();
    const dl = await hand('Click Save MP4', M + P + B, async () => { const [d] = await Promise.all([g.waitForEvent('download'), button('Save MP4').click()]); return d; }); await dl.saveAs(path.join(out, 'output.mp4'));
    await click('Close', button('Close')); const pf = await hand('Click Save file (keeps the project)', M + P + B, async () => { const [d] = await Promise.all([g.waitForEvent('download'), button('Save file').click()]); return d; }); await pf.saveAs(path.join(out, 'project.json'));
    assert.deepEqual(bad, []); assert.deepEqual(net, []); const sum = (k, f) => +log.filter((x) => x.kind === k).reduce((s, x) => s + x[f], 0).toFixed(1);
    const r = { photo: path.basename(photo), name: NAME, pasted: TEXT, offered, flags, server: hello.trim().split('\n'), browser: b.version(), downloadName: dl.suggestedFilename(), appSaid: said, actions: log.filter((x) => x.kind === 'hands').length, handsOnSecondsEstimated: sum('hands', 'estimate'), machineSecondsMeasured: sum('machine', 'seconds'), scriptErrors: bad, outsideRequests: net, log }; fs.writeFileSync(path.join(out, 'run.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify({ ...r, log: undefined }, null, 1));
  } finally { await b?.close(); srv.kill(); }
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
