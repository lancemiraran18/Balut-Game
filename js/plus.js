// Minimap, status bar, touch controls, intro, Nanay's diary pages and delivery orders.
import * as THREE from 'three';
import { input, touch, opt } from './input.js';
import { say, coin, gong, sfx } from './audio.js';

const PAGES = [
  [7, 30, 'nanay_una', 'Noong dalaga pa ako, may matandang nagbigay sa akin ng isang itlog.', 'As a girl, an old woman gave me an egg.'],
  [2, -108, 'nanay_dasal', 'Nagdasal ako sa kapilya, pero hindi ako makapasok kapag gabi.', 'I prayed at the chapel, but at night I could not enter.'],
  [108, -144, 'nanay_aso', 'Gabi-gabi, hindi ako mapakali kapag tumatahimik ang mga aso.', 'Every night I grow restless when the dogs fall silent.'],
  [-147, -158, 'nanay_takot', 'Sa ilalim ng balete ko itinago ang takot ko.', 'I hid my fear under the balete.'],
  [-3, 134, 'nanay_bilin', 'Anak, kung may itlog na mabigat sa basket, huwag mong ibebenta.', 'Child, if an egg feels heavy, do not sell it.'],
];
const ORDERS = [['tindahan', 10, 38], ['barangay hall', 12, -74], ['kapilya', 0, -112], ['tulay', 0, 138]];
const MAP = [['Bahay', -10, 40], ['Tindahan', 10, 38], ['Kapilya', 0, -124], ['Brgy', 18, -74], ['Libingan', 110, -165], ['Balete', -150, -170], ['Akasya', -60, -130], ['Talon', -190, 150], ['Tulay', 0, 150]];
const ROADS = [[0, -196, 0, -28], [-150, 0, 0, 0], [0, 0, 150, 0], [-150, -95, 110, -95], [-150, -165, -150, -95], [110, -147, 110, -95], [-172, 136, 0, 136]];
// action, label, icon path, held
const BTN = [['talk', 'Benta', 'M12 3c4 0 7 7 7 11a7 7 0 0 1-14 0c0-4 3-11 7-11z'], ['call', 'Tawag', 'M3 10v4h4l9 5V5L7 10zM19 9q3 3 0 6'], ['back', 'Tanggi', 'M6 6l12 12M18 6L6 18'],
  ['use', 'Gamit', 'M4 20l7-7M14 4v3M20 10h-3M19 5l-3 3M11 8h.1M16 13h.1'], ['next', 'Palit', 'M4 8h13l-3-3M20 16H7l3 3'], ['tabi', 'Tabi po', 'M12 4v16M12 6l-6 9v5M12 6l6 9v5'],
  ['run', 'Takbo', 'M5 6l6 6-6 6M13 6l6 6-6 6', 1], ['inspect', 'Silip', 'M2 12q10-12 20 0-10 12-20 0zM10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 1], ['shirt', 'Baligtad', 'M8 4l-5 4 2 3 2-1v10h10V10l2 1 2-3-5-4q-4 3-8 0z', 1],
  ['bike', 'Bike', 'M2 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M6 16l4-8h5l3 8M10 8l5 8H6'], ['pause', 'Tigil', 'M8 5v14M16 5v14']];
const CSS = `#goal{top:176px;right:8px;border:2px solid #b9915c;border-radius:8px}
#map,#stat{position:fixed;pointer-events:none;background:#0a1226d9;border:2px solid #b9915c}
#map{top:8px;right:8px;width:160px;height:160px;border-radius:50%}
#stat{left:12px;bottom:44px;padding:8px 12px;border-radius:8px;font-variant-numeric:tabular-nums}
#stat i{display:block;height:4px;margin-top:4px;background:#e0a84a}
#menu:not([hidden])~#map,#menu:not([hidden])~#stat,#menu:not([hidden])~#pads,#menu:not([hidden])~#stick,#menu:not([hidden])~#shop{display:none!important}
#menu{overflow:auto}
#stick{position:fixed;left:20px;top:calc(100% - 240px);width:112px;height:112px;border-radius:50%;border:2px solid #b9915c;background:#0a122666;pointer-events:none;z-index:1}
#stick b{position:absolute;left:32px;top:32px;width:48px;height:48px;border-radius:50%;background:#b9915c}
#stick span{position:absolute;top:100%;width:100%;text-align:center;font-size:15px}
#price{position:fixed;left:50%;bottom:148px;translate:-50%;display:flex;gap:8px;z-index:2}
#price[hidden]{display:none}#price button{width:96px;margin:0}
.tc{display:none}body.touch .kb,body.touch .gp{display:none}body.touch .tc{display:inline}
canvas{touch-action:none}
#pads{position:fixed;right:8px;bottom:max(8px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(4,60px);gap:8px;direction:rtl;z-index:1;touch-action:none;user-select:none}
#pads button{width:60px;height:56px;margin:0;padding:2px;font-size:13px;line-height:1;border-radius:12px;background:#0a1226cc;color:#f1ddb0;border:2px solid #b9915c}
#pads button:active{background:#8c1f16}#pads svg{display:block;margin:auto;width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.8}
#pads [data-a=talk]{background:#8c1f16}#pads [data-a=pause]{position:fixed;left:8px;top:8px}
body.touch #guide{display:none}
@media(max-width:700px){#map{width:104px;height:104px}#goal{top:118px;font-size:14px;max-width:46vw}#sub{bottom:236px;font-size:18px}#stat{bottom:auto;top:72px;left:8px;font-size:16px}#price{bottom:200px}#item{display:none}#pads{grid-template-columns:repeat(3,58px)}}`;

export function createPlus({ scene, body, market, story, cinema, eggs, shop, canvas }) {
  const make = (tag, id) => { const e = document.body.appendChild(document.createElement(tag)); e.id = id; return e; };
  make('style', 'plus').textContent = CSS;
  const map = make('canvas', 'map'), g = map.getContext('2d'), stat = make('div', 'stat');
  map.width = map.height = 320;

  const phone = matchMedia('(pointer:coarse)').matches;
  for (const [key, name] of [['look', 'Look sensitivity'], ...(phone ? [['stick', 'Joystick sensitivity']] : [])]) {
    const row = document.querySelector('.card').appendChild(document.createElement('label'));
    row.style.cssText = 'display:block;margin-top:10px';
    row.innerHTML = `${name} <output></output><input type="range" min="0.3" max="2.5" step="0.1" style="width:100%;accent-color:#8c1f16">`;
    const bar = row.lastChild, set = value => { opt[key] = +value; row.querySelector('output').textContent = (+value).toFixed(1); };
    try { bar.value = localStorage.getItem(`sens-${key}`) ?? 1; } catch { bar.value = 1; }
    set(bar.value);
    bar.oninput = () => { set(bar.value); try { localStorage.setItem(`sens-${key}`, bar.value); } catch {} };
  }
  if (phone) {
    touch.on = true; input.device = 'touch'; document.body.classList.add('touch');
    const pads = make('div', 'pads');
    for (const [a, label, d, hold] of BTN) {
      const b = pads.appendChild(document.createElement('button')); b.dataset.a = a;
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>${label}`;
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); hold ? touch[a] = true : input.pressed.add(a); };
      b.onpointerup = b.onpointercancel = () => { if (hold) touch[a] = false; };
    }
    // left side of the screen is a floating stick, the rest drags the view
    const fingers = new Map(), ring = make('div', 'stick');
    ring.innerHTML = '<b></b><span>Lakad</span>';
    const knob = ring.firstChild, rest = () => { ring.style.left = ring.style.top = ''; knob.style.transform = ''; touch.x = touch.y = 0; };
    canvas.addEventListener('pointerdown', e => fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, move: e.clientX < innerWidth * 0.45 }) && e.clientX < innerWidth * 0.45 && (ring.style.left = `${e.clientX - 58}px`, ring.style.top = `${e.clientY - 58}px`));
    canvas.addEventListener('pointermove', e => {
      const f = fingers.get(e.pointerId); if (!f) return;
      if (f.move) { const r = 50 / opt.stick, x = (e.clientX - f.x) / r, y = (e.clientY - f.y) / r, n = Math.max(1, Math.hypot(x, y)); touch.x = x / n; touch.y = y / n; knob.style.transform = `translate(${touch.x * 34}px,${touch.y * 34}px)`; }
      else { touch.lx += e.clientX - f.x; touch.ly += e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; }
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => { if (fingers.get(e.pointerId)?.move) rest(); fingers.delete(e.pointerId); });
  }

  const paper = new THREE.MeshBasicMaterial({ color: 0xf1ddb0, side: THREE.DoubleSide });
  const pages = PAGES.map(p => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), paper); m.position.set(p[0], 1.1, p[1]); scene.add(m); return { m, p }; });
  let found = 0, order = null, wait = 45, t = 0, shown = '';
  const dist = (x, z) => Math.hypot(body.position.x - x, body.position.z - z);

  function draw() {
    const { x, z } = body.position, k = 1.6;
    const at = (px, pz) => { let dx = (px - x) * k, dz = (pz - z) * k; const s = Math.min(1, 140 / (Math.hypot(dx, dz) || 1)); return [160 + dx * s, 160 + dz * s]; };
    const dot = (px, pz, color, r = 7) => { g.fillStyle = color; g.beginPath(); g.arc(...at(px, pz), r, 0, 7); g.fill(); };
    g.clearRect(0, 0, 320, 320); g.strokeStyle = '#6a5844'; g.lineWidth = 9;
    for (const [a, b, c, d] of ROADS) { g.beginPath(); g.moveTo(160 + (a - x) * k, 160 + (b - z) * k); g.lineTo(160 + (c - x) * k, 160 + (d - z) * k); g.stroke(); }
    g.font = '20px sans-serif'; g.textAlign = 'center';
    for (const [name, px, pz] of MAP) if (dist(px, pz) < 85) { dot(px, pz, '#b9915c', 5); const [sx, sy] = at(px, pz); g.fillStyle = '#f1ddb0'; g.fillText(name, sx, sy - 10); }
    for (const { m } of pages) if (m.visible) dot(m.position.x, m.position.z, '#ffffff', 5);
    const q = shop.target; if (q) dot(q.x, q.z, '#c77dff', 10);
    const goal = story.goal()[1]; if (goal) dot(goal.x, goal.z, '#e0433a', 10);
    if (order) dot(order[1], order[2], '#6fd36a', 10);
    const c = market.customer?.model.position; if (c) dot(c.x, c.z, '#ffd23f');
    g.save(); g.translate(160, 160); g.rotate(-body.rotation.y); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(-9, 10); g.fill(); g.restore();
  }

  return {
    intro(done) {
      cinema.show('Barangay Malihim', null, 13); sfx('rooster');
      say('narr_gabi', 'Barangay Malihim. Tuwing hatinggabi, may naglalako ng balut.', 'Every midnight in Malihim, someone sells balut.', { rate: 0.9 });
      setTimeout(() => say('narr_isko', 'Kailangan ni Isko ng pera para sa gamot ng kanyang ina.', 'Isko needs money for his mother’s medicine.', { rate: 0.9 }), 6000);
      setTimeout(done, 12000);
    },
    update(dt, pressed) {
      t += dt;
      for (const { m, p } of pages) {
        m.rotation.y = t; m.position.y = 1.1 + Math.sin(t * 2) * 0.08;
        if (!m.visible || story.busy || dist(p[0], p[1]) > 2) continue;
        m.visible = false; gong(); found++;
        cinema.show(`Pahina ni Nanay ${found}/5`, null, 5); say(p[2], p[3], p[4], { pitch: 1.1, rate: 0.85 });
        if (found === 5) { market.charm(); market.pay(50); }
      }
      if (order) {
        order[3] -= dt;
        if (dist(order[1], order[2]) < 5 && !market.customer && pressed.has('talk') && market.take()) {
          market.pay(40); coin(); order = null;
          say('suki_salamat', 'Ang bilis mo! Heto ang bayad, may tip pa.', 'So fast! Here is payment with a tip. (+₱40)');
        } else if (order[3] < 0) order = null;
      } else if (!story.busy && !market.customer && (wait -= dt) <= 0) {
        order = [...ORDERS[Math.random() * ORDERS.length | 0], 120]; wait = 60;
        say('suki_utos', 'Isko, hatiran mo naman ako ng balut!', `Delivery to the ${order[0]}: green dot on the map, then {talk}.`);
      }
      const html = `₱${market.money} / ${market.goal} · ${eggs.filter(e => e.visible).length} itlog${shop.hint && `<br><small>${shop.hint}</small>`}<i style="width:${market.courage * 100}%"></i>`;
      if (html !== shown) stat.innerHTML = shown = html;
      draw();
    },
  };
}
