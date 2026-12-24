// Screenshots the homepage and briefing page at desktop and phone width and reports broken images/links and sideways scroll.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), url = require('url');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || path.join(root, 'reports/screens'); fs.mkdirSync(out, { recursive: true });
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const f of ['index.html', 'docs/morning_briefing.html']) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(url.pathToFileURL(path.join(root, 'preview', f)).href); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth - innerWidth, imgs: [...document.images].filter(i => !i.naturalWidth).map(i => i.src), links: [...document.querySelectorAll('a[href],video[src],video[poster]')].flatMap(a => [a.href, a.src, a.poster]).filter(u => u && u.startsWith('file:')) }));
    const gone = [...new Set(r.links)].filter(u => !fs.existsSync(url.fileURLToPath(u.split('#')[0]))); const miss = gone.filter(u => !u.endsWith('.mp4')); // films come in a separate ZIP
    if (gone.length > miss.length) console.log(`${gone.length - miss.length} films not here (unzip venture-lab-videos.zip)`); if (r.scroll > 0 || r.imgs.length || miss.length) { bad++; console.log(w, f, r.scroll, r.imgs, miss); }
    await p.screenshot({ path: path.join(out, `${path.basename(f, '.html')}-${w}.png`), fullPage: true }); }
  await b.close(); console.log(bad ? 'PROBLEMS' : 'home ok'); process.exit(bad ? 1 : 0); })();
