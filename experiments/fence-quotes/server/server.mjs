// Runs the supplier planner on this computer: serves the page, keeps requests in a file, and writes an email draft for each one.
// It never sends mail, never calls another service, and listens only on this computer unless HOST says otherwise.
import http from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
const LOCAL = new Set(['127.0.0.1', 'localhost', '::1']);

/** Two JSON files in one folder. Each write goes to a temporary file first, so a crash cannot leave half a file. */
export function fileStore(dir, engine) {
  mkdirSync(join(dir, 'outbox'), { recursive: true });
  const at = n => join(dir, n + '.json'), read = n => (existsSync(at(n)) ? JSON.parse(readFileSync(at(n), 'utf8')) : null);
  const write = (n, v) => { writeFileSync(at(n) + '.tmp', JSON.stringify(v, null, 1), { mode: 0o600 }); renameSync(at(n) + '.tmp', at(n)); };
  let suppliers = read('suppliers'), leads = read('leads');
  const reset = () => { suppliers = engine.demoSuppliers(); leads = engine.demoLeads(suppliers); write('suppliers', suppliers); write('leads', leads); };
  if (!suppliers || !leads) reset();
  return {
    suppliers: () => suppliers, leads: () => leads,
    saveSupplier(s) { suppliers = suppliers.map(x => (x.slug === s.slug ? s : x)); write('suppliers', suppliers); },
    addLead(l, mail) { leads = [l, ...leads]; write('leads', leads); const head = v => String(v).replace(/[\r\n]+/g, ' '); writeFileSync(join(dir, 'outbox', `${l.ref}.eml`), [`To: ${head(mail.to)}`, `Subject: =?UTF-8?B?${Buffer.from(head(mail.subject)).toString('base64')}?=`, `Date: ${new Date(l.createdAt).toUTCString()}`, 'X-Unsent: 1', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', (Buffer.from(mail.body).toString('base64').match(/.{1,76}/g) ?? []).join('\r\n')].join('\r\n'), { mode: 0o600 }); },
    patchLead(id, p) { const l = leads.find(x => x.id === id); if (!l) return null; Object.assign(l, p); write('leads', leads); return l; },
    removeLead(id) { const n = leads.length; leads = leads.filter(x => x.id !== id); if (leads.length === n) return false; write('leads', leads); return true; }, reset,
  };
}

const str = (v, n) => typeof v === 'string' && v.length <= n, num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
/** What is wrong with a yard's settings before they are saved, or null. */
export function supplierProblem(s) {
  if (!s || typeof s !== 'object') return 'That is not a yard.';
  const b = s.brand, x = s.settings;
  if (!b || !str(b.name, 120) || !b.name.trim() || !str(b.tagline, 200)) return 'The yard needs a name.';
  if (![b.primary, b.accent].every(c => /^#[0-9a-f]{6}$/i.test(c))) return 'A color is not valid.';
  if (b.logo !== null && !(str(b.logo, 900_000) && /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(b.logo))) return 'The logo is not a picture this page can show.';
  if (!x || !['exact', 'range', 'hidden'].includes(x.priceMode) || !num(x.taxPct, 0, 30) || !num(x.rangePct, 0, 90) || !num(x.frostDepthIn, 0, 120) || !num(x.deliveryCents, 0, 1e8) || !num(x.deliveryFreeOverCents, 0, 1e9)) return 'A setting is out of range.';
  if (!str(x.notifyEmail, 200) || /[\r\n]/.test(x.notifyEmail)) return 'The email address is not valid.';
  if (!Array.isArray(s.branches) || !s.branches.length || s.branches.length > 60 || !Array.isArray(s.styles) || !s.styles.length || s.styles.length > 60 || !Array.isArray(s.catalog) || s.catalog.length > 5000) return 'The yard has too many or too few entries.';
  if (!s.catalog.every(c => str(c.sku, 80) && str(c.role, 40) && str(c.name, 200) && str(c.unit, 20) && num(c.cents, 0, 1e8))) return 'A price list row is not valid.';
  if (!s.styles.every(t => str(t.id, 60) && str(t.name, 120) && str(t.systemId, 40) && Array.isArray(t.heights) && t.heights.length && t.heights.every(h => num(h, 1, 20)))) return 'A fence is not valid.';
  return null;
}

export function createApp({ engine, store, page, embed, password = '', localOnly = true, limit = 12, windowMs = 600_000 }) {
  const hits = new Map(), hash = v => createHash('sha256').update(v).digest();
  const html = page.replace('<head>', '<head>\n<meta name="postline-server" content="1">');
  const send = (res, code, body, type = 'application/json; charset=utf-8', extra = {}) => { res.writeHead(code, { 'content-type': type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'cache-control': 'no-store', ...extra }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  const bad = (res, code, error, extra) => send(res, code, { error }, undefined, extra);
  const body = (req, max) => new Promise((ok, no) => { let n = 0; const parts = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('That is too large to accept.'), { code: 413 })); req.pause(); } else parts.push(c); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch { no(Object.assign(new Error('That could not be read.'), { code: 400 })); } }); req.on('error', no); });
  const allowed = req => { if (!password) return localOnly; const m = /^Basic (.+)$/.exec(req.headers.authorization ?? ''); if (!m) return false; const given = Buffer.from(m[1], 'base64').toString('utf8').replace(/^[^:]*:/, ''); return timingSafeEqual(hash(given), hash(password)); };
  const busy = ip => { const now = Date.now(), l = (hits.get(ip) ?? []).filter(t => now - t < windowMs); if (l.length >= limit) { hits.set(ip, l); return true; } l.push(now); hits.set(ip, l); if (hits.size > 5000) hits.clear(); return false; };

  return http.createServer(async (req, res) => {
    try {
      const host = req.headers.host ?? '', url = new URL(req.url ?? '/', 'http://x'), path = url.pathname, m = req.method ?? 'GET';
      // On a private address, refuse names that are not this computer. That stops another website from pointing its own name here.
      if (localOnly && !LOCAL.has(host.replace(/:\d+$/, '').replace(/^\[|\]$/g, ''))) return bad(res, 421, 'This server answers only on this computer.');
      if (m !== 'GET' && m !== 'HEAD') {
        const from = req.headers.origin; if (from && from !== 'null' && new URL(from).host !== host) return bad(res, 403, 'That request came from another website.');
        if (m !== 'DELETE' && !/^application\/json\b/.test(req.headers['content-type'] ?? '')) return bad(res, 415, 'Send JSON.');
      }
      if (m === 'GET' && (path === '/' || path === '/yard.html')) return send(res, 200, html, 'text/html; charset=utf-8');
      if (m === 'GET' && path === '/embed.js') return send(res, 200, embed, 'text/javascript; charset=utf-8', { 'cache-control': 'max-age=300', 'cross-origin-resource-policy': 'cross-origin' });
      if (m === 'GET' && path === '/healthz') return send(res, 200, { ok: true });
      const p = path.split('/').slice(1).map(decodeURIComponent);
      if (p[0] !== 'api') return bad(res, 404, 'Nothing here.');
      const yard = slug => store.suppliers().find(s => s.slug === slug);
      if (p[1] === 'suppliers' && m === 'GET') { if (!p[2]) return send(res, 200, store.suppliers().map(engine.publicSupplier)); const s = yard(p[2]); return send(res, 200, s ? engine.publicSupplier(s) : null); }
      if (p[1] === 'leads' && p[2] && m === 'POST') {
        if (busy(req.socket.remoteAddress ?? '')) return bad(res, 429, 'Too many requests from here just now.');
        const s = yard(p[2]); if (!s) return bad(res, 404, 'There is no yard with that name.');
        const b = await body(req, 100_000), r = engine.makeLead(s, b?.design, b?.customer, store.leads().map(l => l.ref));
        if (!r.ok) return send(res, 422, r);
        store.addLead(r.lead, engine.leadEmail(s, r.lead));
        return send(res, 201, { ok: true, lead: { ref: r.lead.ref } });
      }
      if (p[1] === 'admin') {
        if (!allowed(req)) return bad(res, 401, 'Sign in to see the desk.', { 'www-authenticate': 'Basic realm="Postline desk", charset="UTF-8"' });
        if (p[2] === 'suppliers' && p[3]) {
          const s = yard(p[3]); if (m === 'GET') return send(res, 200, s ?? null); if (!s) return bad(res, 404, 'There is no yard with that name.');
          if (m === 'PUT') { const n = await body(req, 2_500_000), why = supplierProblem(n); if (why) return bad(res, 400, why); if (n.slug !== s.slug) return bad(res, 400, 'The yard name in the address does not match.'); store.saveSupplier({ ...n, sample: s.sample }); return send(res, 200, { ok: true }); }
        }
        if (p[2] === 'leads' && !p[3] && m === 'GET') return send(res, 200, store.leads().filter(l => l.slug === url.searchParams.get('slug')).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        if (p[2] === 'leads' && p[3] && m === 'PUT') { const b = await body(req, 20_000); if (!engine.LEAD_STATUS.some(([k]) => k === b?.status)) return bad(res, 400, 'That status is not known.'); const l = store.patchLead(p[3], { status: b.status, staffNote: String(b.staffNote ?? '').slice(0, 4000) }); return l ? send(res, 200, { ok: true }) : bad(res, 404, 'That request is gone.'); }
        if (p[2] === 'leads' && p[3] && m === 'DELETE') return store.removeLead(p[3]) ? send(res, 200, { ok: true }) : bad(res, 404, 'That request is gone.');
        if (p[2] === 'reset' && m === 'POST') { store.reset(); return send(res, 200, { ok: true }); }
      }
      return bad(res, 404, 'Nothing here.');
    } catch (e) { if (!res.headersSent) bad(res, e?.code >= 400 && e.code < 500 ? e.code : 500, e?.code ? e.message : 'Something went wrong on the server.'); if (!e?.code) console.error(e); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.env.HOST || '127.0.0.1', port = Number(process.env.PORT || 4180), password = process.env.POSTLINE_ADMIN_PASSWORD || '', localOnly = LOCAL.has(host);
  const file = n => { const f = join(root, 'dist', n); if (!existsSync(f)) { console.error(`dist/${n} is missing. Run "npm run build:yard" first.`); process.exit(1); } return f; };
  if (!localOnly && password.length < 12) { console.error('To listen beyond this computer, set POSTLINE_ADMIN_PASSWORD to at least 12 characters.\nAnyone who can reach the address could otherwise read customer requests.'); process.exit(1); }
  const engine = await import(pathToFileURL(file('engine.mjs')).href), dir = process.env.POSTLINE_DATA || join(root, 'data');
  const app = createApp({ engine, store: fileStore(dir, engine), page: readFileSync(file('yard.html'), 'utf8'), embed: readFileSync(join(here, 'embed.js'), 'utf8'), password, localOnly });
  app.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=${port + 1} npm start` : e.message); process.exit(1); });
  app.listen(port, host, () => console.log(`\nPostline is running.\n  Open       http://localhost:${port}\n  Requests   ${dir}\n  Stop       Control-C\n`));
}
