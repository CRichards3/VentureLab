import { elevationAt, terrainNear } from '../data/terrain';
import { mix, ramp, readable } from '../engine/color';
import { terrainCredit } from '../engine/credits';
import type { Design } from './design';
import { fill, fmtDate, fmtInt, Kit, Path } from './kit';
import { localFrame } from '../engine/geo';

const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** The real skyline from one spot, as flat cut layers under a big sky. Each layer is the highest ground in one ring of distance. */
export function outlook(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, tall = H > W * 1.15, spot = d.spot, reach = Math.max(6000, Math.min(60000, d.tview.span || 30000)), t = terrainNear(spot, reach * 0.72), [ox, oy] = localFrame(t).fwd(spot), sky = mix(ramp(p.ramp, 0.94), p.paper, 0.35); k.background = sky;
  const eye = elevationAt(t, ox, oy) + 220, fov = ((k.wide ? 62 : tall ? 40 : 50) * Math.PI) / 180, az = (d.heading * Math.PI) / 180, n = Math.round(Math.max(700, W / (0.32 * k.k))), L = 13, r0 = 700, rings = Array.from({ length: L + 1 }, (_, i) => r0 * (reach / r0) ** (i / L));
  const prof: Float64Array[] = []; let hiA = -Infinity, loA = Infinity;
  for (let l = 0; l < L; l++) { const a = new Float64Array(n); const st = Math.max(t.cell * 0.7, (rings[l + 1] - rings[l]) / 90); for (let i = 0; i < n; i++) { const th = az + ((i / (n - 1)) * 1.06 - 0.53) * fov, sx = Math.sin(th), cx = Math.cos(th); let b = -9; for (let r = rings[l]; r < rings[l + 1]; r += st) { const x = ox + sx * r, y = oy + cx * r; if (Math.abs(x) > t.hx || Math.abs(y) > t.hy) break; const e = (elevationAt(t, x, y) - eye - (r * r) / 14_800_000) / r; if (e > b) b = e; } a[i] = b; if (l > 2 && b > hiA) hiA = b; if (l === L - 1 && b > -8 && b < loA) loA = b; } prof.push(a); }
  // spread the layers evenly down the sheet: real shapes, but each ring gets its own shelf
  const skyH = H * (tall ? 0.4 : 0.36), base = H * 1.02, mean = prof.map(a => { let s = 0, c = 0; for (const v of a) if (v > -8) { s += v; c++; } return c ? s / c : -1; }), used = prof.map((_, i) => i).filter(i => mean[i] > -1), ex = (S * 0.17) / Math.max(0.02, Math.max(...used.map(i => { const a = prof[i]; let mx = -9, mn = 9; for (const v of a) if (v > -8) { mx = Math.max(mx, v); mn = Math.min(mn, v); } return mx - mn; })));
  const N = used.length; used.slice().reverse().forEach((l, j) => { // far to near
    const f = N > 1 ? j / (N - 1) : 1, y0 = skyH + S * 0.035 + (base - skyH) * f ** 1.18 * 0.9, a = prof[l], q = new Path().moveTo(-8, H + 10); const sm = (i: number) => { let s = 0, c = 0; for (let o = -1; o <= 1; o++) { const v = a[Math.max(0, Math.min(n - 1, i + o))]; if (v > -8) { s += v; c++; } } return c ? s / c : mean[l]; }; for (let i = 0; i < n; i++) q.lineTo(-8 + (i / (n - 1)) * (W + 16), y0 - (sm(i) - mean[l]) * ex * (0.75 + 0.5 * f)); q.lineTo(W + 8, H + 10).close(); k.push(fill(q, ramp(p.ramp, 0.86 - 0.86 * f ** 0.8)));
  }); void hiA; void loA;
  const sunR = S * 0.088, sunX = tall ? W - m * 1.1 - sunR : W * 0.8, sunY = skyH - sunR * (tall ? 0.55 : 0.2), disc = fill(new Path().ellipse(sunX, sunY, sunR), p.pop); k.nodes.unshift(disc);
  const ink = readable(sky, p.ink, '#111111'), em = k.bs(4.6), rows = [k.words(d.subtitle, fmtDate(d.date))].filter(Boolean); let y = m * 1.05 + em * 0.7; rows.forEach(r => { k.body(r, ink, m, y, 4.6, { width: W - 2 * m }); y += em * 1.4; });
  k.titleBlock(d.title, ink, m, (rows.length ? y - em * 1.4 + em * 0.75 : m * 1.05), W - 2 * m, skyH - sunR * 0.7 - y, { max: S * 0.24, maxLines: 3 });
  const dark = ramp(p.ramp, 0), on = readable(dark, p.paper, '#ffffff'), way = NAMES[Math.round((((d.heading % 360) + 360) % 360) / 45) % 8], h0 = elevationAt(t, ox, oy), high = d.unit === 'mi' ? `${fmtInt(h0 * 3.28084)} ft` : `${fmtInt(h0)} m`, cred = k.creditHeight([terrainCredit(t.sources)]); const fy = H - m * 0.72; k.credit([terrainCredit(t.sources)], on, m, fy);
  k.body(k.words(d.inscription, d.hide.coords ? '' : `Looking ${way} from ${k.coords(spot)}, ${high}`), on, m, fy - cred - em * 0.55, 4.2, { width: W - 2 * m, font: k.t.figures });
  k.notes.push('A real skyline: heights stretched, distances stacked so every ridge can be seen'); return k.scene('Outlook', { origin: spot });
}
