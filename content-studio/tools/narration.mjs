/** Timed narration: the JSON a voice tool reads, and the checks on the finished WAV it gives back. No ffmpeg here, so it is quick to test. */
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
import { linesFor } from '../src/studio/episode.ts';
export const SCHEMA = 'content-studio/narration@1', TOLERANCE = .05, RATE = 48000;
const ms = t => Math.round(t * 1000) / 1000;
/** Changes when the words, their times, the length, the film or the opening change. A caption or picture change keeps it, because the voice is still right. */
export const revisionOf = m => createHash('sha256').update(JSON.stringify([m.episode, m.variant, m.duration, m.cues.map(c => [c.start, c.end, c.text])])).digest('hex').slice(0, 16);
export const variantsOf = e => ['main', ...e.openings.map(o => o.id)];
export function manifest(e, v = 'main') {
  if (!variantsOf(e).includes(v)) throw Error(`"${e.id}" has no opening called "${v}". It has: ${variantsOf(e).join(', ')}.`);
  const m = { schema: SCHEMA, episode: e.id, title: e.title, variant: v, revision: '', duration: ms(e.duration), durationTolerance: TOLERANCE, cues: linesFor(e, v).map((l, i) => ({ index: i + 1, start: ms(l.at), end: ms(l.to), text: l.say })) };
  m.revision = revisionOf(m); return m;
}
/** Problems in a manifest's shape. Empty when it is sound. */
export function manifestIssues(m) {
  if (!m || typeof m !== 'object' || m.schema !== SCHEMA) return [`this is not a narration file made by "studio.mjs cues" (schema "${SCHEMA}")`];
  const bad = [], num = x => typeof x === 'number' && Number.isFinite(x); if (typeof m.episode !== 'string' || typeof m.variant !== 'string' || typeof m.revision !== 'string') bad.push('episode, variant or revision is missing'); if (!num(m.duration) || m.duration <= 0) bad.push('duration is missing'); if (!Array.isArray(m.cues) || !m.cues.length) return [...bad, 'there are no cues'];
  let prev = 0; m.cues.forEach((c, i) => { const n = `cue ${i + 1}`; if (c?.index !== i + 1) bad.push(`${n} has the wrong index`); if (typeof c?.text !== 'string' || !c.text.trim()) bad.push(`${n} has no text`); if (!num(c?.start) || !num(c?.end) || c.start < 0 || c.end <= c.start) bad.push(`${n} has bad times`); else { if (c.start < prev - 1e-6) bad.push(`${n} starts before the one before it ends`); if (c.end > m.duration + 1e-6) bad.push(`${n} runs past the end`); prev = c.end; } });
  if (!bad.length && revisionOf(m) !== m.revision) bad.push('its text or times were edited after it was exported, so they no longer match its revision'); return bad;
}
/** Save without ever writing over anything but an earlier narration file. */
export function saveManifest(m, file) {
  if (!/\.json$/i.test(file)) throw Error(`"${file}" must end in .json. Nothing was written.`);
  if (fs.existsSync(file)) { let old; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* not ours */ } if (old?.schema !== SCHEMA) throw Error(`"${file}" exists and is not a narration file. Nothing was written.`); }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n');
}
