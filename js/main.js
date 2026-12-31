import * as THREE from 'three';
import { input, poll, opt, need } from './input.js';
import { icons, mountGuide } from './icons.js';
import { buildWorld } from './world.js';
import { startAudio, pauseAudio, footstep, listen, say, hoof, loadVoice } from './audio.js';
import { createMarket } from './market.js';
import { createCreatures } from './creatures.js';
import { createTikbalang } from './tikbalang.js';
import { createKapre } from './kapre.js';
import { createDuwende } from './duwende.js';
import { createDiwata } from './diwata.js';
import { createTiyanak } from './tiyanak.js';
import { createWhiteLady } from './whitelady.js';
import { createSantelmo } from './santelmo.js';
import { createAswang } from './aswang.js';

import { createCinema } from './cinema.js';
import { createHands } from './hands.js';
import { createCharacter } from './characters.js';
import { createShop } from './shop.js';
import { createScares, LEVELS } from './scares.js';
import { tick } from './audio.js';
import { createStory } from './story.js';
import { createPlus } from './plus.js';
import { createLife } from './life.js';
import { bump, physics } from './extra.js';
const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 1, 0.05, 90);
const world = buildWorld(scene);

// body turns, camera only tilts: lamp and basket stay at the hip
const body = new THREE.Group(); scene.add(body);
// test shortcut: add #sementeryo etc. to the URL
const warp = () => { const [x, z, yaw] = world.spots[location.hash.slice(1)] ?? world.spots.bahay; body.position.set(x, 0, z); body.rotation.y = yaw; };
warp(); addEventListener('hashchange', warp);
camera.position.y = 1.6; camera.rotation.order = 'YXZ'; body.add(camera);
const lamp = new THREE.PointLight(0xffa04a, 14, 22); lamp.position.set(0.55, 0.85, -0.45); lamp.shadow.bias = -0.004; lamp.shadow.camera.near = 0.1; body.add(lamp);
const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03), new THREE.MeshBasicMaterial({ color: 0xffd08a })); flame.position.copy(lamp.position); 
const basket = new THREE.Group(); basket.position.set(0, 0.8, -0.45); body.add(basket);
// woven rattan basket, cloth lining, salt pouches and a vinegar bottle
const strip = document.createElement('canvas'); strip.width = strip.height = 64; const sg = strip.getContext('2d');
sg.fillStyle = '#2e1c0c'; sg.fillRect(0, 0, 64, 64);
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  const flat = (x + y) % 2, shade = sg.createLinearGradient(x * 8, y * 8, x * 8 + (flat ? 0 : 8), y * 8 + (flat ? 8 : 0));
  shade.addColorStop(0, '#5a3a18'); shade.addColorStop(0.5, y % 3 ? '#b98a4a' : '#9a6c32'); shade.addColorStop(1, '#5a3a18');
  sg.fillStyle = shade; sg.fillRect(x * 8 + (flat ? 0 : 1), y * 8 + (flat ? 1 : 0), flat ? 8 : 6, flat ? 6 : 8);
}
const rattan = new THREE.CanvasTexture(strip); rattan.wrapS = rattan.wrapT = THREE.RepeatWrapping; rattan.repeat.set(9, 2); rattan.colorSpace = THREE.SRGBColorSpace;
const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, ...o });
const weave = std(0xffffff, { map: rattan, bumpMap: rattan, bumpScale: 2 }), cane = std(0x8a5e2c), linen = std(0xd8cfb8);
const part = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); basket.add(o); return o; };
const hoop = (r, tube, m, y) => part(new THREE.TorusGeometry(r, tube, 8, 48), m, 0, y).rotation.x = Math.PI / 2;
part(new THREE.LatheGeometry([[0.2, -0.095], [0.245, -0.07], [0.285, 0], [0.3, 0.09]].map(p => new THREE.Vector2(...p)), 40), weave);
part(new THREE.CircleGeometry(0.2, 40), weave, 0, -0.095).rotation.x = -Math.PI / 2;
hoop(0.305, 0.012, weave, 0.108); hoop(0.29, 0.01, cane, 0.02); hoop(0.21, 0.014, cane, -0.092);
for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, s = part(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 5), cane, Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27); s.rotation.order = 'YXZ'; s.rotation.set(0.35, a, 0); }
part(new THREE.TorusGeometry(0.3, 0.014, 8, 40, Math.PI), weave, 0, 0.09, 0.06).rotation.x = 0.5; // handle
part(new THREE.CylinderGeometry(0.25, 0.22, 0.02, 32), linen, 0, -0.065);
for (const [x, z] of [[-0.2, 0.08], [-0.21, -0.03]]) { part(new THREE.SphereGeometry(0.032, 10, 8), linen, x, 0, z).scale.y = 0.8; part(new THREE.ConeGeometry(0.014, 0.03, 8), linen, x, 0.035, z); }
part(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12), std(0x9fc4a0, { transparent: true, opacity: 0.7, roughness: 0.1 }), 0.22, 0.02, 0);
part(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), std(0xb02a22), 0.22, 0.105, 0);
const egg = new THREE.SphereGeometry(0.055, 10, 8).scale(1, 0.8, 1.25), shell = new THREE.MeshStandardMaterial({ color: 0xd9d6c3 });
const eggs = [];
for (let i = 0; i < 9; i++) { const e = new THREE.Mesh(egg, shell); e.position.set((i % 3 - 1) * 0.12, -0.02, (Math.floor(i / 3) - 1) * 0.12); e.rotation.y = i; basket.add(e); eggs.push(e); }
const market = createMarket({ scene, body, world, eggs });
const bag = { hairs: 0 };
const creatures = createCreatures({ scene, body, camera, market, bag });
const tik = createTikbalang({ scene, body, bag, creatures });
const kapre = createKapre({ scene, body, market });
const duwende = createDuwende({ scene, body, market });
const diwata = createDiwata({ scene, body, market, bag });
const tiyanak = createTiyanak({ scene, body, camera, market });
const lady = createWhiteLady({ scene, body, camera, market });
const santelmo = createSantelmo({ scene, body, market });
const aswang = createAswang({ scene, body, camera, market, world });

const cinema = createCinema({ renderer, scene, camera, body, market });
const hands = createHands({ camera, basket, eggs, market, body });
const story = createStory({ scene, body, camera, market, cinema, hands, world, bag });
const shop = createShop({ scene, body, world, market, creatures, cinema });
const scares = createScares({ camera, body });
const life = createLife({ scene, body, camera, renderer, lamp, world, market, story, tik });
const plus = createPlus({ life, scene, body, market, story, cinema, eggs, shop, canvas: renderer.domElement });
const mum = createCharacter('tao', { shirt: 0x7a4a5a, skin: '#b98058', bun: true, who: /^nanay/, name: undefined });
mum.position.set(-10.8, 0.05, 39); mum.rotation.y = Math.PI / 2; scene.add(mum);
const levels = { Low: [0.75, 0], Medium: [1, 512], High: [1.5, 1024] };
let quality = 'High';
function setQuality(q) {
  quality = q; const [ratio, size] = levels[q];
  renderer.setPixelRatio(Math.min(devicePixelRatio, ratio));
  lamp.castShadow = size > 0; lamp.shadow.mapSize.set(size || 512, size || 512);
  lamp.shadow.map?.dispose(); lamp.shadow.map = null;
  $('quality').textContent = `Quality: ${q}`; resize();
}
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); cinema.resize(); }
addEventListener('resize', resize); setQuality('High');

const nanay = () => say('nanay_umuwi', 'Anak, umuwi ka bago sumikat ang araw.', 'My child, come home before the sun rises.', { pitch: 1.1, rate: 0.85 });
let playing = false, started = false, pausedAt = 0, sel = 0;
const buttons = [$('voice'), $('go'), $('quality')];
const lock = () => { if (input.device === 'kb') renderer.domElement.requestPointerLock()?.catch?.(() => {}); };
// replace 'Scare BGM.mp3' with your own file, same name
const bgm = new Audio('Scare%20BGM.mp3'); bgm.loop = true; bgm.volume = 0.35;
function play() {
  if ($('go').disabled) return; // the voice comes first
  if (!started) warp(); // the menu camera was panning
  playing = true; $('menu').hidden = true; document.activeElement.blur(); startAudio(); bgm.play().catch(() => {}); lock();
  if (!started) { started = true; plus.intro(nanay); }
}
function pause() {
  if (!playing) return;
  playing = false; pausedAt = performance.now(); pauseAudio(); bgm.pause(); document.exitPointerLock();
  $('menu').hidden = false; $('go').textContent = 'Resume'; $('msg').textContent = `Paused. ₱${market.money} of ₱${market.goal} for Nanay's medicine.`; sel = $('voice').hidden ? 0 : 1; // Resume
}
$('go').onclick = play;

// Start stays locked until the voice is on this device. No pack, or a failed download, unlocks it.
const intro = $('msg').textContent;
async function setupVoice(download) {
  const button = $('voice');
  button.disabled = true;
  const bar = $('bar'); bar.hidden = !download; bar.value = 0;
  if (download) button.textContent = 'Downloading voice';
  const progress = (n, total) => { bar.value = n / total; button.textContent = `Downloading voice ${Math.round(n / total * 100)}%`; };
  const left = await loadVoice(download, download ? progress : undefined).catch(() => null);
  bar.hidden = true; button.hidden = !left; button.disabled = false;
  button.textContent = download ? 'Retry voice download' : 'Download voice';
  $('go').disabled = left > 0 && !download;
  if (started) return; // the pause menu keeps its own message
  $('msg').textContent = left === null ? `AI voice pack not found, so the browser voice is used. ${intro}`
    : !left ? intro
    : download ? 'Some voice lines did not download. Retry, or start with the browser voice.'
    : 'Download the voice first, then start. Using a controller? Press any button on it.';
}
$('voice').onclick = () => setupVoice(true);
setupVoice(false);
const root = document.documentElement, fullButton = document.createElement('button');
fullButton.textContent = 'Full screen'; $('quality').after(fullButton); buttons.push(fullButton);
fullButton.onclick = () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (root.requestFullscreen) return root.requestFullscreen().catch(() => {});
  $('msg').textContent = 'This browser has no full screen. On iPhone: Share, then Add to Home Screen.';
};
const scareButton = document.createElement('button'); $('quality').after(scareButton); buttons.push(scareButton);
const scareText = () => scareButton.textContent = `Jumpscares: ${LEVELS[scares.level]}`;
scareButton.onclick = () => { scares.level = (scares.level + 1) % 3; scareText(); }; scareText();
$('quality').onclick = () => { const k = Object.keys(levels); setQuality(k[(k.indexOf(quality) + 1) % 3]); };
const toggleGuide = mountGuide($('hint'), $('toggle'));
// blur in game, so Space does not press the button again
$('toggle').onclick = () => { toggleGuide(); if (playing) $('toggle').blur(); };
addEventListener('keydown', e => { if (!started && !['Tab', 'Enter', 'Space', 'KeyH'].includes(e.code)) play(); });
renderer.domElement.onclick = () => playing && lock();
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('visibilitychange', () => document.hidden && pause());

const clock = new THREE.Clock(), fwd = new THREE.Vector3();
let bob = 0, time = 0, shown = '';
const vel = new THREE.Vector2(); // x, z in metres per second

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05); time += dt;
  const hasPad = poll(dt, !playing || shop.open || story.choosing), p = input.pressed, pad = input.device === 'pad';
  input.lookX *= opt.look; input.lookY *= opt.look;
  if (p.has('hide')) toggleGuide();
  if (playing) {
    if (p.has('pause')) pause();
    // an open menu owns its keys, so they do not also switch the hand item, sell or refuse
    const without = re => new Set([...p].filter(a => !re.test(a)));
    const rest = shop.open ? without(/^(talk|back|item\d|up|down|prev|next)$/) : p;
    // price keys while a customer waits; the touch Switch button ('next') still switches
    const hand = !shop.open && market.customer?.state === 'wait' ? without(pad ? /^(item\d|up|down|prev|next)$/ : /^(item\d|up|down)$/) : rest;
    market.update(dt, rest);
    creatures.update(dt, hand);
    tik.update(dt, rest);
    kapre.update(dt, rest);
    duwende.update(dt, rest);
    diwata.update(dt, rest);
    tiyanak.update(dt, rest);
    lady.update(dt, rest);
    story.flying || santelmo.update(dt);
    story.update(dt, rest);
    aswang.update(dt, rest);
    plus.update(dt, rest);
    hands.update(dt, shop.riding);
    cinema.update(dt);
    if (body.position.distanceTo(mum.position) < 6) mum.rotation.y = Math.atan2(body.position.x - mum.position.x, body.position.z - mum.position.z);
    const who = market.customer?.model ?? aswang.near, close = who && body.position.distanceTo(who.position) < 6;
    if (close) need.set('inspect', 'Look');
    if (input.inspect && close) { // zoom in and turn to the face
      const dx = who.position.x - body.position.x, dz = who.position.z - body.position.z, k = Math.min(1, dt * 10);
      const turn = Math.atan2(-dx, -dz) - body.rotation.y;
      body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      camera.rotation.x += (Math.atan2(1.64 - camera.position.y, Math.hypot(dx, dz)) - camera.rotation.x) * k;
    } else {
      const zoom = camera.fov / 72;
      body.rotation.y -= input.lookX * zoom;
      camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - input.lookY * zoom, -1.45, 1.3);
    }
    camera.fov += ((input.inspect ? (close ? 14 : 30) : 72) - camera.fov) * Math.min(1, dt * 10);
    camera.updateProjectionMatrix();
    shop.update(dt, p, input, story.flying || tik.riding);
    story.move(dt, input);
    const n = Math.max(1, Math.hypot(input.moveX, input.moveY)), speed = (tik.riding ? 13 : shop.riding ? (input.run ? 12 : 8) : input.run ? 5.5 : 2.8) * (world.wading(body.position.x, body.position.z) && !tik.riding ? 0.6 : 1) / n;
    const s = Math.sin(body.rotation.y), c = Math.cos(body.rotation.y);
    // weight: speed up and stop over a few frames, slide along walls
    const wantX = (input.moveX * c + input.moveY * s) * speed, wantZ = (input.moveY * c - input.moveX * s) * speed;
    const k = 1 - Math.exp(-dt * (shop.riding ? (wantX || wantZ ? 1.8 : 0.9) : wantX || wantZ ? 9 : 12));
    vel.x += (wantX - vel.x) * k; vel.y += (wantZ - vel.y) * k;
    if (shop.riding) shop.drive(dt, input, vel);
    const { x: px, z: pz } = body.position;
    if (world.free(px + vel.x * dt, body.position.z)) body.position.x += vel.x * dt; else { bump(vel.x); vel.x *= -0.25; }
    if (world.free(body.position.x, pz + vel.y * dt)) body.position.z += vel.y * dt; else { bump(vel.y); vel.y *= -0.25; }
    if (who?.visible) { // people are solid
      const ax = body.position.x - who.position.x, az = body.position.z - who.position.z, d = Math.hypot(ax, az);
      if (d > 0 && d < 0.65 && world.free(who.position.x + ax / d * 0.65, who.position.z + az / d * 0.65)) { body.position.x = who.position.x + ax / d * 0.65; body.position.z = who.position.z + az / d * 0.65; bump(Math.hypot(vel.x, vel.y), true); }
    }
    const moved = Math.hypot(body.position.x - px, body.position.z - pz);
    if (moved > 0.001) {
      const last = Math.floor(bob / Math.PI); bob += moved * (tik.riding ? 1.2 : 3.6);
      if (Math.floor(bob / Math.PI) !== last) tik.riding ? hoof(0, 0, 1.5) : shop.riding ? tick() : story.silent || footstep();
    }
    camera.position.y = 1.6 + ((story.silent && !tik.riding) || shop.riding ? 0 : Math.abs(Math.sin(bob)) * 0.045);
    camera.getWorldDirection(fwd); listen(body.position, fwd);
    camera.rotation.z = -(vel.x * c - vel.y * s) * 0.004 - (shop.riding ? input.lookX * 1.5 - shop.lean * 0.6 : 0); // lean into moves and turns
    scares.update(dt, !story.busy && !market.customer && !market.calling && !life.buying && !shop.open && !tik.riding);
    physics(dt, { scene, body, camera, eggs, moved, wading: world.wading(body.position.x, body.position.z) && !tik.riding });
    life.update(dt, rest, input, [mum, shop.keeper]);
  } else if (started || pad) {
    const live = buttons.filter(b => !b.hidden && !b.disabled);
    if (p.has('up')) sel += live.length - 1;
    if (p.has('down')) sel++;
    sel %= live.length;
    buttons.forEach(b => b.classList.toggle('sel', pad && b === live[sel]));
    if (pad && p.has('talk')) {
      if (live[sel] !== $('go')) live[sel].click();
      else if (started) play();
      else $('msg').textContent = 'Controller found. Now click or press a key once to unlock sound.';
    }
    if (started && performance.now() - pausedAt > 300 && (p.has('pause') || p.has('back'))) play();
  }
  p.clear();
  if (!started) body.rotation.y += dt * 0.04; // living backdrop behind the menu
  const flicker = Math.sin(time * 11) * 0.6 + Math.sin(time * 27) * 0.4;
  lamp.intensity = (6 + 12 * market.courage + flicker) * (shop.oil ? 1.7 : 1); // the flame is your courage
  flame.scale.setScalar(0.4 + 0.6 * market.courage + flicker * 0.15);
  $('hint').classList.toggle('wait', market.customer?.state === 'wait');
  if (creatures.label !== shown) $('item').innerHTML = icons(shown = creatures.label);
  if (!hasPad && pad) input.device = 'kb';
  document.body.classList.toggle('pad', input.device === 'pad');
  world.update(dt, body.position);
  cinema.render(quality === 'Low');
});
