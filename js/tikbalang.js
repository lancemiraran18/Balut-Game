import { can, need } from './input.js';
import * as THREE from 'three';
import { face } from './faces.js';
import { BUILD, add, mat, createCreature } from './creatures.js';
import { say, hush, hoof, neigh } from './audio.js';
import { input } from './input.js';

import { sculpt, strands, goldHair } from './sculpt.js';
const rand = (a, b) => a + Math.random() * (b - a);
const ZONE = { x: -120, z: 0, half: 30 }; // the looping stretch of bamboo forest

// To use a .glb later, return its scene here; keep userData.hairs (3 objects).
BUILD.tikbalang = () => {
  const g = new THREE.Group(), S = 0x3a241a, H = 0x0c0806, K = 0x14100c;
  const parts = [[[-0.11, 1.38, 0], [0.11, 1.38, 0], 0.13, 0.13, S], [[0, 1.45, 0], [0, 1.85, 0.02], 0.12, 0.14, S], [[0, 1.95, 0], [0, 2.18, 0.02], 0.19, 0.22, S], [[-0.27, 2.2, 0], [0.27, 2.2, 0], 0.1, 0.1, S],
    [[0, 2.25, 0.02], [0, 2.65, 0.25], 0.13, 0.085, S], [[0, 2.73, 0.25], [0, 2.71, 0.34], 0.115, 0.1, S], [[0, 2.7, 0.36], [0, 2.46, 0.66], 0.085, 0.06, S], [[0, 2.58, 0.32], [0, 2.41, 0.57], 0.055, 0.04, S]];
  for (const s of [-1, 1]) {
    parts.push([[s * 0.035, 2.46, 0.71], [s * 0.035, 2.46, 0.71], 0.018, 0.018, K], [[s * 0.07, 2.82, 0.22], [s * 0.13, 3.06, 0.2], 0.042, 0.008, S],
      [[s * 0.31, 2.2, 0], [s * 0.46, 1.62, -0.02], 0.085, 0.05, S], [[s * 0.46, 1.62, -0.02], [s * 0.44, 1.02, 0.14], 0.055, 0.03, S],
      [[s * 0.14, 1.38, 0], [s * 0.2, 0.9, 0.32], 0.11, 0.06, S], [[s * 0.2, 0.9, 0.32], [s * 0.2, 0.42, -0.1], 0.065, 0.038, S], [[s * 0.2, 0.42, -0.1], [s * 0.2, 0.14, 0.08], 0.038, 0.032, S], [[s * 0.2, 0.11, 0.09], [s * 0.2, 0.04, 0.12], 0.045, 0.07, K]);
    for (const i of [-1, 0, 1]) parts.push([[s * 0.44, 1.02, 0.14], [s * 0.44 + i * 0.05, 0.76, 0.22], 0.022, 0.01, K]);
    add(g, new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd9531e }), s * 0.098, 2.75, 0.34);
  }
  g.add(sculpt('tikbalang', parts, { cell: 0.028, blend: 0.06 }),
    strands(120, [0, 2.84, 0.16], 0.07, 0.65, H, { from: 1.8, to: 4.5, curl: 0.2, width: 0.02 }),
    strands(80, [0, 2.45, 0.02], 0.09, 0.55, H, { from: 2.2, to: 4.1, curl: 0.15, width: 0.02 }),
    strands(70, [0, 1.4, -0.14], 0.03, 1, H, { from: 2.6, to: 3.7, curl: 0.3, width: 0.02 }));
  // three locks, plucked in this order: left and right of the neck (seen from the front), then the back
  g.userData.hairs = [
    [[-0.14, 2.76, 0.18], 0.035, 0.62, { from: 3.6, to: 5.9, curl: 0.12, width: 0.006 }],
    [[0.14, 2.76, 0.18], 0.035, 0.62, { from: 0.4, to: 2.7, curl: 0.12, width: 0.006 }],
    [[0, 2.62, -0.03], 0.095, 0.72, { from: 2.5, to: 3.8, curl: 0.22, width: 0.006 }],
  ].map(([at, radius, length, opts]) => { const lock = goldHair(45, at, radius, length, opts); g.add(lock); return lock; });
  return face(g, /^tikbalang/, [2.43, 0.69, 0.045], [0.098, 2.75, 0.362], S, 'Tikbalang', 14);
};

export function createTikbalang({ scene, body, bag, creatures }) {
  const model = createCreature('tikbalang'); model.visible = false; scene.add(model);
  let state = 'idle', t = 0, beat = 0, shirtOut = false, hold = 0, riding = false;
  function stand(distance, angle = body.rotation.y) {
    const x = body.position.x - Math.sin(angle) * distance, z = body.position.z - Math.cos(angle) * distance;
    model.position.set(x, 0, z); model.rotation.y = Math.atan2(body.position.x - x, body.position.z - z); model.visible = true;
  }
  const vanish = () => { state = 'idle'; model.visible = false; };

  return {
    get riding() { return riding; },
    update(dt, pressed) {
      const p = body.position;
      t += dt;
      // hold to turn the shirt, once per hold
      if (!input.shirt) hold = 0;
      else if (hold >= 0 && (hold += dt) > 1.2) {
        hold = -1; shirtOut = !shirtOut;
        if (shirtOut) say('isko_baligtad', 'Binaligtad ko ang damit ko.', 'You turn your shirt inside out.');
        else say('isko_ayos', 'Inayos ko ang damit ko.', 'You turn your shirt right side out.');
      }
      const tamed = bag.hairs >= 3, away = Math.hypot(p.x - model.position.x, p.z - model.position.z);
      // once tamed it comes when called
      if (tamed && !riding && state !== 'called' && (state !== 'here' || away > 7) && can(pressed, 'whistle', 'Whistle')) {
        state = 'called'; neigh(); stand(30, body.rotation.y + Math.PI + rand(-0.6, 0.6));
      }
      if (state === 'called') {
        const m = model.position, dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), s = Math.min(d, 15 * dt) / (d || 1);
        m.x += dx * s; m.z += dz * s; m.y = Math.abs(Math.sin(t * 13)) * 0.3; model.rotation.y = Math.atan2(dx, dz);
        if ((beat -= dt) <= 0) { beat = 0.2; hoof(-dx * 0.3, -dz * 0.3, 1.4); }
        if (d < 2.3) { state = 'here'; m.y = 0; neigh(); }
      }
      if ((riding || (state === 'here' && away < 3.5) || creatures.held === 2) && can(pressed, 'use', riding ? 'Dismount' : 'Ride')) {
        riding = !riding; neigh();
        vanish();
        if (!riding) { state = 'here'; model.visible = true; model.position.set(p.x + Math.cos(body.rotation.y) * 1.8, 0, p.z - Math.sin(body.rotation.y) * 1.8); model.rotation.y = body.rotation.y + Math.PI; }
      }
      p.y = riding ? 1.1 : 0;
      if (state === 'loop' || shirtOut) need.set('shirt', 'Flip shirt');
      if (riding) { // the mane stays in view below the camera
        model.visible = true; model.position.set(p.x, -0.4, p.z); model.rotation.y = body.rotation.y + Math.PI;
        return;
      }
      if (state === 'idle' && !shirtOut && bag.hairs < 3 && Math.abs(p.x - ZONE.x) < 22 && Math.abs(p.z - ZONE.z) < 22) {
        state = 'loop'; t = 0; hush(9); neigh();
        say('isko_ligaw', 'Parang nadaanan ko na ito...', "I think I've passed this spot before...");
      }
      if (state === 'loop') {
        for (const k of ['x', 'z']) {
          if (p[k] - ZONE[k] > ZONE.half) p[k] -= ZONE.half * 2;
          if (ZONE[k] - p[k] > ZONE.half) p[k] += ZONE.half * 2;
        }
        if (t % 7 < 5) model.visible = false; // short glimpses between the bamboo
        else if (!model.visible) stand(13, body.rotation.y + rand(-0.7, 0.7));
        if ((beat -= dt) <= 0) { beat = rand(1, 2); const a = rand(0, 6.28); hoof(Math.sin(a) * 8, Math.cos(a) * 8, 1.2); }
        if (shirtOut) {
          state = 'shy'; t = 0; neigh(); stand(5);
          say('isko_tikbalang', 'Tikbalang! Ang gintong buhok niya...', 'A tikbalang! Look at the golden hairs in its mane... (Get close and pluck them.)');
        }
      } else if (state === 'shy') {
        if (Math.hypot(p.x - model.position.x, p.z - model.position.z) < 2.4 && can(pressed, 'talk', 'Pluck')) {
          model.userData.hairs[bag.hairs].visible = false; bag.hairs++; neigh();
          if (bag.hairs >= 3) {
            vanish();
            say('tikbalang_sunod', 'Sa iyo na ako, bata.', 'I am yours now, child. (Pick the golden hairs with {item}, then {use} to ride.)', { pitch: 0.4, rate: 0.7 });
          } else {
            stand(7, body.rotation.y + rand(-1.5, 1.5));
            say(`isko_buhok_${bag.hairs}`, bag.hairs === 1 ? 'Isa na.' : 'Dalawa na.', `${bag.hairs} of 3 hairs.`);
          }
        } else if (t > 60) vanish();
      }
    },
  };
}
