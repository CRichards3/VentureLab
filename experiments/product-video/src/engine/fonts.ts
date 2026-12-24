import type { FontId } from './types';
export interface FontKit { id: FontId; name: string; display: string; dw: number; light: number; body: string; bw: number; caps: boolean; cap: number; track: number; note: string }
/** cap = cap height as a share of the em, used to centre lines optically. */
export const FONTS: Record<FontId, FontKit> = {
  sofia: { id: 'sofia', name: 'Sofia Sans Condensed', display: 'Sofia Sans Extra Condensed', dw: 900, light: 700, body: 'Sofia Sans', bw: 700, caps: true, cap: 0.7, track: -0.005, note: 'Loud, tall, shelf-edge' },
  familjen: { id: 'familjen', name: 'Familjen Grotesk', display: 'Familjen Grotesk', dw: 700, light: 500, body: 'Familjen Grotesk', bw: 500, caps: false, cap: 0.7, track: -0.02, note: 'Technical, a little odd' },
  outfit: { id: 'outfit', name: 'Outfit', display: 'Outfit', dw: 500, light: 300, body: 'Outfit', bw: 500, caps: false, cap: 0.7, track: -0.02, note: 'Round, calm, lighting-shop' },
  newsreader: { id: 'newsreader', name: 'Newsreader', display: 'Newsreader', dw: 600, light: 500, body: 'Newsreader', bw: 600, caps: false, cap: 0.66, track: -0.02, note: 'Editorial serif' },
  zilla: { id: 'zilla', name: 'Zilla Slab', display: 'Zilla Slab', dw: 700, light: 500, body: 'Zilla Slab', bw: 500, caps: false, cap: 0.65, track: -0.015, note: 'Workshop slab serif' },
};
const UNIT = /^(ml|cl|l|mm|cm|m|kg|g|h|hr|w|lm|k|lb|oz|in|x|×)$/i;
/** Capitals for display type, but never for units: 750 ml must not become 750 ML. */
export function caps(s: string) {
  const ws = s.split(' ');
  return ws.map((w, i) => (/\d/.test(w) || (UNIT.test(w) && i > 0 && /\d$/.test(ws[i - 1]!)) ? w : w.toUpperCase())).join(' ');
}
