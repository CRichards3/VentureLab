import type { Cue, Episode } from '../../src/studio/episode.ts';
export const T = { dive: 7.7, mil: 9.7, pack: 12.7, bil: 15.7, bilEnd: 18.4, tri: 21.4, triFill: 22.6, triEnd: 25.6, pitch: 28.0, flood: 33.0, chin: 35.3, reveal: 37.0, stack: 39.0, burj: 41.6, up: 44.2, space: 45.7, rewind: 50.3, bc: 55.6, now: 58.2, end: 64 };
export const episode: Episode = {
  id: 'trillion', channel: 'thousandfold', title: 'A million dollars a day, for 80 years', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 3.9, say: 'If you spent a million dollars every single day for eighty years,', show: 'If you spent $1 million every single day for 80 years,' },
    { at: 4.0, to: 7.5, say: 'you’d still have ninety-seven percent of a trillion dollars left.', show: 'you’d still have 97% of $1 trillion left.' },
    { at: 8.1, to: 9.7, say: 'Here’s what that looks like.' },
    { at: 10.1, to: 12.3, say: 'This is one million, in hundreds.' },
    { at: 12.7, to: 15.2, say: 'Twenty-two pounds. It fits in a backpack.', show: '22 pounds. It fits in a backpack.' },
    { at: 15.8, to: 18.0, say: 'A billion is a thousand of those.' },
    { at: 18.6, to: 21.0, say: 'Taller than a basketball hoop.' },
    { at: 21.6, to: 24.0, say: 'And a trillion is a thousand of those.' },
    { at: 25.3, to: 27.6, say: 'A hundred and eight feet of cash.', show: '108 feet of cash.' },
    { at: 28.1, to: 32.1, say: 'Spread a billion over a soccer field, and it’s as thick as a penny.' },
    { at: 32.8, to: 34.4, say: 'Now spread the trillion.' },
    { at: 35.3, to: 37.1, say: 'It comes up to your chin.' },
    { at: 39.1, to: 41.5, say: 'Or stack it, one bill on another.' },
    { at: 41.8, to: 44.2, say: 'A billion passes the tallest building on Earth.' },
    { at: 45.6, to: 49.0, say: 'A trillion passes the space station. And keeps going.' },
    { at: 50.4, to: 53.7, say: 'To finish spending it today, at a million a day,', show: 'To finish spending it today, at $1 million a day,' },
    { at: 53.8, to: 57.3, say: 'you’d have had to start in seven hundred and twelve BC.', show: 'you’d have had to start in 712 BC.' },
    { at: 58.4, to: 63.2, say: 'In fiscal twenty twenty-six, the US government paid more than a trillion in net interest.', show: 'In fiscal 2026, the US government paid more than $1 trillion in net interest.' },
  ],
  beats: [
    { t0: 0, t1: 7.7, name: 'Eighty years', picture: 'The sun wheels over a growing city. A tower of cash loses less than one layer.' },
    { t0: 7.7, t1: 15.7, name: 'One million', picture: 'One unbroken dive from the skyline to a park bench: the million, a coffee, a backpack.' },
    { t0: 15.7, t1: 21.4, name: 'One billion', picture: 'A thousand copies stream off the bench and build a block taller than a basketball hoop.' },
    { t0: 21.4, t1: 28.0, name: 'One trillion', picture: 'Pull back. A thousand of those blocks rain into a tower over the street.' },
    { t0: 28.0, t1: 39.0, name: 'The pitch', picture: 'A penny beside the edge of a billion. Then the sheet rises to a person’s chin, across a whole stadium.' },
    { t0: 39.0, t1: 50.3, name: 'The stack', picture: 'One pile passes the tallest building, the clouds and the space station.' },
    { t0: 50.3, t1: 58.2, name: '712 BC', picture: 'The city runs backwards into an empty meadow.' },
    { t0: 58.2, t1: 64, name: 'Every year', picture: 'The city snaps back around the full tower. The last frame matches the first.' },
  ],
  openings: [
    { id: 'chin', name: 'Up to your chin', hook: 'This soccer field is under a trillion dollars.', until: 7.7, why: 'A strange place shown at human height. Best for viewers who skip talking numbers.', lines: [{ at: .1, to: 2.6, say: 'This soccer field is under a trillion dollars.', show: 'This soccer field is under $1 trillion.' }, { at: 3.0, to: 4.5, say: 'It’s up to your chin.' }, { at: 4.8, to: 7.5, say: 'Spend a million a day, and you’d never finish.', show: 'Spend $1 million a day, and you’d never finish.' }] },
    { id: 'space', name: 'Past the space station', hook: 'Stack a trillion dollars, and it passes the space station.', until: 7.7, why: 'The biggest single picture in the film, first.', lines: [{ at: .1, to: 3.3, say: 'Stack a trillion dollars, and it passes the space station.', show: 'Stack $1 trillion, and it passes the space station.' }, { at: 3.7, to: 7.4, say: 'Spend a million a day, and it lasts two thousand seven hundred years.', show: 'Spend $1 million a day, and it lasts 2,700 years.' }] },
  ],
  cues(v) {
    const c: Cue[] = [], many = (n: number, a: number, b: number, kind: string, gain: number, p0: number, p1: number, pow = 1) => { for (let i = 0; i < n; i++) { const k = i / (n - 1); c.push({ t: a + (b - a) * Math.pow(k, pow), kind, gain, pitch: p0 + (p1 - p0) * k, pan: Math.sin(i * 2.4) * .6 }); } };
    if (v === 'main') { c.push({ t: 0, kind: 'boom', gain: .8 }, { t: 0, kind: 'wind', len: 7.8, gain: .35 }); many(29, .5, 6.1, 'cup', .4, .7, .95); for (let i = 0; i < 9; i++) c.push({ t: .7 + i * .62, kind: 'thud', gain: .28, pitch: .8 + (i % 3) * .15, pan: (i % 2) - .5 }); c.push({ t: 6.2, kind: 'boom', gain: .9 }); }
    if (v === 'chin') c.push({ t: 0, kind: 'boom', gain: .5 }, { t: 0, kind: 'rustle', len: 2.4, gain: .7 }, { t: 2.35, kind: 'thud', gain: .8 }, { t: 0, kind: 'wind', len: 7.7, gain: .4 }, { t: 3.2, kind: 'drop', gain: .6 }, { t: 4.9, kind: 'whoosh', gain: .5, len: 1.4 });
    if (v === 'space') c.push({ t: 0, kind: 'boom', gain: .8 }, { t: .1, kind: 'riser', len: 3.2, gain: .6 }, { t: 3.3, kind: 'boom', gain: .9 }, { t: 3.3, kind: 'shimmer', gain: .6, len: 3.5 });
    c.push({ t: T.dive - .1, kind: 'whoosh', len: 1.9, gain: 1, pitch: .7 }, { t: T.mil, kind: 'thud', gain: .5 }, { t: T.pack, kind: 'rustle', gain: .7, len: .9 }, { t: T.pack + .8, kind: 'thud', gain: .5, pitch: .8 });
    many(90, T.bil + .3, T.bilEnd, 'cup', .26, .8, 1.5, .8); c.push({ t: T.bilEnd + .05, kind: 'thud', gain: .9 }, { t: T.tri - .1, kind: 'whoosh', len: 1.8, gain: .8, pitch: .6 }); many(70, T.triFill, T.triEnd, 'thud', .30, .7, 1.25, .75); c.push({ t: T.triEnd + .1, kind: 'boom', gain: 1.1 });
    c.push({ t: T.pitch - .1, kind: 'whoosh', gain: .5 }, { t: T.pitch + 1.7, kind: 'ding', gain: .35, pitch: 1.3 }, { t: T.flood - .1, kind: 'riser', len: 2.5, gain: .8 }, { t: T.chin + .1, kind: 'boom', gain: .9 }, { t: T.reveal, kind: 'whoosh', len: 2, gain: .6, pitch: .6 }, { t: T.stack - .1, kind: 'whoosh', gain: .5 }); many(40, T.stack + .4, T.burj + 1.6, 'tick', .3, .7, 1.6); c.push({ t: T.up - .2, kind: 'riser', len: 1.6, gain: .9 }, { t: T.up, kind: 'wind', len: 2, gain: .7, pitch: 1.4 }, { t: T.space, kind: 'boom', gain: 1 }, { t: T.space, kind: 'shimmer', len: 4.2, gain: .9 }, { t: 48.9, kind: 'ding', gain: .4 });
    c.push({ t: T.rewind - .2, kind: 'suck', len: .5, gain: .7 }, { t: T.rewind + .2, kind: 'clock', len: 5, gain: .55 }, { t: T.rewind + .2, kind: 'wind', len: 7.6, gain: .55 }, { t: T.bc, kind: 'boom', gain: .7 }, { t: T.now - .5, kind: 'suck', len: .5, gain: .8 }); for (let i = 0; i < 12; i++) c.push({ t: T.now + .05 + i * .07, kind: 'thud', gain: .5, pitch: .7 + .05 * i, pan: Math.sin(i * 2) * .7 }); for (let i = 0; i < 70; i++) c.push({ t: T.now + 1 + 3.1 * i / 69, kind: 'tick', gain: .3, pitch: 1.4 - .6 * i / 69, pan: Math.sin(i * 2.3) * .7 }); c.push({ t: T.now + 1, kind: 'suck', len: 3.2, gain: .5 }, { t: T.now + 4.6, kind: 'boom', gain: .8 }); return c;
  },
  music: { root: 41, mood: 'vast', bpm: 72, swell: [[0, .8], [7.7, .6], [21, .7], [26, 1], [28.2, .5], [33, .8], [38, 1], [45.6, .7], [46, 1.2], [50, 1], [55.6, .6], [58.2, 1.1], [64, .9]] },
  stills: [.8, 3, 6.5, 8.6, 11, 14, 16.8, 19.5, 23.6, 26.6, 29.6, 31.5, 34.5, 36.3, 38.3, 41, 43.4, 44.9, 46.6, 49, 51.5, 53.5, 56.5, 58.8, 62],
  thumbs: [
    { id: 'space', t: 49.4, text: ['$1 trillion', 'stacked up'], why: 'Nothing else in a feed looks like a gold line leaving Earth. Use this one first.' },
    { id: 'tower', t: 6.4, text: ['80 years', '97% left'], why: 'States the paradox in four words.' },
    { id: 'chin', t: 36.2, text: ['$1 trillion', 'this deep'], why: 'A person for scale, so the size is felt at once.' },
  ],
  sources: ['docs/facts/THOUSANDFOLD_FACTS.md', '../channels/PILOT_FACTS.md'],
};
