// Townsfolk and their reactions, delivery buyers, side quests, sleep, street detail and night lighting.
import * as THREE from 'three';
import { can } from './input.js';
import { createCharacter, disposeCharacter } from './characters.js';
import { say, coin, gong, stinger, talking } from './audio.js';

const R = Math.random, pick = a => a[R() * a.length | 0];
const KIND = ['lola', 'tsuper', 'bata', 'magsasaka', 'tindera', 'lasing'];
const SCARED = [['Ay! Tikbalang!', 'Aaah! A tikbalang!'], ['Susmaryosep!', 'Jesus, Mary and Joseph!'], ['Huwag po! Huwag po!', 'Please, no!'], ['Takbo na!', 'Run!']];
const WOW = [['Astig! Paano mo nagawa yan?', 'Cool! How are you doing that?'], ['Tikbalang mo yan?!', 'That tikbalang is yours?!'], ['Pasakay naman!', 'Give me a ride!'], ['Idol na kita, Isko!', 'You are my idol, Isko!']];
const HELLO = [['Gabi na, Isko.', 'It is late, Isko.'], ['May narinig ka ba?', 'Did you hear that?'], ['Huwag kang lilingon.', 'Do not look back.'], ['Ang bango ng balut mo.', 'Your balut smells good.'], ['Walang tumatahol na aso...', 'No dogs are barking...']];
const CALL = [['Ang ingay mo!', 'So loud!'], ['Bukas na ako bibili.', 'I will buy tomorrow.'], ['Shh! Baka marinig ka NILA.', 'Shh! THEY might hear you.']];
const STARE = [['Bakit ka nakatitig?', 'Why are you staring?'], ['May dumi ba ako?', 'Is there something on my face?']];
const QUESTS = [
  { at: [-3.4, -20], kind: 'magsasaka', item: [42, 13], name: 'Find the carabao bell in the paddies', pay: 40, ask: ['Nawala ang kampana ng kalabaw ko sa palayan.', 'I lost my carabao bell in the rice paddies.'], done: ['Salamat! Heto, para sa iyo.', 'Thank you! This is for you.'] },
  { at: [-3.4, 62], kind: 'bata', item: [1.2, 146], name: 'Find the spinning top on the bridge', pay: 30, ask: ['Kuya, nahulog ang trumpo ko sa tulay!', 'I dropped my spinning top on the bridge!'], done: ['Yehey! Ang trumpo ko!', 'Yay! My top!'] },
  { at: [-3.4, -88], kind: 'lola', item: [110, -156], name: 'Light a candle at the cemetery', pay: 70, ask: ['Apo, ipagtirik mo ng kandila ang lolo mo.', 'Child, light a candle for my husband.'], done: ['Nakita ko siyang ngumiti. Salamat.', 'I saw him smile. Thank you.'] },
];
const radial = (a, b) => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

export function createLife({ scene, body, camera, renderer, lamp, world, market, story, tik }) {
  const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const dist = (x, z) => Math.hypot(body.position.x - x, body.position.z - z);

  // reflections for wet road, water and tin roofs: one tiny sky, baked once
  const sky = new THREE.Scene(); sky.background = new THREE.Color(0x1b2c52);
  for (const [color, r, x, y, z] of [[0xdfe8ff, 1.2, -5, 7, -8], [0xff9a40, 0.7, 8, 1, 3], [0xff9a40, 0.5, -7, 1, 6]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r), new THREE.MeshBasicMaterial({ color })); s.position.set(x, y, z); sky.add(s);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(sky, 0.02).texture; scene.environmentIntensity = 0.55;
  const moon = scene.children.find(o => o.isDirectionalLight), sc = moon.shadow.camera;
  sc.left = sc.bottom = -24; sc.right = sc.top = 24; sc.far = 90; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.05; scene.add(moon.target);

  function inst(geo, material, list, shadow = true) {
    const m = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, ry = 0], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  }
  // electric posts, sagging wires and streetlamps with faked light pools (no extra real lights)
  const posts = Array.from({ length: 12 }, (_, i) => [3.7, 0, -84 + i * 19]);
  inst(new THREE.CylinderGeometry(0.09, 0.13, 6, 8), std(0x4a3a2a), posts.map(([x, , z]) => [x, 3, z]));
  inst(new THREE.BoxGeometry(1.2, 0.08, 0.1), std(0x33281e), posts.map(([x, , z]) => [x, 5.8, z]), false);
  inst(new THREE.BoxGeometry(1, 0.07, 0.07), std(0x222428, { metalness: 0.7 }), posts.map(([x, , z]) => [x - 0.5, 4.7, z]), false);
  posts.forEach(([x, , z]) => world.block(x, z, 0.1));
  const wire = new THREE.LineBasicMaterial({ color: 0x05070c });
  for (const dx of [-0.5, 0.5]) {
    const pts = posts.flatMap(([x, , z], i) => i === posts.length - 1 ? [] : Array.from({ length: 9 }, (_, k) => new THREE.Vector3(x + dx, 5.85 - Math.sin(k / 8 * Math.PI) * 0.45, z + k / 8 * 19)));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
  }
  const halo = new THREE.SpriteMaterial({ map: radial('#ffd08acc', '#ff902000'), blending: THREE.AdditiveBlending, depthWrite: false });
  const glowAt = (x, y, z, s) => { const g = new THREE.Sprite(halo); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); };
  inst(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffdca0 }), posts.map(([x, , z]) => [x - 1, 4.62, z]), false);
  const pool = new THREE.MeshBasicMaterial({ map: radial('#ffb05544', '#ff902000'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  inst(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), pool, posts.map(([x, , z]) => [x - 1.3, 0.07, z]), false);
  posts.forEach(([x, , z]) => glowAt(x - 1, 4.62, z, 1.6));

  // yard life: bamboo fence, water drum, potted plants, laundry
  const H = world.houses, at = (dx, y, dz) => H.map(([x, s, z]) => [x - s * dx, y, z + dz]);
  inst(new THREE.CylinderGeometry(0.035, 0.045, 0.9, 5), std(0x8a7a3a), [-2.6, -2.3, -0.4, -0.1, 0.2, 0.5, 0.8, 1.1, 1.4, 1.7, 2, 2.3, 2.6].flatMap(dz => at(3.5, 0.45, dz)));
  inst(new THREE.BoxGeometry(0.05, 0.05, 3.1), std(0x6b5a2a), at(3.5, 0.65, 1.1));
  inst(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 14), std(0x1f4f8a, { roughness: 0.35 }), at(2.4, 0.4, 2.3));
  inst(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 10), std(0x9a4a2a), [...at(2.4, 0.15, -0.5), ...at(2.4, 0.15, -2.4)]);
  inst(new THREE.IcosahedronGeometry(0.24, 1), std(0x3f7a38, { flatShading: true }), [...at(2.4, 0.46, -0.5), ...at(2.4, 0.46, -2.4)]);
  inst(new THREE.BoxGeometry(3, 0.015, 0.015), std(0x111111), at(0, 1.75, 3.2), false);
  [0xc0392b, 0xd8d4c4, 0x2a64b0].forEach((c, i) => inst(new THREE.PlaneGeometry(0.55, 0.7), std(c, { side: THREE.DoubleSide }), at(-0.9 + i * 0.85, 1.4, 3.2)));
  H.forEach(([x, s, z]) => glowAt(x - s * 2.3, 1.6, z + 0.4, 1.3));

  const flies = new Float32Array(240 * 3).map((_, i) => i % 3 === 1 ? 0.3 + R() * 2.2 : (R() - 0.5) * 36);
  const swarm = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(flies, 3)), new THREE.PointsMaterial({ map: radial('#e8ff90', '#80ff0000'), size: 0.13, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  swarm.frustumCulled = false; scene.add(swarm);

  // people: everyone gets a speech bubble and can raise their arms
  const bubbles = new Map(), folk = [], busy = new WeakMap();
  function bubble(g, [tl, en]) {
    bubbles.get(g)?.s.removeFromParent();
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#120b05e6'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#c9a86a'; x.fillRect(0, 122, 512, 6); x.textAlign = 'center';
    x.font = "44px 'Patrick Hand', cursive"; x.fillText(tl, 256, 56, 488); x.font = "30px 'Patrick Hand', cursive"; x.fillStyle = '#9d8a66'; x.fillText(en, 256, 100, 488);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, fog: false })); s.scale.set(2.1, 0.525, 1); s.position.y = 2.3; s.renderOrder = 9;
    g.add(s); bubbles.set(g, { s, t: 3.5 });
  }
  function person(x, z, kind = pick(KIND)) {
    const g = createCharacter('tao', { kind, who: /^_/, name: undefined }); g.position.set(x, 0, z); scene.add(g);
    const p = { g, cool: 0 }; folk.push(p); return p;
  }
  const drop = p => { bubbles.delete(p.g); folk.splice(folk.indexOf(p), 1); disposeCharacter(p.g); };
  [[6.6, 41.2, 'lasing'], [-5.2, -9, 'lola'], [5.4, -40, 'tsuper'], [4.6, -108, 'tindera'], [-1.7, 135, 'magsasaka'], [6, 18, 'bata']].forEach(a => person(...a));

  const orb = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x7fe0ff }))); const s = new THREE.Sprite(halo); s.scale.setScalar(1.4); g.add(s); g.visible = false; scene.add(g); return g; };
  const quests = QUESTS.map(q => ({ ...q, giver: person(...q.at, q.kind), mark: orb(), state: 0 }));

  const veil = document.body.appendChild(document.createElement('div'));
  veil.style.cssText = 'position:fixed;inset:0;display:grid;place-content:center;background:#000;font-size:40px;opacity:0;pointer-events:none;transition:opacity 1s;z-index:2';
  let nap = 0, rest = null, ghost = null, haunt = 50, time = 0, wowed = false;

  return {
    buyer(x, z) {
      const p = person(x, z); p.buyer = true;
      return { leave(line) { p.buyer = false; p.gone = 4; bubble(p.g, line); } };
    },
    get hint() { const q = quests.find(q => q.state === 1 || q.state === 2); return q ? (q.state === 1 ? q.name : 'Return to the one who asked') : ''; },
    get targets() { return quests.filter(q => q.state < 3).map(q => q.state === 1 ? { x: q.item[0], z: q.item[1] } : q.giver.g.position); },
    update(dt, pressed, input, others) {
      time += dt;
      const { x, z } = body.position;
      moon.castShadow = lamp.castShadow && lamp.shadow.mapSize.x >= 1024;
      moon.position.set(x - 20, 30, z - 10); moon.target.position.set(x, 0, z);
      for (let i = 0; i < 240; i++) {
        const o = i * 3;
        if (Math.abs(flies[o] - x) > 18) flies[o] += Math.sign(x - flies[o]) * 36;
        if (Math.abs(flies[o + 2] - z) > 18) flies[o + 2] += Math.sign(z - flies[o + 2]) * 36;
        flies[o] += Math.sin(time + i) * dt * 0.25; flies[o + 2] += Math.cos(time * 0.8 + i * 2) * dt * 0.25;
      }
      swarm.geometry.attributes.position.needsUpdate = true;
      for (const [g, b] of bubbles) if ((b.t -= dt) <= 0 || !g.parent) { b.s.removeFromParent(); b.s.material.map.dispose(); b.s.material.dispose(); bubbles.delete(g); }

      const customer = market.customer?.model;
      for (const g of [...folk.map(p => p.g), customer, ...others].filter(Boolean)) {
        const d = dist(g.position.x, g.position.z), u = g.userData, mine = folk.find(p => p.g === g);
        if (mine) g.visible = d < 45;
        let m = busy.get(g); if (!m) busy.set(g, m = { wait: 0, act: 0, fear: false, hi: 0 });
        m.wait -= dt; m.act -= dt; m.hi -= dt;
        if (m.act <= 0) u.raise = 0; else if (m.fear) { u.raise = 2.5 + Math.sin(time * 30) * 0.15; if (mine && d < 14) { g.position.x += (g.position.x - x) / d * dt * 1.2; g.position.z += (g.position.z - z) / d * dt * 1.2; } } else u.raise = 1.6 + Math.sin(time * 9) * 0.5;
        if (d > 16 || !g.visible) continue;
        if (mine && !(m.fear && m.act > 0)) g.rotation.y = d < 7 ? Math.atan2(x - g.position.x, z - g.position.z) : g.rotation.y;
        if (tik.riding && m.wait <= 0) {
          m.wait = 12; m.act = 3; m.fear = R() < 0.5;
          const line = pick(m.fear ? SCARED : WOW); bubble(g, line);
          if (!wowed || (R() < 0.3 && !talking()[1])) { wowed = true; say(m.fear ? 'folk_takot' : 'folk_astig', ...line, { pitch: m.fear ? 1.4 : 1 }); }
        } else if (mine && !tik.riding && m.hi <= 0) {
          if (pressed.has('call')) { m.hi = 8; bubble(g, pick(CALL)); }
          else if (input.inspect && d < 4) { m.hi = 8; bubble(g, pick(STARE)); }
          else if (d < 4.5 && !mine.buyer) { m.hi = 25; bubble(g, pick(HELLO)); }
        }
      }
      for (const p of [...folk]) {
        if (p.buyer) { const near = dist(p.g.position.x, p.g.position.z) < 18; p.g.userData.wave = near ? 2.6 : 0; if (near && (p.cool -= dt) <= 0) { p.cool = 6; bubble(p.g, ['Isko! Dito! Balut!', 'Isko! Over here! Balut!']); } }
        else if (p.gone) { p.g.userData.wave = 0; if ((p.gone -= dt) <= 0) drop(p); }
      }

      const free = !customer && !tik.riding && !story.busy;
      for (const q of quests) {
        q.mark.visible = q.state === 1; q.mark.position.set(q.item[0], 1 + Math.sin(time * 3) * 0.15, q.item[1]); q.mark.rotation.y = time * 2;
        if (q.state === 1 && dist(...q.item) < 2.2) { q.state = 2; coin(); }
        const g = q.giver.g;
        if (!free || q.state === 1 || q.state === 3 || dist(g.position.x, g.position.z) > 2.8 || !can(pressed, 'talk', q.state ? 'Give' : 'Help')) continue;
        if (q.state === 0) { q.state = 1; bubble(g, q.ask); say('quest_ask', ...q.ask); }
        else { q.state = 3; market.pay(q.pay); gong(); bubble(g, q.done); say('quest_done', q.done[0], `${q.done[1]} (+₱${q.pay})`); }
      }

      // sleep on Isko's bed: one hour passes and courage returns
      if (!nap && free && dist(-12.1, 42) < 2.1 && can(pressed, 'talk', 'Sleep')) { nap = 4; rest = [body.position.clone(), camera.rotation.x]; veil.textContent = 'Zzz…'; veil.style.opacity = 1; }
      if (nap) {
        nap = Math.max(0, nap - dt); body.position.copy(rest[0]); camera.position.y = 0.8; camera.rotation.x = 1.2;
        if (!nap) { camera.rotation.x = rest[1]; veil.style.opacity = 0; story.skip(1); market.bless(); say('isko_tulog', 'Nakapagpahinga rin.', 'You slept an hour. Your courage is back.'); }
      }

      // after 1 AM a pale figure sometimes crosses the road ahead
      if (!ghost && story.silent && free && (haunt -= dt) <= 0) {
        const a = body.rotation.y, gx = x - Math.sin(a) * 12 - Math.cos(a) * 4, gz = z - Math.cos(a) * 12 + Math.sin(a) * 4;
        const g = createCharacter('multo', { who: /^_/, name: undefined }); g.position.set(gx, 0, gz); g.rotation.y = a - Math.PI / 2; scene.add(g);
        ghost = { g, t: 4, a }; stinger(); haunt = 45 + R() * 45;
      }
      if (ghost) {
        const { g, a } = ghost; g.position.x += Math.cos(a) * dt * 2; g.position.z -= Math.sin(a) * dt * 2;
        if ((ghost.t -= dt) <= 0 || dist(g.position.x, g.position.z) < 4) { disposeCharacter(g); ghost = null; }
      }
    },
  };
}
