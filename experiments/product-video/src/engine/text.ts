export interface FontSpec { family: string; weight: number; size: number; tracking?: number }
export type Measure = (text: string, font: FontSpec) => number;
export const fontCss = (f: FontSpec) => `${f.weight} ${f.size}px "${f.family}", sans-serif`;

/** Fewest lines that fit maxW, then balanced so no line is a lonely word. Never splits a word. */
export function wrap(text: string, maxW: number, w: (s: string) => number): string[] {
  const ws = text.trim().split(/\s+/).filter(Boolean);
  if (!ws.length) return [];
  const greedy = (limit: number) => {
    const out: string[] = []; let cur = '';
    for (const x of ws) { const n = cur ? cur + ' ' + x : x; if (cur && w(n) > limit) { out.push(cur); cur = x; } else cur = n; }
    out.push(cur); return out;
  };
  const base = greedy(maxW);
  if (base.length < 2) return base;
  let lo = Math.max(...ws.map(w)), hi = maxW;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (greedy(mid).length <= base.length) hi = mid; else lo = mid; }
  return greedy(hi);
}

export interface Fit { lines: string[]; size: number; width: number; height: number; lineHeight: number; fits: boolean }

/** Largest size between min and max at which the text fits the box. `fits` is false only if min itself overflows. */
export function fitText(text: string, font: Omit<FontSpec, 'size'>, o: { maxW: number; maxH: number; max: number; min: number; lines?: number; leading?: number }, measure: Measure): Fit {
  const lead = o.leading ?? 1.05, maxLines = o.lines ?? 3;
  const attempt = (size: number): Fit => {
    const w = (s: string) => measure(s, { ...font, size });
    const lines = wrap(text, o.maxW, w), width = lines.length ? Math.max(...lines.map(w)) : 0, lineHeight = size * lead, height = lines.length * lineHeight;
    return { lines, size, width, height, lineHeight, fits: lines.length <= maxLines && width <= o.maxW + 0.5 && height <= o.maxH + 0.5 };
  };
  let lo = o.min, hi = o.max;
  const top = attempt(hi); if (top.fits) return top;
  let best = attempt(lo); if (!best.fits) return best;
  while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); const f = attempt(m); if (f.fits) { best = f; lo = m; } else hi = m; }
  return best;
}
