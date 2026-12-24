import * as THREE from 'three';
import { BRAND } from '../../src/studio/brand.ts';
import type { Hud } from '../../src/studio/hud.ts';
import { canvasTexture } from '../../src/studio/kit.ts';
import { eye, follow, go, prog, spring, sway, type Move } from '../../src/studio/motion.ts';
import type { Shoot } from '../../src/studio/scene.ts';
import type { Stage } from '../../src/studio/stage.ts';
import { episode, T } from './episode.ts';
import { LEFT, PRICE } from './facts.ts';

/** Build the world once. Then `pose` moves it and `overlay` draws the flat graphics. Both depend only on t. */
export default function make(stage: Stage): Shoot {
  const { scene } = stage, B = BRAND[episode.channel];
  // What shiny things reflect: a soft room with one big lamp.
  scene.environment = stage.environment(s => {
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.MeshBasicMaterial({ color: '#b8c8d0', side: THREE.BackSide })));
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8, 7) })); lamp.position.set(-6, 12, 8); lamp.lookAt(0, 0, 0); s.add(lamp);
  }, .02);
  scene.background = new THREE.Color('#1c4a3a');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#1c4a3a', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const label = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#f3e6c4'; c.fillRect(0, 0, w, h); c.fillStyle = '#17392c'; c.font = `800 120px ${B.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`$${PRICE}`, w / 2, h / 2); });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: label, roughness: .7 })); box.castShadow = box.receiveShadow = true; scene.add(box);
  const moves: Move[] = [
    { t: 0, shot: { x: 0, y: .5, z: 0, d: 6, az: .5, el: .25 }, drift: { az: -.05 } },
    { t: T.cost, in: 1.6, shot: { x: 0, y: .4, z: 0, d: 10, az: .1, el: .3 }, drift: { az: -.03 } },
  ];
  return {
    samples: 8,
    pose(t) {
      const s = follow(moves, t), [x, y, z] = eye(s), [a, b] = sway(t, .003);
      stage.aim(x + a * s.d, y + b * s.d, z, s.x, s.y, s.z, 26); stage.cam.near = s.d * .1; stage.cam.far = s.d + 80;
      stage.lens.focus = s.d; stage.lens.aperture = .03; stage.focusArea = { x: 0, y: .5, z: 0, r: 4 };
      stage.sun = { az: -.7, el: .8, color: '#ffe9cf', power: 3.6, size: .08 }; stage.dome = { color: '#cfe6dc', power: .8, env: .7 };
      const k = prog(t, 0, T.drop); box.position.y = .5 + 4 * (1 - k * k); box.rotation.y = .5 + (1 - go(t, 0, T.drop + .4)) * 2;
    },
    overlay(h: Hud, t) {
      const k = spring(t, T.cost, .5), before = t < T.cost;
      h.text(before ? `$${PRICE}` : `$${LEFT}`, 540, 440, { font: B.font, weight: 800, size: 230 * (before ? 1 : .85 + .15 * k), align: 'center', color: before ? '#fff' : B.accent, shadow: .4, stretch: 'condensed' });
    },
  };
}
