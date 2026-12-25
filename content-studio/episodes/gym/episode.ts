import type { Cue, Episode } from '../../src/studio/episode.ts';

export const T = { up: .5, in: 4.1, line: 7.3, build: 11.0, built: 13.4, home: 15.1, homeEnd: 17.6, pay: 19.9, payEnd: 25.6, only: 27.4, refill: 30.4, refillEnd: 34.0, back: 36.0, end: 45 };
const many = (c: Cue[], n: number, a: number, b: number, kind: string, gain: number, p0: number, p1: number) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), h = Math.abs(Math.sin(i * 91.7)) % 1; c.push({ t: a + (b - a) * k, kind, gain: gain * (.7 + .5 * h), pitch: p0 + (p1 - p0) * k + .06 * h, pan: (h - .5) * 1.2 }); } };

export const episode: Episode = {
  id: 'gym', channel: 'shop-math', title: '7,260 members, room for 400', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 2.4, say: 'This gym has seven thousand members.', show: 'This gym has 7,000 members.' },
    { at: 2.6, to: 4.1, say: 'Room for four hundred.', show: 'Room for 400.' },
    { at: 7.3, to: 10.5, say: 'Everyone else would make a line over two miles long.', show: 'Everyone else would make a line over 2 miles long.' },
    { at: 11.0, to: 13.7, say: 'Eighteen gyms would still leave sixty people waiting.', show: '18 gyms would still leave 60 people waiting.' },
    { at: 14.3, to: 18.0, say: 'But on an average day, four in five US gym members don’t go.', show: 'But on an average day, 4 in 5 US gym members don’t go.' },
    { at: 18.2, to: 19.5, say: 'They still pay.' },
    { at: 19.9, to: 22.4, say: 'Fifteen dollars a month each.', show: '$15 a month each.' },
    { at: 22.7, to: 26.4, say: 'All together, that’s a hundred and nine thousand dollars a month.', show: 'All together, that’s $109,000 a month.' },
    { at: 27.2, to: 30.0, say: 'Now let in only the four hundred who fit.', show: 'Now let in only the 400 who fit.' },
    { at: 30.4, to: 35.0, say: 'To bring in the same money, each one pays two hundred and seventy-two dollars.', show: 'To bring in the same money, each one pays $272.' },
    { at: 36.0, to: 40.2, say: 'So on any day, people who stay home help pay for people who go.' },
    { at: 41.2, to: 43.4, say: 'Which one are you today?' },
  ],
  beats: [
    { t0: 0, t1: 4.1, name: 'Hook', picture: 'Low in a crowd facing a gym. The camera climbs until the crowd fills a parking lot.' },
    { t0: 4.1, t1: 7.3, name: 'Room for 400', picture: 'Down into the gym, roof off, already full.' },
    { t0: 7.3, t1: 11, name: 'The line', picture: 'The line folds back and forth across the lot. A counter runs to 2.6 miles.' },
    { t0: 11, t1: 14.4, name: 'Eighteen gyms', picture: 'Seventeen more gyms rise and the crowd pours in, 400 to each. Sixty people are left outside.' },
    { t0: 14.4, t1: 19.5, name: 'Not today', picture: 'Four in five people drop away. The rest stand in near-empty rooms.' },
    { t0: 19.5, t1: 27, name: 'Everybody pays', picture: 'Everyone returns. A coin leaves each person and a block of money grows.' },
    { t0: 27, t1: 35.6, name: 'Only 400', picture: 'The crowd vanishes, and so does the money. The 400 left must throw 18 coins each. The sign flips to $272.' },
    { t0: 35.6, t1: 45, name: 'Who pays for whom', picture: 'From inside the gym, looking out at everyone who is not in it.' },
  ],
  openings: [
    { id: 'price', name: 'The price', hook: 'Your gym should cost $272 a month.', until: 4.1, why: 'Starts with the surprise number. Best for people who already pay for a gym.', lines: [{ at: .1, to: 2.5, say: 'Your gym should cost two seventy-two a month.', show: 'Your gym should cost $272 a month.' }, { at: 2.7, to: 4.0, say: 'It costs fifteen.', show: 'It costs $15.' }] },
  ],
  cues(v) {
    const c: Cue[] = [{ t: 0, kind: 'crowd', len: 11, gain: .5 }, { t: T.in, kind: 'whoosh', gain: .5 }, { t: T.line - .1, kind: 'whoosh', gain: .5 }, { t: T.line + 2.7, kind: 'ding', gain: .5 }];
    if (v === 'price') { many(c, 60, 0, 1.7, 'tick', .4, .8, 1.6); c.push({ t: 1.75, kind: 'till', gain: .9 }, { t: 2.6, kind: 'drop', gain: .8 }, { t: 2.65, kind: 'ding', gain: .6 }); } else c.push({ t: T.up, kind: 'whoosh', len: 1.6, gain: .6 });
    many(c, 17, T.build + .1, T.built, 'thud', .5, 1.2, .8); many(c, 60, T.home, T.homeEnd, 'pop', .22, 1.1, .7); c.push({ t: T.homeEnd + .3, kind: 'drop', gain: .6 });
    many(c, 110, T.pay + .3, T.payEnd, 'tick', .34, .8, 1.5); c.push({ t: T.payEnd + .1, kind: 'till', gain: .9 }, { t: T.pay, kind: 'crowd', len: 7, gain: .35 });
    c.push({ t: T.only, kind: 'suck', len: .5, gain: .7 }, { t: T.only + .5, kind: 'fall', len: 1.2, gain: .4 }, { t: T.only + 1.2, kind: 'boom', gain: .5 }); many(c, 90, T.refill, T.refillEnd, 'tick', .34, .8, 1.6);
    c.push({ t: T.refillEnd + .1, kind: 'till', gain: 1 }, { t: T.refillEnd - .1, kind: 'thud', gain: .6 }, { t: T.back - .2, kind: 'whoosh', len: 1.4, gain: .6 }, { t: T.back + .6, kind: 'crowd', len: 7, gain: .35 }, { t: 41.2, kind: 'ding', gain: .5 });
    return c;
  },
  music: { root: 43, mood: 'play', bpm: 104, swell: [[0, .8], [4, .6], [11, .9], [14.4, .3], [19.5, .7], [26, 1], [27.4, .2], [30.4, .7], [34, 1], [36, .6], [45, .8]] },
  stills: [.3, 3, 6, 9.6, 12.4, 14, 17, 19.3, 23, 26, 28.6, 32.5, 34.6, 38, 43],
  thumbs: [
    { id: 'line', t: 9.8, text: ['7,260 paid', 'room for 400'], why: 'The whole mismatch in one picture. Use this one first.' },
    { id: 'price', t: 34.7, text: ['$15 or', '$272?'], why: 'Two prices for one thing. People want to know why.' },
    { id: 'empty', t: 18.6, text: ['Everyone', 'paid'], why: 'Eighteen nearly empty rooms.' },
  ],
  sources: ['docs/facts/SHOP_MATH_FACTS.md'],
};
