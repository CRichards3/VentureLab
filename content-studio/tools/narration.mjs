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
/** The narration file a WAV was made from. Throws if it is broken, for another film or opening, or older than the script. */
export function readManifest(file, e, v) {
  let m; try { m = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw Error(`Could not read "${file ?? ''}" as JSON. Give the file the voice was made from: --cues cues.json`); }
  const bad = manifestIssues(m); if (bad.length) throw Error(`"${file}" cannot be used: ${bad.join('; ')}.`);
  if (m.episode !== e.id) throw Error(`"${file}" is for "${m.episode}", not "${e.id}".`); if (v && v !== m.variant) throw Error(`"${file}" is for the opening "${m.variant}", not "${v}".`);
  const now = manifest(e, m.variant); if (now.revision !== m.revision) { const i = now.cues.findIndex((c, i) => JSON.stringify(c) !== JSON.stringify(m.cues[i])); throw Error(`Wrong script revision. This voice was made from ${m.revision}, and the script is now ${now.revision}.${i < 0 ? '' : ` The first difference is at line ${i + 1}: "${now.cues[i].text}"`}\nWhat to do: export the cues again and make the voice again from them. Nothing was exported.`); } return m;
}
/** True for a RIFF or RF64 WAVE file, whatever its name says. */
export function isWav(file) { const b = Buffer.alloc(12), f = fs.openSync(file, 'r'); try { fs.readSync(f, b, 0, 12, 0); } finally { fs.closeSync(f); } return ['RIFF', 'RF64'].includes(b.toString('latin1', 0, 4)) && b.toString('latin1', 8, 12) === 'WAVE'; }
/** Compare the sound with the cues. pcm: mono Int16Array at RATE. `stop` is a reason to refuse, `warn` a list of things to listen to. */
export function checkVoice(pcm, m) {
  const D = pcm.length / RATE, off = D - m.duration, none = { stop: '', warn: [], duration: D };
  if (Math.abs(off) > TOLERANCE + 1e-6) return { ...none, stop: `The WAV is ${D.toFixed(3)} s long, and the film is ${m.duration.toFixed(3)} s: ${Math.abs(off).toFixed(3)} s too ${off > 0 ? 'long' : 'short'}. It has to be within ${TOLERANCE} s. It was not stretched or cut for you, because that would move the words.` };
  const F = RATE / 100, n = Math.floor(pcm.length / F), rms = new Float64Array(n); let top = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < F; j++) { const x = pcm[i * F + j] / 32768; s += x * x; } rms[i] = Math.sqrt(s / F); top = Math.max(top, rms[i]); }
  if (top < .003) return { ...none, stop: 'The WAV is silent.' };
  const on = Array.from(rms, x => x > top * .03), sum = [0]; for (const x of on) sum.push(sum.at(-1) + (x ? 1 : 0)); const at = t => Math.max(0, Math.min(n, Math.round(t * 100))), loud = (a, b) => b > a ? (sum[at(b)] - sum[at(a)]) / 100 : 0;
  const empty = m.cues.filter(c => loud(c.start, c.end) < .1); if (empty.length) return { ...none, stop: `No speech was heard at line ${empty.map(c => `${c.index} (${c.start} to ${c.end} s: "${c.text}")`).join(', line ')}.` };
  // Speech should fill the lines and leave the gaps between them quiet. Try sliding the cues: if another position fits clearly better, the whole file is early or late.
  const gaps = [...m.cues, { start: m.duration, end: m.duration }].map((c, i) => [(m.cues[i - 1]?.end ?? 0) + .02, c.start - .02]).filter(([x, y]) => y > x), len = k => k.reduce((n, [x, y]) => n + y - x, 0) || 1, said = m.cues.map(c => [c.start, c.end]), share = (k, s) => k.reduce((n, [x, y]) => n + loud(x + s, y + s), 0) / len(k), fit = s => share(said, s) - share(gaps, s);
  let best = 0; for (let k = 1; k <= 30; k++) for (const s of [k / 10, -k / 10]) if (fit(s) > fit(best) + 1e-9) best = s;
  if (Math.abs(best) >= .3 && fit(best) - fit(0) > .25) return { ...none, stop: `The speech does not line up with the cues. It fits best about ${Math.abs(best).toFixed(1)} s ${best > 0 ? 'late' : 'early'}. Check that nothing was added or trimmed at the start.` };
  const warn = []; m.cues.forEach((c, i) => { const next = m.cues[i + 1]?.start ?? m.duration, x = loud(c.end + .2, next); if (x > .1) warn.push(`about ${x.toFixed(1)} s of sound after line ${c.index} ends, at ${c.end} s`); }); const pre = loud(0, m.cues[0].start - .2); if (pre > .1) warn.push('sound before the first line'); return { ...none, warn };
}
