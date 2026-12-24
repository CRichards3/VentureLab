// Writes fixtures/*.json: the sample facts, run through the same storyboard builder the app uses, then trimmed by hand.
import { writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';
const { module: sb } = await runnerImport('./src/engine/storyboard.ts');
const { module: tl } = await runnerImport('./src/engine/timeline.ts');
const img = (n) => `../src/assets/${n}.webp`;
const photo = (id, name, file, role, o = {}) => ({ id, name, src: img(file), role, cutout: role !== 'detail' && role !== 'scene', focal: { x: 0.5, y: 0.5 }, ...o });
const F = (id, kind, label, value, source, condition) => ({ id, kind, label, value, ...(source ? { source } : {}), ...(condition ? { condition } : {}) });
const SHEET = 'Sample spec sheet (fictional product)';

const ostrel = {
  version: 1, id: 'ostrel-flask', fictional: true, product: { brand: 'Ostrel', name: 'Flask 750', description: 'Double-wall steel flask with a loop lid.' },
  facts: [
    F('loop', 'feature', 'Carry loop', 'Hook a finger through it and go', SHEET), F('cold', 'measure', 'Keeps drinks cold', '24 hours', 'Sample test note, fictional', 'Filled at 4 °C, room at 21 °C'), F('vol', 'measure', 'Holds', '750 ml', SHEET), F('mass', 'measure', 'Weighs, empty', '365 g', SHEET),
    F('steel', 'material', 'Wall', 'Two layers of steel', SHEET), F('coat', 'material', 'Finish', 'Powder coat with grip', SHEET), F('dims', 'dimension', 'Size', '275 × 78 mm', SHEET), F('cols', 'variants', 'Colours', 'Rust, Pine, Chalk', SHEET),
    F('b1', 'inbox', 'In the box', 'Loop-lid flask', SHEET), F('b2', 'inbox', 'In the box', 'Cleaning brush', SHEET), F('b3', 'inbox', 'In the box', 'Two spare gaskets', SHEET), F('price', 'price', 'Price', '$38', 'Sample price'), F('ret', 'offer', 'Returns', 'Free returns for 60 days', 'Sample policy'),
  ],
  photos: [
    photo('rust', 'Rust', 'ostrel-rust', 'hero', { factId: 'b1', pins: { loop: { x: 0.5, y: 0.045 }, vol: { x: 0.42, y: 0.42 }, mass: { x: 0.5, y: 0.93 }, coat: { x: 0.5, y: 0.72 }, steel: { x: 0.5, y: 0.2 } } }), photo('pine', 'Pine', 'ostrel-pine', 'variant'), photo('chalk', 'Chalk', 'ostrel-chalk', 'variant'),
    photo('grain', 'Coating close-up', 'ostrel-grain', 'detail', { factId: 'coat', focal: { x: 0.45, y: 0.6 } }), photo('neck', 'Lid close-up', 'ostrel-macro', 'detail', { factId: 'loop', focal: { x: 0.5, y: 0.45 } }), photo('brush', 'Brush', 'ostrel-brush', 'inbox', { factId: 'b2' }), photo('gaskets', 'Gaskets', 'ostrel-gaskets', 'inbox', { factId: 'b3' }), photo('open', 'Lid off', 'ostrel-open', 'inbox'),
  ],
  brand: { ground: '#123a30', ink: '#fff6e9', accent: '#ffc02e', font: 'sofia' }, style: 'poster', scenes: [],
};
const pellam = {
  version: 1, id: 'pellam-lamp', fictional: true, product: { brand: 'Pellam', name: 'Task Lamp', description: 'Counterbalanced desk lamp with one dial.' },
  facts: [
    F('feat', 'feature', 'What it does', 'Light where your hands are', SHEET), F('lm', 'measure', 'Light output', '900 lumens', 'Sample photometric report, fictional', 'At full brightness, 4000 K'), F('cct', 'measure', 'Warm to cool', '2700–5000 K', SHEET), F('bal', 'material', 'Counterweight', 'Solid brass', SHEET), F('dial', 'feature', 'Controls', 'One dial. No app.', SHEET), F('base', 'measure', 'Steel base', '1.9 kg', SHEET),
    F('dims', 'dimension', 'Size', '445 × 440 mm', SHEET), F('cols', 'variants', 'Colours', 'Chalk, Graphite, Ochre', SHEET), F('b1', 'inbox', 'In the box', 'The lamp', SHEET), F('b2', 'inbox', 'In the box', '2 m USB-C cable', SHEET), F('b3', 'inbox', 'In the box', '30 W wall adapter', SHEET), F('price', 'price', 'Price', '$129', 'Sample price'), F('war', 'offer', 'Warranty', '3-year warranty', 'Sample policy'),
  ],
  photos: [
    photo('chalk', 'Chalk', 'pellam-chalk', 'hero', { factId: 'b1', pins: { cct: { x: 0.17, y: 0.1 }, bal: { x: 0.94, y: 0.485 }, dial: { x: 0.68, y: 0.925 }, base: { x: 0.68, y: 0.95 } } }), photo('on', 'Chalk, switched on', 'pellam-on', 'scene', { cutout: true, altOf: 'chalk' }), photo('graphite', 'Graphite', 'pellam-graphite', 'variant'), photo('ochre', 'Ochre', 'pellam-ochre', 'variant'),
    photo('desk', 'On a desk at night', 'pellam-desk', 'detail', { factId: 'feat', focal: { x: 0.5, y: 0.5 } }), photo('head', 'Shade close-up', 'pellam-head', 'detail', { factId: 'cct' }), photo('joint', 'Joint close-up', 'pellam-joint', 'detail', { factId: 'bal' }), photo('dialp', 'Dial close-up', 'pellam-dial', 'detail', { factId: 'dial' }), photo('cable', 'Cable', 'pellam-cable', 'inbox', { factId: 'b2' }), photo('adapter', 'Adapter', 'pellam-adapter', 'inbox', { factId: 'b3' }),
  ],
  brand: { ground: '#1d2a30', ink: '#f6f4ef', accent: '#f3b557', font: 'outfit' }, style: 'set', scenes: [],
};
const karsk = {
  version: 1, id: 'karsk-pack', fictional: true, product: { brand: 'Karsk', name: 'Roll 22', description: 'Roll-top day pack.' },
  facts: [
    F('roll', 'feature', 'Closure', 'Roll it down when you pack light', SHEET), F('vol', 'measure', 'Volume', '22 litres', 'Sample fill test, fictional', 'Measured rolled three times'), F('mass', 'measure', 'Weight', '780 g', SHEET), F('shell', 'material', 'Shell', '420D ripstop nylon', SHEET), F('pocket', 'feature', 'Front pocket', 'Stretches over a wet jacket', SHEET), F('side', 'feature', 'Side buckles', 'Cinch the load flat', SHEET),
    F('dims', 'dimension', 'Size', '450 × 290 × 170 mm', SHEET), F('cols', 'variants', 'Colours', 'Ochre, Moss, Ink', SHEET), F('price', 'price', 'Price', '$145', 'Sample price'), F('rep', 'offer', 'Repairs', 'Free repairs for 5 years', 'Sample policy'),
  ],
  photos: [
    photo('ochre', 'Ochre', 'karsk-ochre', 'hero', { pins: { roll: { x: 0.5, y: 0.075 }, shell: { x: 0.36, y: 0.3 }, pocket: { x: 0.62, y: 0.68 }, side: { x: 0.06, y: 0.21 }, mass: { x: 0.1, y: 0.6 } } }), photo('moss', 'Moss', 'karsk-moss', 'variant'), photo('ink', 'Ink', 'karsk-ink', 'variant'),
    photo('weave', 'Pocket close-up', 'karsk-macro', 'detail', { factId: 'shell' }), photo('rollp', 'Roll close-up', 'karsk-roll', 'detail', { factId: 'roll' }),
  ],
  brand: { ground: '#e6e8e6', ink: '#14181b', accent: '#d9480f', font: 'familjen' }, style: 'datum', scenes: [],
};
const pick = (p, order, target, edit = () => {}) => { const all = order.map((t) => sb.makeScene(t, p)).filter(Boolean); all.forEach((s, i) => { s.duration = Math.max(s.type === 'variants' ? 2.3 : 2, tl.readingTime(s) * 0.85); s.transition = i ? { poster: 'shove', datum: 'slats', set: 'dissolve' }[p.style] : 'cut'; }); p.scenes = sb.number(all); edit(Object.fromEntries(p.scenes.map((s) => [s.type, s])), p); p.scenes = tl.fitDurations(p.scenes, target); writeFileSync(`fixtures/${p.id}.json`, JSON.stringify(p, null, 1) + '\n'); console.log(p.id, p.scenes.map((s) => `${s.type} ${s.duration}`).join(' | '), tl.totalDuration(p.scenes)); };
const line = (s, slot, o) => Object.assign(s.lines.find((l) => l.slot === slot), o);
pick(ostrel, ['reveal', 'number', 'callouts', 'variants', 'box', 'offer'], 15.8, (s) => { s.callouts.transition = 'blades'; s.offer.transition = 'blades'; });
pick(pellam, ['reveal', 'callouts', 'number', 'macro', 'variants', 'box', 'offer'], 16.4, (s) => { s.callouts.lines = s.callouts.lines.filter((l) => l.slot !== 'c3'); s.macro.crop = { x: 0.28, y: 0.74, zoom: 1 }; s.macro.lines = [{ id: 'macro-4-head', slot: 'head', text: 'Light where your hands are', factIds: ['feat'] }]; s.reveal.lines = s.reveal.lines.filter((l) => l.slot === 'title').concat({ id: 'reveal-1-sub', slot: 'sub', text: 'Task Lamp', factIds: ['name'] }); });
pick(karsk, ['reveal', 'callouts', 'number', 'macro', 'scale', 'variants', 'offer'], 16.8, (s) => { s.macro.transition = 'wipe'; s.macro.crop = { x: 0.6, y: 0.86, zoom: 1.1 }; s.callouts.duration = 3.6; line(s.callouts, 'c1', { text: 'Cinch the load flat', sub: 'Side buckles', factIds: ['side'] }); });
