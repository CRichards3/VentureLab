export interface Caption { t0: number; t1: number; text: string; }
export interface Film {
  id: string; title: string; duration: number; fps: number;
  W: number; H: number;
  captions: Caption[];
  sources: string[];
  init(): Promise<void>;
  draw(ctx: CanvasRenderingContext2D, t: number): void;
}
/** Regions covered by TikTok / Reels / Shorts interface, measured conservatively on a 1080×1920 frame. */
export const SAFE = { top: 200, bottom: 1500, left: 70, right: 940 };

export function toSrt(caps: Caption[]): string {
  const f = (s: number) => {
    const ms = Math.round(s * 1000), h = Math.floor(ms / 3.6e6), m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1000) % 60;
    const p = (n: number, l = 2) => String(n).padStart(l, '0');
    return `${p(h)}:${p(m)}:${p(sec)},${p(ms % 1000, 3)}`;
  };
  return caps.map((c, i) => `${i + 1}\n${f(c.t0)} --> ${f(c.t1)}\n${c.text}\n`).join('\n');
}
/** Script problems a reviewer would hit: overlaps, and lines too fast to read or speak. */
export function captionIssues(caps: Caption[], duration: number): string[] {
  const out: string[] = [];
  caps.forEach((c, i) => {
    const wps = c.text.split(/\s+/).length / (c.t1 - c.t0);
    if (wps > 3.6) out.push(`caption ${i + 1} runs at ${wps.toFixed(1)} words/s`);
    if (c.t1 > duration) out.push(`caption ${i + 1} ends after the film`);
    if (i && c.t0 < caps[i - 1].t1 - 1e-6) out.push(`caption ${i + 1} overlaps the previous one`);
  });
  return out;
}
