import type { Cue, Episode } from '../../src/studio/episode.ts';

export const T = { burst: .5, tubes: 5.2, pourT: 6.3, pourTEnd: 9.2, pourS: 10.6, pourSEnd: 12.8, studio: 14.9, studioEnd: 17.6, food: 19.0, foodEnd: 20.6, same: 22.4, bills: 28.4, billsEnd: 32.2, short: 34.0, out: 40.2, end: 46 };
const many = (c: Cue[], n: number, a: number, b: number, kind: string, gain: number, p0: number, p1: number) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), h = Math.abs(Math.sin(i * 91.7)) % 1; c.push({ t: a + (b - a) * k, kind, gain: gain * (.6 + .6 * h), pitch: p0 + (p1 - p0) * k + .2 * h, pan: (h - .5) * 1.2 }); } };
export const episode: Episode = {
  id: 'cinema', channel: 'shop-math', title: 'Food and drink is worth as much as the ticket', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 2.8, say: 'This cinema doesn’t need you to like the movie.' },
    { at: 2.95, to: 4.9, say: 'It needs you to be hungry.' },
    { at: 5.4, to: 9.4, say: 'At the biggest chain, the average visitor spends twelve oh nine on a ticket.', show: 'At the biggest chain, the average visitor spends $12.09 on a ticket.' },
    { at: 10.0, to: 13.4, say: 'And seven sixty-two on food and drink.', show: 'And $7.62 on food and drink.' },
    { at: 14.4, to: 18.2, say: 'But almost half the ticket goes to whoever made the movie.' },
    { at: 18.8, to: 21.6, say: 'The food and drink? That’s cheap to buy in.' },
    { at: 22.2, to: 27.6, say: 'So what’s left is almost the same. Food and drink is worth about as much as the ticket.' },
    { at: 28.4, to: 32.6, say: 'Then come the bills: the building, the staff, and the debt.' },
    { at: 33.4, to: 39.6, say: 'And in twenty twenty-five, after all that, the chain still lost two eighty-eight for every visitor.', show: 'And in 2025, after all that, the chain still lost $2.88 for every visitor.' },
    { at: 40.4, to: 44.4, say: 'So, would you still sneak in your own food and drink?' },
  ],
  beats: [
    { t0: 0, t1: 5.2, name: 'Hook', picture: 'A cinema at night. Its doors burst open and popcorn floods the street.' },
    { t0: 5.2, t1: 14.4, name: 'Two tubes', picture: 'Two glass tubes on a counter fill with popcorn. One kernel is one cent.' },
    { t0: 14.4, t1: 22.2, name: 'Costs', picture: 'A stream leaves the ticket tube, nearly half of it. A small puff leaves the food and drink tube.' },
    { t0: 22.2, t1: 28.2, name: 'Level', picture: 'A line joins the two tubes. They are level.' },
    { t0: 28.2, t1: 40.2, name: 'Bills', picture: 'Both tubes drain to nothing. Red kernels appear: the money that is missing.' },
    { t0: 40.2, t1: 46, name: 'Question', picture: 'Back on the street, one person with a bag, and popcorn at their feet.' },
  ],
  openings: [
    { id: 'lost', name: 'They lost money on you', hook: 'You spent $19.71 at the cinema. They lost money on you.', until: 5.2, why: 'Starts with the last surprise. Best for people who think cinemas overcharge.', lines: [{ at: .1, to: 2.7, say: 'You just spent nineteen seventy-one at the cinema.', show: 'You just spent $19.71 at the cinema.' }, { at: 2.9, to: 4.7, say: 'They lost money on you.' }] },
  ],
  cues(v) {
    const c: Cue[] = [{ t: T.tubes - .1, kind: 'whoosh', gain: .5 }, { t: T.studio, kind: 'suck', len: 1.6, gain: .7 }, { t: T.studioEnd, kind: 'thud', gain: .5 }, { t: T.food, kind: 'suck', len: .8, gain: .5 }, { t: T.same + .5, kind: 'ding', gain: .8 }, { t: T.bills, kind: 'suck', len: 3, gain: .8 }, { t: T.billsEnd, kind: 'thud', gain: .7 }, { t: T.short + 1.9, kind: 'boom', gain: .7 }, { t: T.out - .1, kind: 'whoosh', gain: .5 }, { t: T.out + .1, kind: 'crowd', len: 5, gain: .3 }];
    if (v === 'lost') { many(c, 60, 0, 2.1, 'tick', .4, .8, 1.3); c.push({ t: 2.15, kind: 'till', gain: .8 }, { t: 2.8, kind: 'drop', gain: .9 }); many(c, 24, 2.85, 4.2, 'pop', .4, .9, .5); } else { c.push({ t: .15, kind: 'thud', gain: .7 }, { t: T.burst, kind: 'boom', gain: .7 }, { t: T.burst, kind: 'rustle', len: 3.6, gain: .7 }); many(c, 60, T.burst + .1, 3.4, 'pop', .4, 1.3, .8); }
    c.push({ t: T.out, kind: 'rustle', len: 5, gain: .6 }); many(c, 70, T.out + .1, T.end - .3, 'pop', .32, 1.3, .8); many(c, 90, T.pourT + .4, T.pourTEnd, 'tick', .4, .7, 1.2); many(c, 60, T.pourS + .4, T.pourSEnd, 'tick', .4, .8, 1.2); many(c, 26, T.short, T.short + 1.7, 'pop', .4, .9, .5); return c;
  },
  music: { root: 46, mood: 'play', bpm: 108, swell: [[0, .9], [5, .5], [9, .7], [14, .5], [22, .9], [28, .6], [32, .2], [36, .5], [40, .7], [46, .9]] },
  stills: [.4, 1.6, 4, 8, 12, 16, 20, 25, 30, 33, 37, 42],
  thumbs: [
    { id: 'flood', t: 3.2, text: ['Not a', 'movie shop'], why: 'A cinema drowning in popcorn. Use this one first.' },
    { id: 'level', t: 25, text: ['Ticket =', 'food + drink'], why: 'The whole finding in three words and two tubes.' },
    { id: 'lost', t: 37.5, text: ['They lost', '$2.88 on you'], why: 'For people who feel overcharged.' },
  ],
  sources: ['docs/facts/SHOP_MATH_FACTS.md'],
};
