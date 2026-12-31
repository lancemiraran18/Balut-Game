import { can, need } from './input.js';
// Aleng Jenny's sari-sari store, what she sells, and the search for her son Boyet.
import * as THREE from 'three';
import { icons } from './icons.js';
import { input } from './input.js';
import { say, gong, sfx } from './audio.js';
import { createCharacter } from './characters.js';
import { createBike } from './bike.js';

const GOODS = [['bike', 'Bisikleta', 'ride with {bike}', 100], ['salt', 'Asin', '5 more throws', 10], ['oil', 'Gaas', 'brighter lamp', 30], ['agimat', 'Agimat', 'you are hurt half as much', 80], ['eggs', 'Balut', 'refill the basket', 20]];
const TALK = [
  ['jenny_bati', 'Uy, Isko! Gabi na, bili ka muna.', 'Isko! It is late, buy something.'],
  ['jenny_aso', 'Tatlong gabi nang walang tumatahol na aso. Kinikilabutan ako.', 'No dog has barked for three nights.'],
  ['jenny_rosa', 'Si Aling Rosa, hindi na lumalabas kapag araw. Nakakapagtaka.', 'Aling Rosa never comes out by day now.'],
  ['jenny_nanay', 'Ang nanay mo ang pinakamaganda noon sa Malihim. Tapos bigla siyang nagbago.', 'Your mother was Malihim’s prettiest. Then she suddenly changed.'],
  ['jenny_lolo', 'Sabi ng lolo ko, ang sumpa raw ay naipapasa sa pagkain.', 'My grandfather said the curse is passed on through food.'],
];
// where Boyet's trail leads: [x, z, voice id, line, english]
const TRAIL = [
  [0, -113, 'isko_tsinelas', 'Tsinelas ni Boyet ito. Papunta sa sementeryo ang bakas.', 'Boyet’s slipper. The trail leads to the cemetery.'],
  [110, -150, 'isko_bakas', 'Maliliit na yapak, hindi sa tao. Patungo sa balete.', 'Small prints, not human. They head to the balete.'],
  [-150, -157, 'boyet_takot', 'Kuya Isko! Ayaw akong pauwiin ng mga maliliit na tao.', 'The little people will not let me go. (Say {tabi}.)'],
];
const HINT = ['Boyet: search the kapilya', 'Boyet: go to the sementeryo', 'Boyet: go to the balete', 'Say tabi-tabi po beside Boyet', 'Bring Boyet to the tindahan'];

export function createShop({ scene, body, world, market, creatures, cinema }) {
  const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const box = (w, h, d, m, x, y, z) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (r, h, m, x, y, z) => put(new THREE.CylinderGeometry(r, r, h, 14), m, x, y, z);
  const label = (w, h, x, y, z, big, small) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const g = c.getContext('2d'); g.fillStyle = '#1f5c57'; g.fillRect(0, 0, 512, c.height); g.strokeStyle = '#ffe3a0'; g.lineWidth = 10; g.strokeRect(8, 8, 496, c.height - 16);
    g.fillStyle = '#ffe3a0'; g.textAlign = 'center'; g.font = 'bold 36px serif'; g.fillText(big, 256, c.height * 0.45, 470); g.font = '26px serif'; g.fillText(small, 256, c.height * 0.8, 470);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    put(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }), x, y, z).rotation.y = -Math.PI / 2;
  };
  const wood = mat(0x6b4123), iron = mat(0x34343a, { metalness: 0.8, roughness: 0.35 }), colors = [0xd8342c, 0xf2b632, 0x2f8a5a, 0x2a64b0, 0xe8e4da].map(c => mat(c, { roughness: 0.35 }));
  // counter window with iron bars, open in the middle
  box(0.4, 1.02, 1.6, wood, 8.75, 0.51, 38); box(0.56, 0.07, 1.75, mat(0x8a5e2c), 8.7, 1.06, 38); world.block(8.75, 38, 0.2, 0.8);
  for (const z of [37.22, 37.36, 37.5, 38.5, 38.64, 38.78]) cyl(0.012, 1.2, iron, 8.45, 1.7, z);
  box(0.04, 0.04, 1.65, iron, 8.45, 2.3, 38);
  for (let i = 0; i < 42; i++) box(0.012, 0.12, 0.066, colors[(i * 3) % 5], 8.42, i < 21 ? 2.2 : 2.05, 37.25 + (i % 21) * 0.075); // tingi sachets
  const glass = mat(0xcfe8ff, { transparent: true, opacity: 0.28, roughness: 0.05 });
  [37.42, 37.68, 38.32, 38.58].forEach((z, j) => {
    for (let i = 0; i < 7; i++) put(new THREE.SphereGeometry(0.035, 8, 6), colors[(i + j) % 5], 8.62 + (i % 2) * 0.05, 1.13 + Math.floor(i / 2) * 0.04, z + (i % 3 - 1) * 0.03);
    cyl(0.095, 0.2, glass, 8.64, 1.2, z); cyl(0.075, 0.035, colors[0], 8.64, 1.32, z);
  });
  box(0.55, 0.28, 0.75, mat(0xc0392b), 7.6, 0.14, 36.2); world.block(7.6, 36.2, 0.28, 0.38); // softdrink crate
  const bottle = mat(0x4a2a12, { roughness: 0.15, metalness: 0.3 });
  for (let i = 0; i < 8; i++) { const x = 7.47 + (i % 2) * 0.24, z = 35.95 + Math.floor(i / 2) * 0.17; cyl(0.05, 0.22, bottle, x, 0.4, z); cyl(0.018, 0.12, bottle, x, 0.56, z); }
  box(0.4, 0.07, 1.3, wood, 7.4, 0.46, 40.4); for (const z of [39.9, 40.9]) box(0.32, 0.45, 0.08, wood, 7.4, 0.22, z); // bangko
  for (const z of [39.3, 38.85]) put(new THREE.SphereGeometry(0.24, 16, 12).scale(1, 1.3, 1), mat(0xd8cfb0, { roughness: 1 }), 10.9, 0.3, z); // bigas
  box(0.5, 0.55, 0.7, mat(0xe9eef2), 7.6, 0.28, 39.25); label(0.6, 0.3, 7.34, 0.32, 39.25, 'ICE', 'yelo · tubig');
  for (let i = 0; i < 12; i++) { const b = put(new THREE.CapsuleGeometry(0.022, 0.11, 4, 8), colors[1], 8.4 + (i % 2) * 0.04, 1.8 - Math.floor(i / 4) * 0.08, 39.05 + (i % 4) * 0.05); b.rotation.z = 0.8; }
  label(3.8, 0.85, 6.7, 3.4, 38, 'TINDAHAN NI ALENG JENNY', 'load · itlog · softdrinks · asin');
  put(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 8.6, 2.42, 38);

  const jenny = createCharacter('tao', { kind: 'tindera', shirt: 0xb84a6a, skin: '#c8946a', bun: true, who: /^jenny/, name: 'Aleng Jenny' });
  jenny.position.set(9.45, 0, 38); jenny.rotation.y = -Math.PI / 2; scene.add(jenny);
  const bike = createBike({ scene, body, world });

  const panel = document.body.appendChild(document.createElement('div'));
  panel.id = 'shop'; panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(420px,92vw);max-height:92dvh;overflow:auto;padding:12px 14px;border-radius:8px;background:#b9915c;color:#2b1a0c;box-shadow:0 0 0 100vmax #0009;z-index:4;display:none';
  let open = false, pick = 0, visits = 0, step = -1, boy = null;
  const owned = {};
  const dist = (x, z) => Math.hypot(body.position.x - x, body.position.z - z);
  const draw = () => {
    panel.innerHTML = icons(`<p style="margin:0 0 8px;line-height:44px">Aleng Jenny · ₱${market.money}</p><button data-x aria-label="Close store" style="position:absolute;top:12px;right:12px;width:44px;height:44px;margin:0;padding:0;font-size:30px;line-height:1">×</button>` + GOODS.map(([id, name, what, price], i) =>
      `<p data-i="${i}" style="margin:2px 0;padding:6px 8px;cursor:pointer;${i === pick ? 'background:#8c1f16;color:#ffe9bd' : ''}">${i + 1}. ${name} ₱${price} <small>${owned[id] ? 'owned' : what}</small></p>`).join('') +
      '<p class="keys" style="margin:6px 0 0">{buy} Buy &nbsp; {back} Close</p>');
  };
  panel.onclick = e => {
    const row = e.target.closest('[data-i]');
    if (row) { pick = +row.dataset.i; input.pressed.add('buy'); } else if (e.target.closest('[data-x]')) input.pressed.add('back');
  };
  const show = on => { open = on; panel.style.display = on ? '' : 'none'; document.body.classList.toggle('shop', on); if (on) draw(); };
  function greet() {
    if (step < 0) {
      step = 0; cinema.show('Si Boyet', null, 4);
      say('jenny_boyet', 'Isko, tulungan mo ako! Hindi pa umuuwi ang anak kong si Boyet. Huli siyang nakita sa kapilya.', 'My son Boyet has not come home. He was last seen at the chapel.');
    } else say(...TALK[visits++ % TALK.length]);
  }
  function buy() {
    const [id, , , price] = GOODS[pick];
    if (owned[id]) return;
    if (market.money < price) return say('jenny_kulang', 'Kulang ang pera mo, suki. Bawal utang dito.', 'Not enough money. No credit here.');
    market.pay(-price);
    if (id === 'salt') creatures.refill();
    else if (id === 'eggs') market.restock();
    else { owned[id] = true; if (id === 'agimat') market.charm(); if (id === 'bike') bike.own(); }
    say('jenny_bili', 'Salamat, suki. Ingat ka sa daan.', id === 'bike' ? 'Your bicycle is parked outside.' : 'Thank you. Take care on the road.');
    draw();
  }
  function quest(dt, pressed) {
    if (step >= 0 && step < 3) {
      const [x, z, id, line, english] = TRAIL[step];
      if (dist(x, z) > 4) return;
      if (step === 2) { boy = createCharacter('tao', { kind: 'bata', shirt: 0xe0a030, who: /^boyet/, name: 'Boyet' }); boy.position.set(x, 0, z - 1.5); scene.add(boy); }
      say(id, line, english, id.startsWith('boyet') ? { pitch: 1.4 } : undefined); cinema.show('', null, 3); step++;
    } else if (step === 3 && pressed.has('tabi') && dist(boy.position.x, boy.position.z) < 4) {
      step = 4; say('boyet_uwi', 'Salamat po, kuya. Uwi na po tayo.', 'Thank you. Let us go home.', { pitch: 1.4 });
    } else if (step === 4) {
      const p = boy.position, dx = body.position.x - p.x, dz = body.position.z - p.z, d = Math.hypot(dx, dz);
      if (d > 25) p.set(body.position.x + Math.sin(body.rotation.y) * 2, 0, body.position.z + Math.cos(body.rotation.y) * 2);
      else if (d > 1.6) { const s = 3.4 * dt / d; if (world.free(p.x + dx * s, p.z)) p.x += dx * s; if (world.free(p.x, p.z + dz * s)) p.z += dz * s; }
      boy.rotation.y = Math.atan2(dx, dz);
      if (dist(8, 38) < 5 && d < 6) {
        step = 5; p.set(9.6, 0, 39); boy.rotation.y = -Math.PI / 2; gong(); sfx('bell'); market.pay(60); market.charm(); cinema.show('Nakauwi si Boyet', null, 4);
        say('jenny_salamat', 'Boyet, anak ko! Salamat, Isko. Sa iyo na ang anting-anting ng lola niya.', 'My boy! Keep his grandmother’s charm. (+₱60)');
      }
    }
  }
  return {
    get keeper() { return jenny; }, get open() { return open; }, get riding() { return bike.riding; }, get oil() { return owned.oil; }, get lean() { return bike.lean; },
    get hint() { return HINT[step] ?? ''; },
    get target() { return step < 0 || step > 4 ? null : step < 3 ? { x: TRAIL[step][0], z: TRAIL[step][1] } : step === 3 ? boy.position : { x: 8, z: 38 }; },
    drive: bike.drive,
    update(dt, pressed, input, blocked) {
      const near = dist(8, 38) < 4, free = near && !bike.riding && !market.customer;
      const y = input.device === 'pad' && pressed.has('tabi'); // no spare pad button, so Y opens and buys
      if (dist(9.45, 38) < 7) jenny.rotation.y = Math.atan2(body.position.x - 9.45, body.position.z - 38);
      if (free && can(pressed, 'talk', 'Talk')) greet(); // talk only, never opens the shop
      if (!open) { if (free && (can(pressed, 'shop', 'Shop') || y)) show(true); }
      else {
        const digit = GOODS.findIndex((g, i) => pressed.has(`item${i + 1}`));
        const turn = pressed.has('down') || pressed.has('next') ? 1 : pressed.has('up') || pressed.has('prev') ? GOODS.length - 1 : 0;
        if (digit >= 0 || turn) { pick = digit >= 0 ? digit : (pick + turn) % GOODS.length; draw(); }
        if (pressed.has('buy') || y) buy();
        if (pressed.has('back') || !near) { show(false); say('jenny_paalam', 'Balik ka, ha? Huwag kang magpapagabi.', 'Come back. Do not stay out too late.'); }
        input.moveX = input.moveY = 0;
      }
      if (owned.bike && can(pressed, 'bike', bike.riding ? 'Get off' : 'Bike')) bike.toggle();
      if (blocked && bike.riding) bike.toggle();
      quest(dt, pressed);
    },
  };
}
