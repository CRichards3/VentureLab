/** Keeps the owner's voice recordings safe, and works out where each spoken line goes. No ffmpeg here, so it is quick to test. */
import fs from 'node:fs'; import path from 'node:path';
export const AUDIO = /\.(wav|m4a|mp3|aiff?|aac|flac|caf)$/i, FASTEST = 1.18;
const real = p => fs.realpathSync.native(p);                 // follows links, and on a Mac gives the true upper and lower case
const inside = (f, dir) => { const r = path.relative(dir, f); return r === '' || (!r.startsWith('..' + path.sep) && r !== '..' && !path.isAbsolute(r)); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]);

/** The recording's files in reading order. Throws, touching nothing, if any of them lives in (or is another name for a file in) the folder this tool rewrites. */
export function recordingFiles(src, workDir) {
  if (!src || !fs.existsSync(src)) throw Error(`No recording at "${src ?? ''}". Check the path, or drag the file into the Terminal window.`);
  const folder = fs.statSync(src).isDirectory(), files = folder ? fs.readdirSync(src).filter(f => AUDIO.test(f) && !f.startsWith('._')).sort((x, y) => x.localeCompare(y, 'en', { numeric: true })).map(f => path.join(src, f)) : [src];
  if (!files.length) throw Error(`No sound files in "${src}". It should hold 01.m4a, 02.m4a and so on.`);
  if (fs.existsSync(workDir)) {
    const work = real(workDir), key = s => `${s.dev}:${s.ino}`, linked = new Set(walk(work).filter(f => fs.existsSync(f)).map(f => fs.statSync(f)).filter(s => s.nlink > 1).map(key));
    for (const f of files) if (inside(real(f), work) || linked.has(key(fs.statSync(f)))) throw Error(`"${f}" is stored in ${workDir}, which exports write over. Copy your recording somewhere else, such as the Desktop, and give that path. Nothing was changed.`);
  }
  return { folder, files };
}

/** clips: [{ f, a, d }], d in seconds. Puts each line at its cue, reads long ones a little faster, and lists lines that push the next one. */
export function fitLines(lines, clips, duration) {
  if (clips.length !== lines.length) throw Error(`Found ${clips.length} clips for ${lines.length} lines.`);
  const placed = [], speed = [], late = []; let prev = 0;
  clips.forEach((c, i) => {
    const next = i + 1 < lines.length ? lines[i + 1].at : duration - .07, at = Math.max(lines[i].at, prev + .06), room = Math.max(.4, next - at - .08), k = Math.min(FASTEST, Math.max(1, c.d / room)), over = c.d / k - room;
    prev = at + c.d / k; placed.push({ ...lines[i], at, to: prev }); speed.push(k); if (over > .1) late.push({ line: i + 1, over, max: Math.max(.4, next - lines[i].at - .08) * FASTEST, d: c.d, say: lines[i].say });
  });
  return { placed, speed, late, past: prev - (duration - .05) };
}
/** Words to stop with if any speech would fall after the last picture. Empty when it all fits. */
export function cutOff(fit, lines, clips, duration) {
  const i = fit.placed.findIndex(p => p.to > duration - .05 + 1e-6); if (i < 0) return '';
  const n = i + 1, max = Math.max(.4, (n < lines.length ? lines[n].at : duration - .07) - lines[i].at - .08) * FASTEST, own = clips[i].d > max, first = fit.late.filter(l => l.line < n);
  const again = [...new Set([...first.map(l => l.line), ...(own ? [n] : [])])];
  return `Stopped: line ${n} would be cut off. It ends ${(fit.placed[i].to - duration).toFixed(1)} s after the picture does, even read ${Math.round((FASTEST - 1) * 100)}% faster.\n  Line ${n}: "${lines[i].say}"\n`
    + (own ? `  Your reading of it is ${clips[i].d.toFixed(1)} s long. It has to be ${max.toFixed(1)} s or less.\n` : '')
    + first.map(l => `  Line ${l.line} is too long and pushes everything after it: ${l.d.toFixed(1)} s, and it has to be ${l.max.toFixed(1)} s or less.\n`).join('')
    + `What to do: record line ${again.join(' and line ') || n} again, a little quicker, then run the same command. A pause of a second or more inside a line also counts as part of it.\nNothing was exported, and your recording was not changed.`;
}
