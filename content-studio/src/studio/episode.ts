/** What an episode is. No drawing code here, so the browser, the sound maker, the tests and the packager can all read it. */
export interface Line { at: number; to: number; say: string; show?: string }
export interface Beat { t0: number; t1: number; name: string; picture: string }
export interface Cue { t: number; kind: string; gain?: number; pitch?: number; pan?: number; len?: number }
export interface Opening { id: string; name: string; hook: string; until: number; lines: Line[]; why: string }
export interface Episode {
  id: string; channel: 'shop-math' | 'thousandfold'; title: string; duration: number; fps: number;
  lines: Line[]; beats: Beat[]; openings: Opening[];
  /** Sound events. `v` is the opening in use ("main" or an opening id). */
  cues(v: string): Cue[];
  music?: { root: number; mood: 'warm' | 'vast' | 'play'; bpm: number; swell?: [number, number][] };
  stills: number[];      // times for the storyboard and the review sheet
  /** Thumbnails: a frame of the film without its graphics, plus one or two big lines. The last line takes the channel colour. */
  thumbs: { id: string; t: number; v?: string; text: string[]; why: string }[];
  sources: string[];
}
export const SAFE = { left: 80, right: 940, top: 270, bottom: 1480 };
export const linesFor = (e: Episode, v = 'main'): Line[] => { const o = e.openings.find(o => o.id === v); return o ? [...o.lines, ...e.lines.filter(l => l.at >= o.until - 1e-6)] : e.lines; };

export interface Chunk { t0: number; t1: number; words: { w: string; t: number }[] }
const weight = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length * .8 + 2 + (/[.,?!:;]$/.test(w) ? 2.5 : 0);
/** Break each line into short on-screen phrases and give every word a start time. */
export function chunks(lines: Line[], maxChars = 24): Chunk[] {
  const out: Chunk[] = [];
  for (const l of lines) {
    const words = (l.show ?? l.say).split(/\s+/), tot = words.reduce((a, w) => a + weight(w), 0); let acc = 0; const timed = words.map(w => { const t = l.at + (l.to - l.at) * acc / tot; acc += weight(w); return { w, t }; });
    const groups: (typeof timed)[] = [[]]; for (const x of timed) { const g = groups[groups.length - 1], len = g.reduce((a, y) => a + y.w.length + 1, 0), brk = g.length && /[.?!:]$/.test(g[g.length - 1].w); if (g.length && (len + x.w.length > maxChars || brk)) groups.push([x]); else g.push(x); }
    for (let i = groups.length - 1; i > 0; i--) if (groups[i].length === 1 && groups[i - 1].length > 2 && !/[.?!:]$/.test(groups[i - 1].at(-1)!.w)) groups[i].unshift(groups[i - 1].pop()!);
    groups.forEach((g, i) => out.push({ t0: g[0].t, t1: i + 1 < groups.length ? groups[i + 1][0].t : l.to, words: g }));
  }
  return out;
}
const stamp = (s: number) => { const ms = Math.round(s * 1000), p = (n: number, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3.6e6))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
export function srt(lines: Line[]): string {
  // Two or three phrases per card reads better in a player than a whole sentence.
  return chunks(lines, 40).map((c, i) => `${i + 1}\n${stamp(c.t0)} --> ${stamp(c.t1)}\n${c.words.map(w => w.w).join(' ')}\n`).join('\n');
}
/** Problems a narrator or viewer would hit. */
export function scriptIssues(lines: Line[], duration: number): string[] {
  const out: string[] = []; lines.forEach((l, i) => { const n = l.say.split(/\s+/).length, wps = n / (l.to - l.at); if (wps > 3.55) out.push(`line ${i + 1} needs ${wps.toFixed(1)} words a second: "${l.say}"`); if (i && l.at < lines[i - 1].to - 1e-6) out.push(`line ${i + 1} starts before line ${i} ends`); if (l.to > duration + 1e-6) out.push(`line ${i + 1} runs past the end`); }); return out;
}
