import type { Cue, Episode } from '../../src/studio/episode.ts';
import { LEFT, PRICE } from './facts.ts';

/** Every key moment, in seconds. The scene, the sound and the script all read these, so moving one moves everything. */
export const T = { drop: .6, cost: 3.2, end: 8 };

export const episode: Episode = {
  id: '__ID__', channel: '__CHANNEL__' as Episode['channel'], title: 'Working title', duration: T.end, fps: 30,
  // `say` is what the narrator reads. `show` is the caption, when it should look different. Keep under 3.5 words a second.
  lines: [
    { at: .1, to: 2.9, say: 'Say something surprising in the first two seconds.' },
    { at: 3.2, to: 5.4, say: 'It costs ten dollars. Four are left.', show: `It costs $${PRICE}. $${LEFT} is left.` },
    { at: 5.6, to: 7.8, say: 'End on something people want to answer.' },
  ],
  beats: [
    { t0: 0, t1: 3.2, name: 'Hook', picture: 'The object falls into frame and lands.' },
    { t0: 3.2, t1: 8, name: 'Turn', picture: 'The camera pulls back to show how many it takes.' },
  ],
  openings: [],
  cues() { const c: Cue[] = [{ t: T.drop, kind: 'cup', gain: 1 }, { t: T.cost, kind: 'ding', gain: .6 }]; return c; },
  music: { root: 45, mood: 'warm', bpm: 96, swell: [[0, .6], [8, .7]] },
  stills: [.3, 1.5, 4, 7],
  thumbs: [ // three, each a different idea. At most 13 letters a line
    { id: 'object', t: 1.5, text: ['Two words', 'max'], why: 'Replace me.' },
    { id: 'turn', t: 4.5, text: ['Another', 'idea'], why: 'Replace me.' },
    { id: 'question', t: 7, text: ['Ask one', 'thing?'], why: 'Replace me.' },
  ],
  sources: [],
};
