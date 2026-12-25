// Pool gate hardware, read the way a customer and a counter see it: on screen, in the PDF and in the spreadsheet, for all three sample yards. All data is invented.
// Drives dist/yard.html (or YARD_HTML), so run `npm run build` first. EVIDENCE=file writes what it read as JSON, even when a check fails.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const file = 'file://' + (process.env.YARD_HTML ?? path.join(__dirname, '..', 'dist/yard.html'));
const hasPdf = (() => { try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); return true; } catch { return false; } })();
let n = 0; const failed = [], ok = (c, m) => { n++; if (!c) failed.push(m); console.log(`  ${c ? 'ok ' : 'NOT OK'} ${m}`); };
const CASES = [['tamsin-creek', 'Pine privacy', 'gate-hinges'], ['saltgrass', 'Black chain link', 'cl-gatehw'], ['two-wells', 'Galvanized chain link', 'cl-gatehw'], ['two-wells', 'Black chain link', 'cl-gatehw']];
const GATES = [['single', 'walk', 1], ['double', 'double', 2]], HW = /hinge|latch/i, cents = t => Math.round(Number(String(t).replace(/[$,]/g, '')) * 100);
const cells = line => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"'));
const fromCsv = buf => {
  const [h, ...rows] = buf.toString('utf8').replace(/^\uFEFF/, '').trim().split('\r\n').map(cells), at = k => h.indexOf(k);
  return { rows: rows.map(r => ({ sku: r[at('sku')], qty: Number(r[at('qty')]) })), total: at('line_total') < 0 ? null : rows.reduce((a, r) => a + cents(r[at('line_total')]), 0) };
};
const fromPdf = (buf, rows) => {
  if (!hasPdf) return null;
  const t = execFileSync('pdftotext', ['-layout', '-', '-'], { input: buf }).toString().split(/How the numbers were worked out/i)[0], lines = t.split('\n');
  const found = rows.map(r => { const words = x => x.trim().split(/\s+/), l = lines.find(x => words(x).includes(r.sku)) ?? lines.find(x => words(x).some(w => w.startsWith(r.sku))); /* a long SKU can run into the item name */ return { sku: r.sku, qty: l ? Number(l.trim().split(/\s+/)[0].replace(/,/g, '')) : null }; });
  return { rows: found, hinges: lines.filter(l => /hinge/i.test(l) && /^\s*\d+\s+(set|pair)\b/.test(l)).length, total: cents((t.match(/Materials\s+(\$[\d,.]+)/) ?? [])[1]) };
};
(async () => {
  const b = await chromium.launch(), problems = [], evidence = [];
  const visit = async ([slug, style, std]) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => problems.push(e.message)); p.on('console', m => m.type() === 'error' && problems.push(m.text()));
    const save = async name => { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name, exact: true }).click()]); return fs.readFileSync(await d.path()); };
    for (const [gate, kind, leaves] of GATES) {
      const seen = {};
      for (const pool of [false, true]) {
        const who = `Sample ${gate} ${pool ? 'pool' : 'dry'} ${style}`, at = `${slug}, ${style}, ${gate} gate, ${pool ? 'pool' : 'no pool'}`;
        await p.goto(`${file}#/`); await p.goto(`${file}#/p/${slug}`); await p.waitForSelector('.style.on'); await p.locator('.style', { hasText: style }).click();
        await p.locator('.steps button').nth(1).click(); await p.getByLabel('There is a pool inside this fence').setChecked(pool);
        await p.locator('.steps button').nth(2).click(); const box = p.locator('fieldset.gate').first(), back = (await box.getByLabel('On', { exact: true }).locator('option').allTextContents()).find(o => o.startsWith('Back')); await box.getByLabel('On', { exact: true }).selectOption({ label: back }); await box.getByLabel('Size').selectOption(kind === 'walk' ? 'w4' : 'd10'); await box.getByLabel('Slide it along the side').fill('20'); /* same spot every time, or the posts change too */ if (await box.locator('.note.stop').count()) throw new Error(`${at}: the gate does not fit`);
        // The customer's list, spreadsheet and PDF.
        await p.locator('.steps button').nth(3).click();
        const ui = await p.locator('.bom tbody tr:not(.g)').evaluateAll(rs => rs.map(r => ({ qty: Number(r.querySelector('.q').textContent.replace(/,/g, '')), name: r.querySelector('summary').firstChild.textContent, sku: r.querySelector('summary i').firstChild.textContent })));
        const custCsv = fromCsv(await save('Spreadsheet (CSV)')), custPdf = fromPdf(await save('Save as PDF'), ui);
        // The yard's desk, which always shows list prices.
        await p.getByRole('button', { name: 'Send to the yard' }).click(); await p.getByLabel('Name').fill(who); await p.getByLabel('Email').fill('sample@example.com'); await p.getByRole('button', { name: 'Send request' }).click(); await p.waitForSelector('.refno');
        await p.goto(`${file}#/admin/${slug}`); await p.locator('.rlist button', { hasText: who }).click(); await p.waitForFunction(w => document.querySelector('.rone h2')?.textContent === w, who);
        const desk = await p.locator('.rone .bom tbody tr').evaluateAll(rs => rs.map(r => ({ sku: r.querySelector('.k').textContent, qty: Number(r.querySelector('.q').textContent.replace(/,/g, '')), each: Math.round(Number(r.querySelector('.m').textContent.replace(/[$,]/g, '')) * 100) })));
        const total = cents(await p.locator('.rone .ttl b').textContent()), deskCsv = fromCsv(await save('Spreadsheet')), deskPdf = fromPdf(await save('Pick list PDF'), ui);
        const flat = r => JSON.stringify(r.map(x => [x.sku, x.qty])), copies = [custCsv.rows, desk, deskCsv.rows, ...(hasPdf ? [custPdf.rows, deskPdf.rows] : [])], hinges = ui.filter(r => /hinge/i.test(r.name));
        seen[pool] = total;
        evidence.push({ yard: slug, style, gate, pool, hardware: ui.filter(r => HW.test(r.name)).map(r => ({ ...r, eachCents: desk.find(x => x.sku === r.sku)?.each })), materialsCents: total, csvTotalCents: deskCsv.total, pdfTotalCents: deskPdf?.total ?? null, pdfHingeRows: hasPdf ? [custPdf.hinges, deskPdf.hinges] : null });
        ok(hinges.length === 1 && hinges[0].qty === leaves && /self-closing/i.test(hinges[0].name) === pool, `${at}: hinges are ${hinges.map(h => `${h.qty} x ${h.name}`).join(' AND ')}`);
        ok(ui.length > 5 && copies.every(r => flat(r) === flat(ui)), `${at}: every quantity matches on screen, at the desk, in both spreadsheets${hasPdf ? ' and in both PDFs' : ''}`);
        ok(deskCsv.total === total && (!hasPdf || (deskPdf.total === total && custPdf.hinges === hinges.length && deskPdf.hinges === hinges.length)), `${at}: desk, spreadsheet${hasPdf ? ' and PDF' : ''} all total $${(total / 100).toFixed(2)}`);
      }
      // What the pool should add, from the yard's own price list and not from the takeoff.
      await p.goto(`${file}#/admin/${slug}/prices`); await p.waitForSelector('.edit'); const role = {};
      const price = async name => { await p.getByLabel('Find an item').fill(name); return cents(await p.locator('.edit .num input').first().inputValue()); };
      for (const [k, name] of [['std', std === 'cl-gatehw' ? 'Gate hinge set' : 'Heavy hinge pair'], ['self', 'Self-closing hinge pair'], ['latch', 'Gate latch, lockable'], ['pool', 'Self-latching pool gate latch']]) role[k] = await price(name);
      const want = leaves * (role.self - role.std) + role.pool - role.latch, got = seen.true - seen.false;
      evidence.push({ yard: slug, style, gate, poolAddsCents: got, shouldAddCents: want }); ok(got === want, `${slug}, ${style}, ${gate} gate: the pool adds $${(got / 100).toFixed(2)}, and the price list says $${(want / 100).toFixed(2)}`);
    }
    await c.close();
  };
  try { await Promise.all(CASES.map(visit)); ok(!problems.length, `no page errors ${problems.join(' | ')}`); } catch (e) { failed.push(e.message); console.error(e.message); }
  await b.close(); if (process.env.EVIDENCE) fs.writeFileSync(process.env.EVIDENCE, JSON.stringify(evidence, null, 1));
  if (!hasPdf) console.log('  pdftotext is not installed, so the PDFs were made but not read.');
  console.log(failed.length ? `\n${failed.length} of ${n} checks FAILED` : `\n${n} checks passed.`); process.exitCode = failed.length ? 1 : 0;
})();
