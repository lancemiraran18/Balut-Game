import { can, need } from './input.js';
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
const ORDERS = [['tindahan', 5.5, 34], ['barangay hall', 9, -71], ['kapilya', 2, -111], ['tulay', 1.4, 139]];
const MAP = [['Bahay', -10, 40], ['Tindahan', 10, 38], ['Kapilya', 0, -124], ['Brgy', 18, -74], ['Libingan', 110, -165], ['Balete', -150, -170], ['Akasya', -60, -130], ['Talon', -190, 150], ['Tulay', 0, 150]];
const ROADS = [[0, -196, 0, -28], [-150, 0, 0, 0], [0, 0, 150, 0], [-150, -95, 110, -95], [-150, -165, -150, -95], [110, -147, 110, -95], [-172, 136, 0, 136]];
// action, label, icon path, held
const BTN = [['talk', 'Talk', 'M12 3c4 0 7 7 7 11a7 7 0 0 1-14 0c0-4 3-11 7-11z'], ['call', 'Call', 'M3 10v4h4l9 5V5L7 10zM19 9q3 3 0 6'], ['back', 'Refuse', 'M6 6l12 12M18 6L6 18'],
  ['buy', 'Shop', 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1'],
  ['use', 'Use', 'M4 20l7-7M14 4v3M20 10h-3M19 5l-3 3M11 8h.1M16 13h.1'], ['next', 'Switch', 'M4 8h13l-3-3M20 16H7l3 3'], ['tabi', 'Excuse me', 'M12 4v16M12 6l-6 9v5M12 6l6 9v5'],
  ['run', 'Run', 'M5 6l6 6-6 6M13 6l6 6-6 6', 1], ['inspect', 'Look', 'M2 12q10-12 20 0-10 12-20 0zM10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 1], ['shirt', 'Flip shirt', 'M8 4l-5 4 2 3 2-1v10h10V10l2 1 2-3-5-4q-4 3-8 0z', 1],
  ['whistle', 'Whistle', 'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  ['bike', 'Bike', 'M2 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M6 16l4-8h5l3 8M10 8l5 8H6'], ['pause', 'Pause', 'M8 5v14M16 5v14']];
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
#pads{position:fixed;inset:0;pointer-events:none;z-index:1;user-select:none}
#pads button{position:absolute;pointer-events:auto;touch-action:none;width:64px;height:64px;margin:0;padding:2px;font-size:14px;line-height:1.1;border-radius:50%;background:#0a1226cc;color:#f1ddb0;border:2px solid #b9915c;outline:none;right:calc(var(--x) + env(safe-area-inset-right));bottom:calc(var(--y) + env(safe-area-inset-bottom))}
#pads button[hidden]{display:none}#pads button:active{background:#8c1f16}
#pads svg{display:block;margin:auto;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8}
#pads [data-a=talk]{--x:16px;--y:16px;width:84px;height:84px;font-size:17px;background:#8c1f16}
#pads [data-a=call]{--x:112px;--y:16px}#pads [data-a=back],#pads [data-a=buy]{--x:26px;--y:112px}#pads [data-a=run]{--x:184px;--y:16px}
#pads [data-a=use]{--x:104px;--y:92px}#pads [data-a=inspect]{--x:26px;--y:184px}#pads [data-a=next]{--x:180px;--y:92px}
#pads [data-a=tabi]{--x:104px;--y:168px}#pads [data-a=shirt]{--x:180px;--y:168px}#pads [data-a=bike]{--x:256px;--y:16px}
#pads [data-a=whistle]{--x:256px;--y:92px}
#pads [data-a=pause]{left:calc(8px + env(safe-area-inset-left));top:8px;right:auto;bottom:auto;width:48px;height:48px;font-size:0;border-radius:8px}
body.shop #pads,body.shop #stick{display:none}body.touch #guide,body.touch #shop .keys{display:none}
body.touch{-webkit-user-select:none;-webkit-touch-callout:none}body.touch #menu{padding-left:0}#menu{place-content:safe center}
body.touch #stat{top:8px;bottom:auto;left:calc(64px + env(safe-area-inset-left));font-size:16px;max-width:165px}
body.touch #goal{top:8px;left:50%;right:auto;translate:-50%;width:max-content;max-width:min(300px,30vw)!important;font-size:15px!important;line-height:1.2;text-align:center!important}
body.touch #map{width:112px;height:112px;right:calc(8px + env(safe-area-inset-right))}
body.touch #stick{top:calc(100% - 150px);left:calc(24px + env(safe-area-inset-left))}
body.touch #item{display:none}body.touch.armed #item{display:block;left:auto;right:136px;top:100px;bottom:auto;font-size:15px}
body.touch #sub{left:150px;right:270px;bottom:10px;font-size:18px}body.touch #sub i{font-size:15px}
body.touch #price{left:calc(50% - 60px);bottom:96px}
@media(orientation:portrait){body.touch #goal{top:128px;max-width:80vw!important}body.touch #sub{left:8px;right:8px;bottom:260px}body.touch #price{left:50%;bottom:330px}body.touch #item{top:auto;bottom:260px}}
@media(max-height:500px){header{padding:6px}h1{font-size:30px}.card{margin-top:8px}.card button{margin-top:6px;padding:4px;font-size:18px}}`;

export function createPlus({ scene, body, market, story, cinema, eggs, shop, canvas, life }) {
  const make = (tag, id) => { const e = document.body.appendChild(document.createElement(tag)); e.id = id; return e; };
  make('style', 'plus').textContent = CSS;
  const map = make('canvas', 'map'), g = map.getContext('2d'), stat = make('div', 'stat');
  map.width = map.height = 320;

  const pad = {};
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
      const b = pads.appendChild(document.createElement('button')); b.dataset.a = a; pad[a] = [b, hold]; b.hidden = a !== 'pause';
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>${label}`;
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); navigator.vibrate?.(12); hold ? touch[a] = true : input.pressed.add(a); };
      b.onpointerup = b.onpointercancel = () => { if (hold) touch[a] = false; };
    }
    document.getElementById('go').addEventListener('click', () => document.documentElement.requestFullscreen?.().catch(() => {}));
    // left side of the screen is a floating stick, the rest drags the view
    const fingers = new Map(), ring = make('div', 'stick');
    ring.innerHTML = '<b></b><span>Move</span>';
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
  let buyer = null, found = 0, order = null, wait = 45, t = 0, shown = '';
  const dist = (x, z) => Math.hypot(body.position.x - x, body.position.z - z);

  function draw() {
    const { x, z } = body.position, k = 1.6;
    const at = (px, pz) => { let dx = (px - x) * k, dz = (pz - z) * k; const s = Math.min(1, 140 / (Math.hypot(dx, dz) || 1)); return [160 + dx * s, 160 + dz * s]; };
    const dot = (px, pz, color, r = 7) => { g.fillStyle = color; g.beginPath(); g.arc(...at(px, pz), r, 0, 7); g.fill(); };
    g.clearRect(0, 0, 320, 320); g.strokeStyle = '#6a5844'; g.lineWidth = 9;
    for (const [a, b, c, d] of ROADS) { g.beginPath(); g.moveTo(160 + (a - x) * k, 160 + (b - z) * k); g.lineTo(160 + (c - x) * k, 160 + (d - z) * k); g.stroke(); }
    g.font = '20px sans-serif'; g.textAlign = 'center';
    for (const [name, px, pz] of MAP) if (dist(px, pz) < 85) { dot(px, pz, '#b9915c', 5); const [sx, sy] = at(px, pz); g.fillStyle = '#f1ddb0'; g.fillText(name, sx, name === 'Bahay' ? sy + 24 : sy - 10); }
    for (const { m } of pages) if (m.visible) dot(m.position.x, m.position.z, '#ffffff', 5);
    const q = shop.target; if (q) dot(q.x, q.z, '#c77dff', 10);
    for (const t of life.targets) dot(t.x, t.z, '#5fd0ff', 8);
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
        if (dist(order[1], order[2]) < 5 && !market.customer && can(pressed, 'talk', 'Deliver') && market.take()) {
          market.pay(40); coin(); order = null; pressed.delete('talk'); pressed.delete('buy'); // a delivery wins over opening the store
          buyer.leave(['Salamat! Ang init pa!', 'Thanks! Still warm!']);
          say('suki_salamat', 'Ang bilis mo! Heto ang bayad, may tip pa.', 'So fast! Here is payment with a tip. (+₱40)');
        } else if (order[3] < 0) { order = null; buyer.leave(['Ang tagal mo naman!', 'You took too long!']); }
      } else if (!story.busy && !market.customer && (wait -= dt) <= 0) {
        order = [...ORDERS[Math.random() * ORDERS.length | 0], 120]; wait = 60; buyer = life.buyer(order[1], order[2]);
        say('suki_utos', 'Isko, hatiran mo naman ako ng balut!', `Delivery to the ${order[0]}: green dot on the map, then {talk}.`);
      }
      const html = `₱${market.money} / ${market.goal} · ${eggs.filter(e => e.visible).length} itlog<br><small>${story.clock}</small>${[shop.hint, life.hint].filter(Boolean).map(h => `<br><small>${h}</small>`).join('')}<i style="width:${market.courage * 100}%"></i>`;
      if (html !== shown) stat.innerHTML = shown = html;
      draw();
      if (touch.x || touch.y || touch.run) need.set('run', 'Run');
      for (const [a, [b, hold]] of Object.entries(pad)) {
        if (a === 'pause') continue;
        b.hidden = !need.has(a);
        if (b.hidden) { if (hold) touch[a] = false; } else if (b.lastChild.data !== need.get(a)) b.lastChild.data = need.get(a);
      }
      document.body.classList.toggle('armed', need.has('use') || need.has('next'));
      need.clear();
    },
  };
}
