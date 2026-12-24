import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import * as engine from '../../src/yard/server-engine';
import { freshDesign } from '../../src/yard/suppliers';
// @ts-expect-error plain JavaScript, no types
import { createApp, fileStore, supplierProblem } from '../../server/server.mjs';
const open: http.Server[] = []; afterAll(() => open.forEach(s => s.close()));
async function boot(o: object = {}) { const dir = mkdtempSync(join(tmpdir(), 'pl-')), app: http.Server = createApp({ engine, store: fileStore(dir, engine), page: '<head></head>', embed: 'x', ...o }); await new Promise<void>(r => app.listen(0, '127.0.0.1', r)); open.push(app); return { dir, base: `http://127.0.0.1:${(app.address() as AddressInfo).port}` }; }
const post = (u: string, body: unknown, headers = {}, method = 'POST') => fetch(u, { method, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
const yard = engine.demoSuppliers()[0]!, good = { design: freshDesign(yard), customer: { name: 'Pat Test', phone: '555-010-0100' } };
describe('local server', () => {
  it('takes a request, stores it, and writes one email draft', async () => { const { base, dir } = await boot(); const r = await post(`${base}/api/leads/tamsin-creek`, good); expect(r.status).toBe(201); const { lead } = await r.json() as { lead: { ref: string } }; const list = await (await fetch(`${base}/api/admin/leads?slug=tamsin-creek`)).json() as { ref: string; sample: boolean }[]; expect(list[0]).toMatchObject({ ref: lead.ref, sample: false }); expect(readdirSync(join(dir, 'outbox'))).toEqual([`${lead.ref}.eml`]); expect(readFileSync(join(dir, 'outbox', `${lead.ref}.eml`), 'utf8')).toContain('X-Unsent: 1'); });
  it('explains what is missing', async () => { const { base } = await boot(), r = await post(`${base}/api/leads/tamsin-creek`, { ...good, customer: {} }); expect(r.status).toBe(422); expect(await r.json()).toMatchObject({ ok: false, fields: { name: expect.any(String) } }); });
  it('refuses other websites, other host names, odd bodies and floods', async () => {
    const { base } = await boot({ limit: 3 });
    expect((await post(`${base}/api/admin/reset`, {}, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await fetch(`${base}/api/admin/reset`, { method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } })).status).toBe(415);
    const code = await new Promise(r => http.get(base, { headers: { host: 'evil.example' } }, x => r(x.statusCode))); expect(code).toBe(421);
    expect((await post(`${base}/api/leads/tamsin-creek`, { x: 'y'.repeat(200_000) })).status).toBe(413);
    await post(`${base}/api/leads/tamsin-creek`, good); await post(`${base}/api/leads/tamsin-creek`, good); expect((await post(`${base}/api/leads/tamsin-creek`, good)).status).toBe(429);
  });
  it('keeps the desk behind a password when one is set, and closed when reachable without one', async () => {
    const a = await boot({ password: 'correct horse battery', localOnly: false }), u = `${a.base}/api/admin/leads?slug=tamsin-creek`, auth = (p: string) => ({ headers: { authorization: 'Basic ' + Buffer.from('desk:' + p).toString('base64') } });
    expect((await fetch(u)).status).toBe(401); expect((await fetch(u, auth('nope'))).status).toBe(401); expect((await fetch(u, auth('correct horse battery'))).status).toBe(200); expect((await fetch(`${a.base}/api/suppliers`)).status).toBe(200);
    const b = await boot({ localOnly: false }); expect((await fetch(`${b.base}/api/admin/leads?slug=tamsin-creek`)).status).toBe(401);
  });
  it('hides prices and the inbox address from visitors', async () => { const { base } = await boot(), s = await (await fetch(`${base}/api/suppliers/two-wells`)).json() as typeof yard; expect(s.catalog.every(c => c.cents === 0)).toBe(true); expect(s.settings.notifyEmail).toBe(''); });
  it('saves a yard and refuses a broken one', async () => { const { base, dir } = await boot(), s = { ...yard, brand: { ...yard.brand, name: 'Renamed' } }; expect((await post(`${base}/api/admin/suppliers/tamsin-creek`, s, {}, 'PUT')).status).toBe(200); expect(readFileSync(join(dir, 'suppliers.json'), 'utf8')).toContain('Renamed'); expect((await post(`${base}/api/admin/suppliers/tamsin-creek`, { ...s, brand: { ...s.brand, primary: 'red;}' } }, {}, 'PUT')).status).toBe(400); expect(supplierProblem({ ...yard, brand: { ...yard.brand, logo: 'https://x/y.png' } })).toContain('logo'); expect(engine.demoSuppliers().map(supplierProblem)).toEqual([null, null, null]); });
  it('updates and deletes a request', async () => { const { base } = await boot(), id = 'sample-tamsin-creek-4'; expect((await post(`${base}/api/admin/leads/${id}`, { status: 'won', staffNote: 'ok' }, {}, 'PUT')).status).toBe(200); expect((await post(`${base}/api/admin/leads/${id}`, { status: 'eaten' }, {}, 'PUT')).status).toBe(400); expect((await fetch(`${base}/api/admin/leads/${id}`, { method: 'DELETE' })).status).toBe(200); expect((await fetch(`${base}/api/admin/leads/${id}`, { method: 'DELETE' })).status).toBe(404); });
});
