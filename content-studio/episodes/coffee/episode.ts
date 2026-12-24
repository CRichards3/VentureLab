import type { Cue, Episode } from '../../src/studio/episode.ts';
import { BREAK_EVEN, CUM, WITH_OWNER } from './facts.ts';

export const T = { hero: 4.4, goods: 6.9, fee: 9.5, left: 11.6, dawn: 13.5, deep: 16.0, fill: [18.5, 21.3, 27.3, 28.7, 30.2], fillEnd: [20.9, 26.9, 28.5, 30.0, 32.0], tense: 32.2, last: 37.3, even: 38.6, owner: 41.9, stack: 44.6, stackEnd: 48.8, ask: 51.2, end: 55 };
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** The moment cup i (0-based) lands. Rush hours bunch up; the last cup hangs. */
export function landing(i: number): number {
  if (i >= BREAK_EVEN) return T.stack + (T.stackEnd - T.stack) * Math.pow((i - BREAK_EVEN) / (WITH_OWNER - BREAK_EVEN - 1), .8);
  if (i === BREAK_EVEN - 1) return T.last;
  const b = CUM.findIndex(c => i < c), lo = b ? CUM[b - 1] : 0, n = (b === 4 ? BREAK_EVEN - 1 : CUM[b]) - lo, k = (i - lo + 1) / n;
  return T.fill[b] + .1 + (T.fillEnd[b] - T.fill[b] - .1) * (b === 1 ? k * .82 + .18 * (k - Math.sin(k * 12.566) / 12.566 * .9) : k) + (i === BREAK_EVEN - 2 ? .15 : 0) * rnd(i);
}
export const LAND = Array.from({ length: WITH_OWNER }, (_, i) => landing(i));
/** Openings show the shop later in the same day, before the story rewinds to dawn. */
/** The "Not a cent" opening pours a whole day of cups into the pit in three and a half seconds. */
export const POUR = (i: number) => (i < 259 ? -.35 + 3.75 * Math.pow(i / 258, .85) : 99);
export const HOOK_LAND = (i: number) => (i < 199 ? -9 : i === 199 ? 1.02 : i < 204 ? 1.9 + (i - 199) * .55 : 99);

export const episode: Episode = {
  id: 'coffee', channel: 'shop-math', title: 'Coffee number 200, and still losing money', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 2.95, say: 'This coffee shop just sold its two hundredth coffee today.', show: 'This coffee shop just sold its 200th coffee today.' },
    { at: 3.0, to: 4.3, say: 'It’s still losing money.' },
    { at: 4.5, to: 6.6, say: 'Say a coffee is three seventy-nine.', show: 'Say a coffee is $3.79.' },
    { at: 6.7, to: 9.3, say: 'Ninety cents goes on beans, milk and the cup.', show: '90¢ goes on beans, milk and the cup.' },
    { at: 9.4, to: 11.5, say: 'Twenty-five cents goes to the card company.', show: '25¢ goes to the card company.' },
    { at: 11.6, to: 13.2, say: 'That leaves two sixty-four.', show: 'That leaves $2.64.' },
    { at: 13.5, to: 15.9, say: 'Every morning, the shop opens in a hole.' },
    { at: 16.0, to: 18.2, say: 'Six hundred and eighty-five dollars deep.', show: '$685 deep.' },
    { at: 18.5, to: 20.9, say: 'The first fifty-seven cups pay the rent.', show: 'The first 57 cups pay the rent.' },
    { at: 21.2, to: 23.8, say: 'The next hundred and sixty-four pay the staff.', show: 'The next 164 pay the staff.' },
    { at: 24.2, to: 26.9, say: 'The morning rush. The lunch rush. All of it.' },
    { at: 27.3, to: 29.9, say: 'Then the power. Then insurance and repairs.' },
    { at: 30.1, to: 32.0, say: 'Then the loan on the equipment.' },
    { at: 32.4, to: 36.0, say: 'Two hundred and fifty-nine sold. Still down a dollar fifty-seven.', show: '259 sold. Still down $1.57.' },
    { at: 36.4, to: 37.5, say: 'Number two-sixty.', show: 'Number 260.' },
    { at: 38.7, to: 41.3, say: 'Break-even. By one dollar and seven cents.', show: 'Break-even. By $1.07.' },
    { at: 41.9, to: 43.9, say: 'And the owner still hasn’t been paid.' },
    { at: 44.2, to: 48.9, say: 'To take home five thousand a month, the shop has to sell three hundred and twenty-three.', show: 'To take home $5,000 a month, the shop has to sell 323.' },
    { at: 49.2, to: 50.8, say: 'Every day. All month.' },
    { at: 51.2, to: 54.7, say: 'So what would you change first: the price, or the hours?' },
  ],
  beats: [
    { t0: 0, t1: 4.4, name: 'Hook', picture: 'Dusk. Cup 200 drops into the pit in front of the shop. The day still reads minus $157.' },
    { t0: 4.4, t1: 13.5, name: 'One cup', picture: 'A single coffee comes apart in mid-air. Ingredients and the card fee leave; $2.64 stays.' },
    { t0: 13.5, t1: 18.5, name: 'The hole', picture: 'Dawn. The camera sinks down an empty pit, $685 deep.' },
    { t0: 18.5, t1: 32.2, name: 'Filling', picture: 'Cups fill the pit, coloured by the bill they pay, while the sun crosses the sky.' },
    { t0: 32.2, t1: 38.6, name: 'One gap', picture: 'One empty space in a wall of 260. Everything slows down.' },
    { t0: 38.6, t1: 41.9, name: 'Break-even', picture: 'Cup 260 lands. The wall is level with the street and the lights come on.' },
    { t0: 41.9, t1: 51.2, name: 'The owner', picture: 'The owner walks out. Sixty-three more cups pile up above the street.' },
    { t0: 51.2, t1: 55, name: 'Your call', picture: 'Wide view of the whole day, with the assumptions on screen.' },
  ],
  openings: [
    { id: 'guess', name: 'The guess', hook: 'Guess how many coffees this shop has to sell before it makes one dollar.', until: 4.4, why: 'Starts a private bet. Best where comments matter most.', lines: [{ at: .1, to: 4.1, say: 'Guess how many coffees this shop has to sell before it makes one dollar.', show: 'Guess how many coffees this shop has to sell before it makes $1.' }] },
    { id: 'nothing', name: 'Not a cent', hook: 'Today’s first 259 coffees won’t make this shop a cent.', until: 4.4, why: 'A whole day of cups pours in while the money stays at zero. The fastest opening, and it gives the answer away first.', lines: [{ at: .1, to: 4.2, say: 'Today’s first two hundred and fifty-nine coffees won’t make this shop a cent.', show: 'Today’s first 259 coffees won’t make this shop a cent.' }] },
  ],
  cues(v) {
    const c: Cue[] = [];
    if (v === 'main') { c.push({ t: 0, kind: 'boom', gain: .5 }); for (let i = 199; i < 204; i++) c.push({ t: HOOK_LAND(i), kind: 'cup', gain: i === 199 ? 1 : .55, pitch: 1 + (i - 199) * .02 }); c.push({ t: .1, kind: 'fall', len: .9, gain: .35 }, { t: 1.06, kind: 'ding', gain: .5 }, { t: 2.9, kind: 'drop', gain: .8 }); }
    if (v === 'guess') c.push({ t: 0, kind: 'boom', gain: .5 }, { t: 1.0, kind: 'fall', len: 1.3, gain: .5 }, { t: 2.3, kind: 'cup', gain: 1, pitch: .8 }, { t: 2.35, kind: 'echo', gain: .5 });
    if (v === 'nothing') { for (let i = 0; i < 259; i += 3) if (POUR(i) >= 0) c.push({ t: POUR(i), kind: 'cup', gain: .34, pitch: .8 + .5 * i / 259, pan: ((i % 13) - 6) / 9 }); c.push({ t: 0, kind: 'boom', gain: .4 }, { t: POUR(258), kind: 'cup', gain: 1, pitch: .8 }, { t: POUR(258) + .1, kind: 'drop', gain: .8 }); }
    c.push({ t: T.hero - .25, kind: 'whoosh', gain: .6 }, { t: T.hero + .30, kind: 'cup', gain: 1, pitch: .7 }, { t: T.goods - .1, kind: 'pop', gain: .6 }, { t: T.goods + .15, kind: 'pop', gain: .5, pitch: 1.1 }, { t: T.goods + 1.2, kind: 'whoosh', gain: .5 }, { t: T.fee + .35, kind: 'beep', gain: .5 }, { t: T.left, kind: 'ding', gain: .7 }, { t: T.dawn - .3, kind: 'whoosh', gain: .6 }, { t: T.dawn + .9, kind: 'fall', len: 2.4, gain: .35 }, { t: T.deep + .9, kind: 'boom', gain: .8 });
    LAND.forEach((t, i) => c.push({ t, kind: 'cup', gain: i === BREAK_EVEN - 1 ? 1.2 : i >= 57 && i < 221 ? .24 : .46, pitch: .85 + .5 * i / WITH_OWNER + (rnd(i) - .5) * .05, pan: ((i % 13) - 6) / 9 }));
    T.fill.forEach((t, i) => c.push({ t, kind: 'print', gain: .5, len: .35 }, { t: T.fillEnd[i], kind: 'ding', gain: .35, pitch: 1 + i * .06 }));
    c.push({ t: T.tense + .1, kind: 'suck', len: .5, gain: .5 }, { t: T.tense + .8, kind: 'heart', len: 4.4, gain: .5 }, { t: T.last - .8, kind: 'fall', len: .8, gain: .4 }, { t: T.last + .03, kind: 'boom', gain: 1 }, { t: T.last + .25, kind: 'till', gain: 1 }, { t: T.owner, kind: 'drop', gain: .6 }, { t: T.stackEnd + .1, kind: 'till', gain: .5, pitch: 1.1 }, { t: T.ask - .2, kind: 'whoosh', gain: .5 });
    return c;
  },
  music: { root: 45, mood: 'warm', bpm: 96, swell: [[0, .7], [4, .55], [13.5, .4], [18.5, .7], [31, 1], [32.3, .15], [37.2, .1], [38.6, 1], [50, .8], [55, .7]] },
  stills: [.7, 2.4, 4, 5.6, 7.8, 10.2, 12.4, 14.4, 17.2, 19.8, 22.6, 25.4, 28.4, 31.2, 34.5, 36.9, 37.6, 40, 43, 46.5, 49.5, 53],
  thumbs: [
    { id: 'gap', t: 36.0, text: ['1 cup', 'short'], why: 'One empty space in a full wall. The eye wants to fill it. Use this one first.' },
    { id: 'pour', t: 2.0, v: 'nothing', text: ['259 sold', '$0 made'], why: 'Cups raining into the pit. The strongest contradiction in two short lines.' },
    { id: 'pit', t: 34, v: 'thumb', text: ['How many', 'to get out?'], why: 'The whole cross-section, asked as a question.' },
  ],
  sources: ['docs/facts/SHOP_MATH_FACTS.md'],
};
