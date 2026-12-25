import type { Cue, Episode } from '../../src/studio/episode.ts';

export const T = { dish: 6.2, send: 8.6, moon: 9.9, warp: 10.6, mars: 12.0, jup: 14.0, sat: 16.6, nep: 19.6, dark: 21.0, home: 24.6, homeEnd: 31.4, near: 31.4, hit: 33.8, reply: 36.0, far: 42.0, star: 48.6, back: 51.4, end: 57 };
export const episode: Episode = {
  id: 'voyager', channel: 'thousandfold', title: 'Say hello to Voyager', duration: T.end, fps: 30,
  lines: [
    { at: .1, to: 2.8, say: 'This spacecraft takes two days to answer hello.' },
    { at: 3.2, to: 5.4, say: 'Even at the speed of light.' },
    { at: 6.25, to: 8.9, say: 'So send one, at eight in the morning.', show: 'So send one, at 8 in the morning.' },
    { at: 9.2, to: 10.9, say: 'That was the Moon.' },
    { at: 11.4, to: 13.2, say: 'Mars, in four minutes.', show: 'Mars, in 4 minutes.' },
    { at: 13.8, to: 16.1, say: 'Jupiter, in thirty-five.', show: 'Jupiter, in 35.' },
    { at: 17.6, to: 20.6, say: 'And by lunchtime, you’ve passed the last planet.' },
    { at: 21.4, to: 24.2, say: 'After that, there’s nothing. For twenty hours.', show: 'After that, there’s nothing. For 20 hours.' },
    { at: 24.8, to: 27.6, say: 'You have dinner. You go to bed.' },
    { at: 28.2, to: 31.0, say: 'It’s still flying.' },
    { at: 31.6, to: 34.4, say: 'It lands at eight the next morning.', show: 'It lands at 8 the next morning.' },
    { at: 35.2, to: 38.4, say: 'Then Voyager answers, with about the power of a fridge light.' },
    { at: 38.7, to: 41.0, say: 'And you wait another day.' },
    { at: 41.8, to: 45.0, say: 'Nothing we’ve built has ever gone further.' },
    { at: 45.6, to: 50.6, say: 'But the nearest star beyond the Sun is more than fifteen hundred times further still.', show: 'But the nearest star beyond the Sun is more than 1,500 times further still.' },
    { at: 51.6, to: 55.4, say: 'So, if you only got one word, what would you send?' },
  ],
  beats: [
    { t0: 0, t1: 6.2, name: 'Hook', picture: 'Voyager 1 turns slowly out of the dark, very close.' },
    { t0: 6.2, t1: 10.6, name: 'Send', picture: 'A big dish at sunrise. A bead of light leaves it and passes the Moon in real time.' },
    { t0: 10.6, t1: 21, name: 'Planets', picture: 'Riding behind the light. Mars, Jupiter, Saturn, Neptune. A clock runs in the corner.' },
    { t0: 21, t1: 24.6, name: 'Nothing', picture: 'Only stars. The Sun is a dot behind.' },
    { t0: 24.6, t1: 31.4, name: 'A day at home', picture: 'One house. Noon, sunset, night, sunrise, in seven seconds.' },
    { t0: 31.4, t1: 42, name: 'It lands', picture: 'The light meets the dish of Voyager. A much fainter one leaves.' },
    { t0: 42, t1: 51.4, name: 'The next star', picture: 'The whole journey becomes a short bright line, then a dot, on a line to the nearest star.' },
    { t0: 51.4, t1: 57, name: 'One word', picture: 'Voyager again, turning away into the dark.' },
  ],
  openings: [
    { id: 'morning', name: 'Still flying', hook: 'The hello you send this morning lands tomorrow.', until: 6.2, why: 'Starts with something ordinary, for people who skip space videos.', lines: [{ at: .1, to: 2.9, say: 'Say hello now, and it lands this time tomorrow.' }, { at: 3.2, to: 5.8, say: 'At the speed of light. Without stopping.' }] },
  ],
  cues(v) {
    const c: Cue[] = v === 'main' ? [{ t: 0, kind: 'boom', gain: .6 }, { t: .2, kind: 'shimmer', len: 5, gain: .3 }] : [{ t: 0, kind: 'wind', len: 5, gain: .3 }, { t: .35, kind: 'ding', gain: .9, pitch: 1.3 }, { t: .35, kind: 'whoosh', gain: .7 }];
    c.push({ t: T.dish, kind: 'wind', len: 2.4, gain: .3 }, { t: T.send, kind: 'ding', gain: .9, pitch: 1.3 }, { t: T.send, kind: 'whoosh', gain: .7 }, { t: T.moon - .25, kind: 'whoosh', gain: .7 }, { t: T.warp, kind: 'whoosh', len: 1.8, gain: .6 }, { t: T.mars - .1, kind: 'whoosh', gain: .6, pitch: .9 }, { t: T.jup - .1, kind: 'whoosh', gain: .9, pitch: .6, len: 1.6 }, { t: T.sat - .1, kind: 'whoosh', gain: .8, pitch: .7, len: 1.5 }, { t: T.nep - .1, kind: 'whoosh', gain: .7, pitch: .75, len: 1.4 }, { t: T.dark, kind: 'suck', len: 1.2, gain: .5 }, { t: T.home, kind: 'wind', len: 6.6, gain: .3 }, { t: 25.0, kind: 'crowd', len: 2, gain: .1 }, { t: T.hit, kind: 'ding', gain: 1, pitch: 1.3 }, { t: T.hit, kind: 'boom', gain: .5 }, { t: T.reply, kind: 'drop', gain: .5, pitch: 1.6 }, { t: T.reply + .2, kind: 'shimmer', len: 3, gain: .2 }, { t: T.far, kind: 'whoosh', len: 2, gain: .6 }, ...Array.from({ length: 34 }, (_, i) => ({ t: T.far + 2 + 4 * (i / 34), kind: 'tick' as const, gain: .22 + .2 * i / 34, pitch: .7 + .8 * i / 34 })), { t: T.star - 1.6, kind: 'riser', len: 1.5, gain: .35 }, { t: T.star, kind: 'boom', gain: .8 }, { t: T.star, kind: 'shimmer', len: 3, gain: .4 }, { t: T.back - .1, kind: 'whoosh', gain: .4 }); return c;
  },
  music: { root: 38, mood: 'vast', bpm: 66, swell: [[0, .8], [6, .5], [9, .9], [20, 1], [22, .15], [25, .35], [31, .7], [34, 1], [38, .4], [45, .9], [49, 1], [52, .5], [57, .7]] },
  stills: [.5, 4, 7.6, 9.7, 12, 14.1, 16.7, 19.7, 23, 25.5, 28, 30.8, 33.6, 37, 43.5, 47, 50, 54],
  thumbs: [
    { id: 'craft', t: 2.6, text: ['Say hello.', 'Wait 2 days'], why: 'The most recognisable spacecraft there is, very large. Use this one first.' },
    { id: 'jupiter', t: 14.05, text: ['35 minutes', 'to Jupiter'], why: 'The best-looking planet, with a number nobody expects.' },
    { id: 'night', t: 28.6, text: ['Still', 'flying'], why: 'A quiet house under stars. Different from every other space thumbnail.' },
  ],
  sources: ['docs/facts/THOUSANDFOLD_FACTS.md'],
};
