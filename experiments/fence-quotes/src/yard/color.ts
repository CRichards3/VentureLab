const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const parts = (h: string) => { const s = h.replace('#', ''), f = s.length === 3 ? [...s].map(c => c + c).join('') : s, n = parseInt(f, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
export const luminance = (h: string) => { const [r, g, b] = parts(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
export const contrast = (a: string, b: string) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Black or white text, whichever reads better on this colour. */
export const onColor = (h: string) => (contrast(h, '#ffffff') >= contrast(h, '#14191b') ? '#ffffff' : '#14191b');
export const validHex = (h: string) => /^#[0-9a-f]{6}$/i.test(h);
/** A brand colour dark enough to use as text on white; darkens it step by step when it is not. */
export function readable(h: string): string { let [r, g, b] = parts(h) as unknown as number[]; let c = h; for (let i = 0; i < 24 && contrast(c, '#ffffff') < 4.6; i++) { r = r! * 0.9; g = g! * 0.9; b = b! * 0.9; c = '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); } return c; }
