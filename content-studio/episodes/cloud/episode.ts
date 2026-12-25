import type { Cue, Episode } from '../../src/studio/episode.ts';

export const T = { slip: 3.9, out: 6.5, squeeze: 11.0, cube: 13.2, micro: 15.2, rise: 21.9, air: 26.0, airEnd: 29.6, film: 32.4, storm: 37.4, home: 43.0, end: 48.5 };
export const episode: Episode = {
  id: 'cloud', channel: 'thousandfold', title: 'What a cloud weighs', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 3.4, say: 'One cloud’s water droplets can outweigh two hundred and fifty cars.', show: 'One cloud’s water droplets can outweigh 250 cars.' },
    { at: 3.9, to: 6.2, say: 'So why doesn’t it fall on you?' },
    { at: 6.8, to: 10.6, say: 'One this size holds more than a million pounds of droplets.', show: 'One this size holds more than 1 million pounds of droplets.' },
    { at: 11.0, to: 14.8, say: 'Squeeze it all out, and you get a cube, twenty-six feet tall.', show: 'Squeeze it all out, and you get a cube, 26 feet tall.' },
    { at: 15.3, to: 18.5, say: 'But up there, it’s broken into droplets, thinner than a hair.' },
    { at: 18.8, to: 21.7, say: 'They fall less than half an inch a second.' },
    { at: 22.0, to: 25.7, say: 'And the air around them can rise hundreds of times faster.' },
    { at: 26.0, to: 27.9, say: 'Here’s the strange part.' },
    { at: 28.1, to: 32.0, say: 'The air in this cloud weighs two thousand times more than the droplets.', show: 'The air in this cloud weighs 2,000 times more than the droplets.' },
    { at: 32.5, to: 37.4, say: 'Rain out the entire cloud, and the ground gets a film thinner than a credit card.' },
    { at: 37.6, to: 39.2, say: 'And a thunderstorm?' },
    { at: 39.5, to: 42.6, say: 'A big one can hold two thousand of these.', show: 'A big one can hold 2,000 of these.' },
    { at: 43.3, to: 46.4, say: 'So, what’s hanging over you right now?' },
  ],
  beats: [
    { t0: 0, t1: 6.5, name: 'Hook', picture: 'A street, someone looking up, and 250 cars hanging in the shape of a cloud. They drop a little, and stop.' },
    { t0: 6.5, t1: 11, name: 'The real one', picture: 'The camera flies back and up until the cars are a speck beside a cloud a kilometre wide.' },
    { t0: 11, t1: 15.2, name: 'Squeezed', picture: 'The whole cloud pours down into one cube of water on the street.' },
    { t0: 15.2, t1: 26, name: 'Droplets', picture: 'Inside the cloud. Beads of water sink slowly, then a rising wind carries them up.' },
    { t0: 26, t1: 32.4, name: 'The air', picture: 'One blue block of water. Then two thousand pale blocks of air pile up around it.' },
    { t0: 32.4, t1: 37.4, name: 'Rained out', picture: 'A bank card on wet asphalt. The water is thinner than the card.' },
    { t0: 37.4, t1: 43, name: 'The storm', picture: 'The cloud drifts past a thundercloud that fills the frame.' },
    { t0: 43, t1: 48.5, name: 'Look up', picture: 'Back on the street. The cloud overhead turns back into cars.' },
  ],
  openings: [
    { id: 'fall', name: 'It should fall', hook: 'This cloud holds a million pounds of water droplets.', until: 6.5, why: 'The cloud drops towards the street, stops, and floats back up. For viewers who like a plain question.', lines: [{ at: .1, to: 2.9, say: 'This cloud holds a million pounds of water droplets.', show: 'This cloud holds 1 million pounds of water droplets.' }, { at: 3.3, to: 6.0, say: 'So why is it still up there?' }] },
  ],
  cues(v) {
    const c: Cue[] = v === 'main' ? [{ t: 0, kind: 'boom', gain: .5 }, { t: .3, kind: 'wind', len: 6, gain: .4 }, { t: T.slip, kind: 'fall', len: .5, gain: .7 }, { t: T.slip + .45, kind: 'thud', gain: .9 }, { t: T.slip + .5, kind: 'rustle', gain: .5, len: 1 }] : [{ t: 0, kind: 'wind', len: 7, gain: .5 }, { t: 0, kind: 'fall', len: 1.1, gain: .7 }, { t: 1.12, kind: 'boom', gain: .9 }, { t: 3.2, kind: 'whoosh', gain: .8 }];
    c.push({ t: T.out, kind: 'whoosh', len: 2, gain: .7 }, { t: T.out + 1.4, kind: 'wind', len: 3.5, gain: .5 }, { t: T.squeeze, kind: 'suck', len: 1.4, gain: .8 }, { t: T.cube - .2, kind: 'boom', gain: .9 }, { t: T.cube, kind: 'drop', gain: .9 }, { t: T.micro - .2, kind: 'whoosh', gain: .6 }, { t: T.micro, kind: 'shimmer', len: 5, gain: .4 }, { t: 18.9, kind: 'drop', gain: .5, pitch: 1.4 }, { t: 19.7, kind: 'drop', gain: .4, pitch: 1.7 }, { t: T.rise, kind: 'wind', len: 4.6, gain: .9 }, { t: T.air, kind: 'drop', gain: .6 }, { t: T.airEnd + .1, kind: 'thud', gain: .7 }, { t: T.film - .2, kind: 'whoosh', gain: .5 }, { t: T.film + .1, kind: 'rustle', len: 3, gain: .35 }, { t: T.storm - .2, kind: 'whoosh', len: 1.6, gain: .7 }, { t: T.storm + 2.1, kind: 'boom', gain: 1, pitch: .6 }, { t: T.storm + 2.4, kind: 'boom', gain: .7, pitch: .5 }, { t: T.home - .2, kind: 'whoosh', gain: .5 }, { t: T.home + 2.9, kind: 'pop', gain: .6 }, { t: T.home, kind: 'wind', len: 5, gain: .35 });
    for (let i = 0; i < 70; i++) { const k = i / 69; c.push({ t: T.air + 1.6 + (T.airEnd - T.air - 1.6) * Math.pow(k, .7), kind: 'tick', gain: .24, pitch: .7 + .5 * k, pan: Math.sin(i * 7) * .6 }); } return c;
  },
  music: { root: 40, mood: 'vast', bpm: 72, swell: [[0, .8], [6, .5], [10, .8], [13, .9], [15, .35], [25, .7], [29.6, 1], [32, .4], [37, .8], [40, 1], [43, .6], [48.5, .8]] },
  stills: [.5, 3, 5, 7.4, 9.8, 12, 14.4, 17, 20, 23.5, 26.8, 28.6, 31, 34.5, 39.6, 41.8, 45, 48],
  thumbs: [
    { id: 'cars', t: 2.2, text: ['250 cars', 'overhead'], why: 'Cars where a cloud should be. Nothing explains it, so people open it. Use this one first.' },
    { id: 'cube', t: 14.4, text: ['1 cloud', 'squeezed'], why: 'An impossible object on an ordinary street.' },
    { id: 'cloud', t: 9.6, text: ['1 million', 'pounds'], why: 'The plain fact over the real cloud.' },
  ],
  sources: ['docs/facts/THOUSANDFOLD_FACTS.md'],
};
